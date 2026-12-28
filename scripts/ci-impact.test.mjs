import assert from 'node:assert/strict'
import test from 'node:test'
import { classifyImpact, evaluateEvidence } from './ci-impact.mjs'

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