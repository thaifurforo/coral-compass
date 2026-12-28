import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertClosingIssuesHaveMilestone,
  assertPullRequest,
  getClosingIssueNumbers,
  getLatestSemVerReleaseTag,
  getNextReleaseVersion,
  isStableRelease,
  parseBranchName,
  resolveExpectedImpact,
} from './release-automation.mjs'

function labels(...names) {
  return names.map((name) => ({ name }))
}

function pullRequest(overrides = {}) {
  return {
    body: 'Closes #72',
    labels: labels('release', 'release:major'),
    headRefName: 'release/72-git-flow-releases',
    baseRefName: 'main',
    ...overrides,
  }
}

test('falha quando o corpo do PR não fecha issue', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ body: 'Publica o git flow sem issue.' }),
        existingIssueNumbers: [],
      }),
    /pelo menos uma issue/,
  )
})

test('falha quando a issue fechada não existe no repositório', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ body: 'Closes #72 e Fixes #99' }),
        existingIssueNumbers: [72],
      }),
    /#99/,
  )
})

test('falha quando o nome da branch não segue tipo/numero-slug', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ headRefName: 'cursor/e9d382' }),
        existingIssueNumbers: [72],
      }),
    /tipo\/numero-slug/,
  )
})

test('falha quando o número da branch não está entre as issues fechadas', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({
          body: 'Closes #71',
          headRefName: 'release/72-git-flow-releases',
        }),
        existingIssueNumbers: [71],
      }),
    /#72/,
  )
})

test('falha quando falta a label de tipo da branch', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ labels: labels('release:major') }),
        existingIssueNumbers: [72],
      }),
    /label de tipo/,
  )
})

test('falha quando a label de tipo diverge do prefixo da branch', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ labels: labels('feature', 'release:major') }),
        existingIssueNumbers: [72],
      }),
    /label de tipo/,
  )
})

test('falha quando o PR para main não tem label de impacto', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ labels: labels('release') }),
        existingIssueNumbers: [72],
      }),
    /release:patch, release:minor ou release:major/,
  )
})

test('falha quando o PR para main tem mais de uma label de impacto', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({
          labels: labels('release', 'release:major', 'release:minor'),
        }),
        existingIssueNumbers: [72],
      }),
    /exatamente uma label/,
  )
})

test('falha quando feature pede patch em vez de minor', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({
          body: 'Closes #16',
          headRefName: 'feature/16-busca-item',
          labels: labels('feature', 'release:patch'),
        }),
        existingIssueNumbers: [16],
      }),
    /release:minor/,
  )
})

test('falha quando chore pede minor em vez de patch', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({
          body: 'Closes #70',
          headRefName: 'chore/70-higiene-repositorio',
          labels: labels('chore', 'release:minor'),
        }),
        existingIssueNumbers: [70],
      }),
    /release:patch/,
  )
})

test('falha quando release não usa impacto major', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ labels: labels('release', 'release:minor') }),
        existingIssueNumbers: [72],
      }),
    /release:major/,
  )
})

test('breaking-change força impacto major mesmo em branch fix', () => {
  assert.doesNotThrow(() =>
    assertPullRequest({
      pullRequest: pullRequest({
        body: 'Fixes #64',
        headRefName: 'fix/64-aviso-ptbr',
        labels: labels('fix', 'breaking-change', 'release:major'),
      }),
      existingIssueNumbers: [64],
    }),
  )
})

test('aceita PR de release 1.0.0 com issue, tipo e impacto coerentes', () => {
  assert.doesNotThrow(() =>
    assertPullRequest({
      pullRequest: pullRequest(),
      existingIssueNumbers: [72],
    }),
  )
})

test('falha quando o PR fecha duas issues distintas', () => {
  assert.throws(
    () =>
      assertPullRequest({
        pullRequest: pullRequest({ body: 'Closes #72 and fixes #73' }),
        existingIssueNumbers: [72, 73],
      }),
    /uma única issue|exatamente uma issue|uma issue distinta/i,
  )
})

test('aceita a mesma issue repetida nas closing keywords', () => {
  assert.doesNotThrow(() =>
    assertPullRequest({
      pullRequest: pullRequest({ body: 'Closes #72 and fixes #72' }),
      existingIssueNumbers: [72],
    }),
  )
})

test('reconhece dois-pontos depois da palavra-chave de fechamento', () => {
  assert.throws(
    () => assertPullRequest({
      pullRequest: pullRequest({ body: 'Closes #72\nRESOLVES: #73' }),
      existingIssueNumbers: [72, 73],
    }),
    /exatamente uma issue/,
  )
})

test('ignora palavras que terminam com uma palavra-chave de fechamento', () => {
  assert.deepEqual(getClosingIssueNumbers('discloses #72\nprefix #73\nécloses #74'), [])
})

test('deduplica referências locais por repositório e número', () => {
  const result = assertPullRequest({
    pullRequest: pullRequest({
      body: [
        'Closes #72',
        'Fixes: Outro-Owner/Outro-Repo#72',
        'Resolves <https://github.com/outro-owner/outro-repo/issues/72>',
      ].join('\n'),
    }),
    existingIssueNumbers: [72],
    repository: 'outro-owner/outro-repo',
  })
  assert.deepEqual(result.issueNumbers, [72])
  assert.deepEqual(
    getClosingIssueNumbers('Closes https://github.com/thaifurforo/coral-compass/issues/72'),
    [72],
  )
})

test('rejeita referências externas mesmo com o número de uma issue local', () => {
  for (const body of [
    'Closes outra-org/outro-repo#72',
    'Closes #72\nFixes: outra-org/outro-repo#72',
    'Closes #72\nResolves https://github.com/outra-org/outro-repo/issues/72',
  ]) {
    assert.throws(
      () => assertPullRequest({ pullRequest: pullRequest({ body }), existingIssueNumbers: [72] }),
      /outro repositório/,
    )
  }
})

test('reconhece somente URLs completas de issues com delimitadores válidos', () => {
  const issueUrl = 'https://github.com/thaifurforo/coral-compass/issues/72'
  for (const invalid of [
    `${issueUrl}/anything`,
    `<${issueUrl}/anything>`,
    `${issueUrl}.json`,
    `${issueUrl}?query=extra`,
    `<${issueUrl}`,
    `${issueUrl}>`,
  ]) {
    assert.throws(
      () => assertPullRequest({
        pullRequest: pullRequest({ body: `Closes ${invalid}` }),
        existingIssueNumbers: [72],
      }),
      /pelo menos uma issue/,
      invalid,
    )
  }
  assert.deepEqual(getClosingIssueNumbers(`Closes ${issueUrl}.`), [72])
  assert.deepEqual(getClosingIssueNumbers(`Closes <${issueUrl}>.`), [72])
})

test('ignora referências de fechamento dentro de comentários HTML', () => {
  assert.throws(
    () => assertPullRequest({
      pullRequest: pullRequest({ body: '<!-- Closes #72 -->' }),
      existingIssueNumbers: [72],
    }),
    /pelo menos uma issue/,
  )
  const body = 'Closes #72\n<!--\nFixes outro/repo#72\n-->\n<!-- Resolves #73'
  assert.deepEqual(getClosingIssueNumbers(body), [72])
})

test('PR empilhado que não aponta para main dispensa label de impacto', () => {
  assert.doesNotThrow(() =>
    assertPullRequest({
      pullRequest: pullRequest({
        body: 'Closes #62',
        headRefName: 'feature/62-vinculo-fichas',
        baseRefName: 'feature/61-busca-inventario',
        labels: labels('feature'),
      }),
      existingIssueNumbers: [62],
    }),
  )
})

test('extrai números únicos de issues a partir das closing keywords', () => {
  const body = [
    'Closes #12',
    'fixes #13',
    'Resolved #12',
    'close thaifurforo/coral-compass#14',
  ].join('\n')

  assert.deepEqual(getClosingIssueNumbers(body), [12, 13, 14])
})

test('lê tipo, issue e slug do nome da branch', () => {
  assert.deepEqual(parseBranchName('fix/71-conchas-praia'), {
    type: 'fix',
    issueNumber: 71,
    slug: 'conchas-praia',
  })
})

test('resolve o impacto esperado a partir do tipo da branch', () => {
  assert.equal(resolveExpectedImpact({ branchType: 'feature', labels: [] }), 'release:minor')
  assert.equal(resolveExpectedImpact({ branchType: 'fix', labels: [] }), 'release:patch')
  assert.equal(resolveExpectedImpact({ branchType: 'hotfix', labels: [] }), 'release:patch')
  assert.equal(resolveExpectedImpact({ branchType: 'chore', labels: [] }), 'release:patch')
  assert.equal(resolveExpectedImpact({ branchType: 'refactor', labels: [] }), 'release:patch')
  assert.equal(resolveExpectedImpact({ branchType: 'docs', labels: [] }), 'release:patch')
  assert.equal(resolveExpectedImpact({ branchType: 'release', labels: [] }), 'release:major')
  assert.equal(
    resolveExpectedImpact({ branchType: 'feature', labels: ['breaking-change'] }),
    'release:major',
  )
})

test('incrementa patch, minor e major com reset SemVer', () => {
  assert.equal(getNextReleaseVersion('v1.0.3', 'release:patch'), 'v1.0.4')
  assert.equal(getNextReleaseVersion('v1.0.3', 'release:minor'), 'v1.1.0')
  assert.equal(getNextReleaseVersion('v1.2.4', 'release:major'), 'v2.0.0')
})

test('usa v0.0.0 como base e o primeiro major publica a estável v1.0.0', () => {
  assert.equal(getLatestSemVerReleaseTag([]), 'v0.0.0')
  assert.equal(getNextReleaseVersion('v0.0.0', 'release:major'), 'v1.0.0')
  assert.equal(isStableRelease('v1.0.0'), true)
  assert.equal(isStableRelease('v0.1.0'), false)
})

test('escolhe a maior tag SemVer publicada e ignora rascunho', () => {
  const latest = getLatestSemVerReleaseTag([
    { tagName: 'v1.0.3', isDraft: false },
    { tagName: 'notes-only', isDraft: false },
    { tagName: 'v1.2.0', isDraft: false },
    { tagName: 'v2.0.0', isDraft: true },
  ])

  assert.equal(latest, 'v1.2.0')
})

test('falha quando a issue fechada não tem milestone', () => {
  assert.throws(
    () =>
      assertClosingIssuesHaveMilestone({
        issues: [{ number: 79, milestone: null }],
      }),
    /milestone/,
  )
})

test('falha quando o milestone da issue fechada está vazio', () => {
  assert.throws(
    () =>
      assertClosingIssuesHaveMilestone({
        issues: [{ number: 79, milestone: { title: '   ' } }],
      }),
    /#79/,
  )
})

test('aceita issue fechada com milestone de épico', () => {
  assert.doesNotThrow(() =>
    assertClosingIssuesHaveMilestone({
      issues: [{ number: 79, milestone: { title: 'Consulta e progresso' } }],
    }),
  )
})
