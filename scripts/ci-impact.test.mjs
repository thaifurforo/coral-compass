import assert from 'node:assert/strict'
import test from 'node:test'
import { findVerifiedProduction } from './ci-production.mjs'
import {
  classifyImpact,
  decidePublication,
  evaluateEvidence,
  isCurrentProductionRevision,
} from './ci-impact.mjs'

const allSteps = [
  'install',
  'lint',
  'typecheck',
  'unit',
  'audit',
  'build',
  'dist',
  'chromium',
  'e2e',
  'artifact',
]

function classify(paths, complete = true) {
  return classifyImpact(paths.map((path) => ({ status: 'M', path })), complete)
}

const verifiedSha = 'a'.repeat(40)

function publication(pushPaths, sincePaths = pushPaths, options = {}) {
  return decidePublication(
    classify(pushPaths, options.pushComplete ?? true),
    classify(sincePaths, options.sinceComplete ?? true),
    Object.hasOwn(options, 'verifiedSha') ? options.verifiedSha : verifiedSha,
  )
}

function assertDecision(result, deploy, smoke) {
  assert.deepEqual(result, {
    deploy,
    smoke,
    reason: result.reason,
  })
  assert.equal(typeof result.reason, 'string')
  assert.ok(result.reason.length > 0)
}

function productionRun({
  id,
  sha = 'c'.repeat(40),
  updatedAt = '2026-01-02T00:00:00Z',
  completedAt = updatedAt,
  conclusion = 'success',
  jobConclusion = 'success',
  attempt = 1,
  deployStep = 'success',
  smokeStep = 'success',
  jobSha = sha,
} = {}) {
  return {
    id,
    status: 'completed',
    conclusion,
    head_sha: sha,
    run_attempt: attempt,
    updated_at: updatedAt,
    jobs: [{
      name: 'Publicar no GitHub Pages',
      conclusion: jobConclusion,
      head_sha: jobSha,
      completed_at: completedAt,
      steps: [
        { name: 'Publicar', conclusion: deployStep },
        { name: 'Smoke test da publicação', conclusion: smokeStep },
      ],
    }],
  }
}

function jobsFor(run) {
  return { jobs: run.jobs, total_count: run.jobs.length }
}

function findProduction(runs, currentRunId = 'current', loadJobs = jobsFor) {
  return findVerifiedProduction(runs, currentRunId, loadJobs)
}

test('seleciona produção aprovada mais recente e ignora execução dispensada', () => {
  const skipped = productionRun({
    id: 3,
    sha: 'd'.repeat(40),
    updatedAt: '2026-01-04T00:00:00Z',
    completedAt: '2026-01-04T00:00:00Z',
    conclusion: 'success',
    jobConclusion: 'skipped',
    deployStep: 'skipped',
    smokeStep: 'skipped',
  })
  const verified = productionRun({
    id: 2,
    sha: 'b'.repeat(40),
    updatedAt: '2026-01-03T00:00:00Z',
    completedAt: '2026-01-03T00:00:00Z',
  })
  const older = productionRun({
    id: 1,
    sha: 'a'.repeat(40),
    updatedAt: '2026-01-02T00:00:00Z',
    completedAt: '2026-01-02T00:00:00Z',
  })
  assert.equal(findProduction([older, skipped, verified]).sha, verified.head_sha)
})

test('exclui a execução atual mesmo quando ainda está em andamento', () => {
  const current = { id: 'current', status: 'in_progress', updated_at: 'invalid' }
  const verified = productionRun({ id: 7 })
  assert.equal(findProduction([current, verified]).id, verified.id)
})

test('falha de deploy ou smoke na execução mais recente impede usar prova anterior', () => {
  const older = productionRun({ id: 1, updatedAt: '2026-01-01T00:00:00Z' })
  for (const failed of [
    productionRun({ id: 2, updatedAt: '2026-01-02T00:00:00Z', conclusion: 'failure' }),
    productionRun({ id: 2, updatedAt: '2026-01-02T00:00:00Z', deployStep: 'failure' }),
    productionRun({ id: 2, updatedAt: '2026-01-02T00:00:00Z', smokeStep: 'failure' }),
  ]) {
    assert.throws(() => findProduction([older, failed]), /sem deploy e smoke confirmados/)
  }
})

test('reexecução bem-sucedida de SHA antigo conta pela conclusão real mais recente', () => {
  const oldSha = 'e'.repeat(40)
  const earlierProduction = productionRun({
    id: 10,
    sha: 'f'.repeat(40),
    updatedAt: '2026-01-02T00:00:00Z',
    completedAt: '2026-01-02T00:00:00Z',
  })
  const rerun = productionRun({
    id: 11,
    sha: oldSha,
    attempt: 2,
    updatedAt: '2026-01-03T00:00:00Z',
    completedAt: '2026-01-03T00:00:00Z',
  })
  assert.deepEqual(findProduction([earlierProduction, rerun]), {
    sha: oldSha,
    id: rerun.id,
    time: Date.parse(rerun.jobs[0].completed_at),
  })
})

test('ausência de jobs, contagem divergente ou múltiplos deploys é ambígua', () => {
  const run = productionRun({ id: 12 })
  assert.throws(() => findProduction([run], 'current', () => ({ jobs: [], total_count: 0 })), /incompleto ou ambíguo/)
  assert.throws(() => findProduction([run], 'current', () => ({ jobs: [], total_count: 1 })), /incompleto ou ambíguo/)
  const twoDeploys = { ...run, jobs: [...run.jobs, ...run.jobs] }
  assert.throws(() => findProduction([twoDeploys]), /incompleto ou ambíguo/)
})

test('execução concorrente impede confiar em produção anterior', () => {
  const active = { id: 20, status: 'in_progress', updated_at: '2026-01-03T00:00:00Z' }
  const verified = productionRun({ id: 19, updatedAt: '2026-01-02T00:00:00Z' })
  assert.throws(() => findProduction([verified, active]), /em andamento/)
})

test('fixture sintética não consulta rede', () => {
  let calls = 0
  const run = productionRun({ id: 30 })
  const result = findProduction([run], 'current', (candidate) => {
    calls += 1
    return jobsFor(candidate)
  })
  assert.equal(result.id, run.id)
  assert.equal(calls, 1)
})

test('documentação interna atual sem impacto pendente dispensa deploy e smoke', () => {
  assertDecision(publication(['.catalog/architecture.md']), false, false)
})

test('E2E isolado exige build, mas não publica nem roda smoke de produção', () => {
  const e2e = classify(['e2e/search-and-sheet.spec.ts'])
  assert.ok(e2e.steps.includes('build'))
  assertDecision(decidePublication(e2e, e2e, verifiedSha), false, false)
})

test('impacto desconhecido ou classificação incompleta publica com smoke integral', () => {
  assertDecision(publication(['mystery/file.bin']), true, true)
  assertDecision(publication(['.catalog/architecture.md'], ['.catalog/architecture.md'], {
    sinceComplete: false,
  }), true, true)
})

test('SHA ausente ou inválido não comprova produção e exige deploy com smoke', () => {
  for (const invalidSha of [undefined, '', 'A'.repeat(40), 'a'.repeat(39), 'z'.repeat(40)]) {
    assertDecision(publication(['.catalog/architecture.md'], ['.catalog/architecture.md'], {
      verifiedSha: invalidSha,
    }), true, true)
  }
})

test('README público publicado aciona deploy e smoke', () => {
  assertDecision(publication(['catalog/README.md']), true, true)
})

test('diff misto combina impacto público e impacto E2E para publicação', () => {
  assertDecision(publication(['catalog/README.md', 'e2e/search-and-sheet.spec.ts']), true, true)
})

test('falha anterior com código pendente seguida por documentação ainda publica', () => {
  assertDecision(publication(['.catalog/workflow-automatico.md'], ['src/service/calendar.ts']), true, true)
})

test('ausência de prova do último deploy verificado usa cobertura integral', () => {
  assertDecision(publication(['.catalog/workflow-automatico.md'], ['.catalog/workflow-automatico.md'], {
    verifiedSha: null,
  }), true, true)
})

test('erro na classificação não dispensa publicação nem smoke', () => {
  const failedClassification = classifyImpact(null, true)
  assertDecision(decidePublication(failedClassification, failedClassification, verifiedSha), true, true)
})

test('a revisão de produção só é atual quando coincide com main', () => {
  const current = 'b'.repeat(40)
  assert.equal(isCurrentProductionRevision(current, current), true)
  assert.equal(isCurrentProductionRevision(verifiedSha, current), false)
  assert.equal(isCurrentProductionRevision('invalid', current), false)
  assert.equal(isCurrentProductionRevision(current, undefined), false)
})

test('documentação interna isolada não exige sensores nem publicação', () => {
  for (const path of [
    '.catalog/workflow-automatico.md',
    '.catalog/mvp/mvp.md',
    'README.md',
    'AGENTS.md',
  ]) {
    const result = classify([path])
    assert.equal(result.publish, false, path)
    assert.deepEqual(result.steps, [], path)
    assert.ok(result.classes.length > 0, path)
  }
})

test('README publicado mantém instalação, auditoria e validação do artefato', () => {
  const result = classify(['catalog/README.md'])
  assert.equal(result.publish, true)
  for (const step of ['install', 'audit', 'build', 'dist', 'artifact']) {
    assert.ok(result.steps.includes(step), `esperava ${step}`)
  }
  for (const step of ['lint', 'typecheck', 'unit', 'chromium', 'e2e']) {
    assert.ok(!result.steps.includes(step), `não esperava ${step}`)
  }
})

test('teste unitário isolado executa somente sensores de código e audit', () => {
  const result = classify(['src/service/calendar.test.ts'])
  assert.equal(result.publish, false)
  assert.deepEqual(result.steps, ['install', 'lint', 'typecheck', 'unit', 'audit'])
})

test('cenário Playwright isolado requer build, Chromium, E2E e artefato', () => {
  const result = classify(['e2e/search-and-sheet.spec.ts'])
  assert.deepEqual(result.steps, ['install', 'audit', 'build', 'dist', 'chromium', 'e2e', 'artifact'])
})

test('código mais documentação combina passos e conserva publicação', () => {
  const result = classify(['src/service/calendar.ts', '.catalog/architecture.md'])
  assert.equal(result.publish, true)
  for (const step of ['install', 'lint', 'typecheck', 'unit', 'audit', 'build', 'dist', 'artifact']) {
    assert.ok(result.steps.includes(step), `esperava ${step}`)
  }
})

test('ingestão sem isolamento comprovado recebe cobertura integral', () => {
  const result = classify(['scripts/ingest-mvp-catalog.mjs'])
  assert.deepEqual(result.steps, allSteps)
  assert.equal(result.publish, true)
})

test('imagem estática mantém validação de build e artefato e pode publicar', () => {
  const result = classify(['catalog/icons/item.png'])
  assert.equal(result.publish, true)
  for (const step of ['install', 'audit', 'build', 'dist', 'artifact']) {
    assert.ok(result.steps.includes(step), `esperava ${step}`)
  }
})

test('configuração compartilhada, catálogo, dependências e CI usam cobertura integral', () => {
  for (const path of [
    'src/ui/styles.css',
    'catalog/catalog.json',
    'package.json',
    '.github/workflows/ci.yml',
    'eslint.config.js',
  ]) {
    const result = classify([path])
    assert.deepEqual(result.steps, allSteps, path)
    assert.equal(result.publish, true, path)
  }
})

test('rename considera tanto o caminho anterior quanto o novo', () => {
  const result = classifyImpact(
    [{ status: 'R', previousPath: '.catalog/architecture.md', path: 'src/service/calendar.ts' }],
    true,
  )
  assert.equal(result.publish, true)
  for (const step of ['lint', 'typecheck', 'unit', 'build', 'e2e']) {
    assert.ok(result.steps.includes(step), `rename precisa incluir ${step}`)
  }
})

test('exclusão de teste não dispensa cobertura integral', () => {
  const result = classifyImpact([{ status: 'D', path: 'src/service/calendar.test.ts' }], true)
  assert.deepEqual(result.steps, allSteps)
  assert.ok(result.reasons.length > 0)
})

test('diff vazio explicado e diff incompleto exigem cobertura integral', () => {
  for (const [changes, complete] of [[[], true], [[{ status: 'M', path: '.catalog/architecture.md' }], false]]) {
    const result = classifyImpact(changes, complete)
    assert.deepEqual(result.steps, allSteps)
    assert.equal(result.publish, true)
    assert.ok(result.reasons.length > 0)
  }
})

test('parâmetro complete ausente não autoriza dispensas', () => {
  const result = classifyImpact([{ status: 'M', path: '.catalog/architecture.md' }])
  assert.deepEqual(result.steps, allSteps)
  assert.equal(result.publish, true)
  assert.ok(result.reasons.length > 0)
})

test('entrada malformada, status desconhecido e caminho desconhecido usam fallback integral', () => {
  for (const changes of [
    [{ status: 'M' }],
    [{ status: 'X', path: 'src/service/calendar.ts' }],
    [{ status: 'M', path: 'mystery/file.bin' }],
  ]) {
    const result = classifyImpact(changes, true)
    assert.deepEqual(result.steps, allSteps)
    assert.equal(result.publish, true)
    assert.ok(result.reasons.length > 0)
  }
})

test('alteração do próprio classificador usa cobertura integral', () => {
  const result = classify(['scripts/ci-impact.mjs'])
  assert.deepEqual(result.steps, allSteps)
  assert.equal(result.publish, true)
})

test('evidência aprova quando todos os sensores obrigatórios terminaram com sucesso', () => {
  const required = ['install', 'unit', 'audit']
  const observed = { install: 'success', unit: 'success', audit: 'success', e2e: 'skipped' }
  assert.deepEqual(evaluateEvidence(required, observed), { approved: true, missing: [] })
})

test('evidência lista sensores obrigatórios ausentes ou não verdes', () => {
  const required = ['lint', 'unit', 'build', 'e2e']
  const observed = { lint: 'success', unit: 'skipped', build: 'failure', e2e: 'cancelled' }
  assert.deepEqual(evaluateEvidence(required, observed), {
    approved: false,
    missing: ['unit', 'build', 'e2e'],
  })
})

test('evidência incompleta sem resultado para um step obrigatório reprova', () => {
  assert.deepEqual(evaluateEvidence(['install', 'audit'], { install: 'success' }), {
    approved: false,
    missing: ['audit'],
  })
})
