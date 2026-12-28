import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isCurrentProductionRevision } from './ci-impact.mjs'

const DEPLOY_JOB = 'Publicar no GitHub Pages'
const SMOKE_STEP = 'Smoke test da publicação'

function timestamp(value) {
  const time = Date.parse(value)
  if (!Number.isFinite(time)) throw new Error('Horário da execução indisponível.')
  return time
}

// A ordem de criação das execuções não contempla reexecuções de SHAs antigos.
export function findVerifiedProduction(runs, currentRunId, loadJobs) {
  const candidates = runs.filter((run) => String(run.id) !== currentRunId)
  if (candidates.some((run) => run.status !== 'completed')) {
    throw new Error('Outra execução de produção ainda está em andamento.')
  }
  candidates.sort((a, b) => timestamp(b.updated_at) - timestamp(a.updated_at))
  let verified = null
  for (const run of candidates) {
    // O término dos passos nunca é posterior à última atualização da execução.
    if (verified && timestamp(run.updated_at) < verified.time) break
    const { jobs, total_count } = loadJobs(run)
    const deploys = jobs.filter((job) => job.name === DEPLOY_JOB)
    if (jobs.length !== total_count || deploys.length !== 1) {
      throw new Error('Histórico do job de publicação incompleto ou ambíguo.')
    }
    const job = deploys[0]
    if (job.conclusion === 'skipped' && run.run_attempt === 1) continue
    const passed = (name) => {
      const steps = job.steps?.filter((step) => step.name === name)
      return steps?.length === 1 && steps[0].conclusion === 'success'
    }
    if (run.conclusion !== 'success' || job.conclusion !== 'success' ||
        !passed('Publicar') || !passed(SMOKE_STEP) ||
        !isCurrentProductionRevision(run.head_sha, job.head_sha)) {
      throw new Error('Publicação anterior sem deploy e smoke confirmados.')
    }
    const time = timestamp(job.completed_at)
    if (time > timestamp(run.updated_at) || time === verified?.time) {
      throw new Error('Ordem das publicações ambígua.')
    }
    if (!verified || time > verified.time) verified = { sha: run.head_sha, id: run.id, time }
  }
  if (!verified) throw new Error('Nenhuma produção com deploy e smoke confirmados.')
  return verified
}

function readProductionReference() {
  const { GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT } = process.env
  if (GITHUB_RUN_ATTEMPT !== '1') throw new Error('Reexecução de produção exige validação integral.')
  const api = (args) => execFileSync('gh', ['api', ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024,
  }).trim()
  const actions = 'repos/' + GITHUB_REPOSITORY + '/actions'
  // Sem filtros na URL, o endpoint não trunca a busca em mil execuções.
  const list = api([actions + '/workflows/ci.yml/runs?per_page=100', '--paginate', '--jq',
    '{total: .total_count, ids: [.workflow_runs[].id], runs: [.workflow_runs[] | ' +
    'select(.head_branch == "main" and (.event == "push" or .event == "workflow_dispatch")) | ' +
    '{id, status, conclusion, head_sha, run_attempt, updated_at}]}'])
  const pages = list.split('\n').map((line) => JSON.parse(line))
  const ids = new Set(pages.flatMap((page) => page.ids))
  if (pages.some((page) => page.total !== ids.size) || !ids.has(Number(GITHUB_RUN_ID))) {
    throw new Error('Listagem de execuções incompleta.')
  }
  return findVerifiedProduction(pages.flatMap((page) => page.runs), GITHUB_RUN_ID, (run) =>
    JSON.parse(api([actions + '/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100'])))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let sha = ''
  let evidence
  try {
    const verified = readProductionReference()
    sha = verified.sha
    evidence = 'Deploy e smoke aprovados na execução ' + verified.id + '.'
  } catch (error) {
    // Falhas do CLI podem conter detalhes de ambiente. Registrar apenas o motivo da política.
    evidence = error.code || error instanceof SyntaxError ? 'Consulta ao Actions indisponível.' : error.message
    if (error.status !== undefined) evidence = 'Consulta ao Actions indisponível.'
  }
  appendFileSync(process.env.GITHUB_OUTPUT, 'sha=' + sha + '\nevidence=' + evidence + '\n')
}
