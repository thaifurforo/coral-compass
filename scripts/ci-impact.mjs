import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const ALL_STEPS = [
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

const POLICIES = {
  'internal-docs': {
    steps: [],
    publish: false,
    reason: 'A documentação interna fica fora do site publicado.',
  },
  'public-docs': {
    steps: ['install', 'audit', 'build', 'dist', 'artifact'],
    publish: true,
    reason: 'A documentação do catálogo integra o artefato publicado.',
  },
  'unit-test': {
    steps: ['install', 'lint', 'typecheck', 'unit', 'audit'],
    publish: false,
    reason: 'O teste unitário isolado exige validação de código e auditoria.',
  },
  'e2e-test': {
    steps: ['install', 'audit', 'build', 'dist', 'chromium', 'e2e', 'artifact'],
    publish: false,
    reason: 'O cenário Playwright isolado depende do artefato construído.',
  },
}

const FULL_REASONS = {
  'shared': 'Código, dados ou configuração compartilhada exigem cobertura integral.',
  'policy': 'Alterações na política executável exigem cobertura integral.',
  'ingestion': 'A ingestão exige cobertura integral enquanto seu isolamento não estiver comprovado.',
  'image': 'A imagem exige cobertura integral enquanto seu impacto nas jornadas for incerto.',
  'unknown': 'Um caminho sem classificação exige cobertura integral.',
  'malformed': 'Uma alteração malformada exige cobertura integral.',
  'incomplete': 'Um diff incompleto exige cobertura integral.',
  'empty': 'Um diff vazio exige cobertura integral.',
  'removed-test': 'A remoção de um teste exige cobertura integral.',
}

const STATUSES = new Set(['A', 'M', 'D', 'R'])
const PATH_SEGMENT = /^[\p{L}\p{M}\p{N}_. -]+$/u
const WINDOWS_DEVICE = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i
const TEST_CLASSES = new Set(['unit-test', 'e2e-test'])
const SHA = /^[0-9a-f]{40}$/

function validSha(value) {
  return typeof value === 'string' && SHA.test(value) && !/^0+$/.test(value)
}

export function isCurrentProductionRevision(sha, currentMainSha) {
  return validSha(sha) && sha === currentMainSha
}

export function decidePublication(pushImpact, sinceVerifiedImpact, verifiedSha) {
  let reason
  if (!validSha(verifiedSha)) {
    reason = 'Sem SHA de produção verificado. Publicação e smoke integrais.'
  } else if (pushImpact?.publish !== false) {
    reason = 'O impacto do push exige publicação e smoke.'
  } else if (sinceVerifiedImpact?.publish !== false) {
    reason = 'Há impacto publicável ou incerto desde a produção verificada.'
  } else {
    return { deploy: false, smoke: false, reason: 'Push e alterações acumuladas dispensam publicação e smoke.' }
  }
  return { deploy: true, smoke: true, reason }
}

function isCanonicalPath(path) {
  return typeof path === 'string' && path.split('/').every((segment) =>
    PATH_SEGMENT.test(segment) &&
    segment === segment.trim() &&
    !segment.endsWith('.') &&
    !WINDOWS_DEVICE.test(segment),
  )
}

function isValidChange(change) {
  if (!change || typeof change !== 'object' || Array.isArray(change) ||
    !STATUSES.has(change.status) || !isCanonicalPath(change.path)) {
    return false
  }

  if (change.status === 'R') {
    return isCanonicalPath(change.previousPath) && change.previousPath !== change.path
  }

  return change.previousPath === undefined
}

function classifyPath(path) {
  if (/^\.catalog\/.+\.md$/.test(path) || path === 'README.md' || path === 'AGENTS.md') {
    return 'internal-docs'
  }
  if (path === 'catalog/README.md') {
    return 'public-docs'
  }
  if (/^src\/(?:.+\/)?[^/]+\.test\.ts$/.test(path)) {
    return 'unit-test'
  }
  if (/^e2e\/[^/]+\.spec\.ts$/.test(path)) {
    return 'e2e-test'
  }
  if (path.startsWith('.github/') || /^scripts\/(?:ci-impact|release-automation)\./.test(path)) {
    return 'policy'
  }
  if (/^scripts\/(?:ingest-|extract-)/.test(path)) {
    return 'ingestion'
  }
  if (/\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i.test(path)) {
    return 'image'
  }
  if (/^(?:src|catalog|public|scripts|e2e|fixtures)\//.test(path) ||
    /^(?:index\.html|package(?:-lock)?\.json|(?:eslint|vite|playwright)\.config\.[^.]+|tsconfig(?:\.[^.]+)?\.json)$/.test(path)) {
    return 'shared'
  }
  return 'unknown'
}

function buildImpact(classes) {
  const sortedClasses = [...classes].sort()
  const policies = sortedClasses.map((name) => POLICIES[name] ?? {
    steps: ALL_STEPS,
    publish: true,
    reason: FULL_REASONS[name],
  })

  return {
    classes: sortedClasses,
    steps: ALL_STEPS.filter((step) => policies.some((policy) => policy.steps.includes(step))),
    publish: policies.some((policy) => policy.publish),
    reasons: policies.map((policy) => policy.reason),
  }
}

export function classifyImpact(changes, complete) {
  if (complete !== true) {
    return buildImpact(['incomplete'])
  }
  if (!Array.isArray(changes)) {
    return buildImpact(['malformed'])
  }
  if (changes.length === 0) {
    return buildImpact(['empty'])
  }

  const classes = new Set()
  for (const change of changes) {
    if (!isValidChange(change)) {
      classes.add('malformed')
      continue
    }

    const currentClass = classifyPath(change.path)
    const previousClass = change.status === 'R' ? classifyPath(change.previousPath) : currentClass
    classes.add(currentClass)
    classes.add(previousClass)
    if (TEST_CLASSES.has(previousClass) && (change.status === 'D' || previousClass !== currentClass)) {
      classes.add('removed-test')
    }
  }

  return buildImpact(classes)
}

export function evaluateEvidence(required, observed) {
  const missing = required.filter((step) => observed?.[step] !== 'success')
  return { approved: missing.length === 0, missing }
}

function parseNameStatus(buffer) {
  if (!buffer.length) return []
  const fields = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer).split('\0')
  if (fields.pop() !== '') throw new Error('Diff truncado.')

  const changes = []
  for (let i = 0; i < fields.length;) {
    const status = fields[i++]
    if (/^R\d{1,3}$/.test(status)) {
      changes.push({ status: 'R', previousPath: fields[i++], path: fields[i++] })
    } else {
      changes.push({ status, path: fields[i++] })
    }
  }
  return changes
}

export function classifyPullRequest(base, head) {
  let mergeBase = null
  try {
    if (!validSha(base) || !validSha(head)) throw new Error('Revisão inválida.')
    const git = (args) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'pipe'] })
    if (git(['rev-parse', '--is-shallow-repository']).toString().trim() !== 'false') {
      throw new Error('Histórico incompleto.')
    }
    const common = git(['merge-base', '--all', base, head]).toString().trim()
    if (!validSha(common)) throw new Error('Base comum ambígua.')
    mergeBase = common
    const diff = git(['diff', '--name-status', '-z', '--find-renames', '--no-ext-diff',
      '--ignore-submodules=none', mergeBase, head, '--'])
    return { ...classifyImpact(parseNameStatus(diff), true), mergeBase }
  } catch {
    return { ...classifyImpact([], false), mergeBase }
  }
}

function classifyProductionRange(base, head) {
  const impact = classifyPullRequest(base, head)
  // Em main, o próprio início do intervalo precisa ser ancestral da revisão.
  return validSha(base) && impact.mergeBase === base ? impact : classifyImpact([], false)
}

export function planProduction(before, head, verifiedSha) {
  const push = classifyProductionRange(before, head)
  const sinceVerified = classifyProductionRange(verifiedSha, head)
  const publication = decidePublication(push, sinceVerified, verifiedSha)
  const classes = new Set(push.classes)
  if (sinceVerified.publish) {
    for (const name of sinceVerified.classes) classes.add(name)
  }
  const plan = buildImpact(classes)
  // O upload do artefato de revisão é exclusivo de pull request.
  return { ...plan, steps: plan.steps.filter((step) => step !== 'artifact'), push, sinceVerified, publication }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === 'pr') {
  console.log(JSON.stringify(classifyPullRequest(process.argv[3], process.argv[4])))
}
