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
