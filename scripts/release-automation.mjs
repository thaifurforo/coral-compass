import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const BRANCH_TYPES = ['feature', 'fix', 'hotfix', 'chore', 'refactor', 'docs', 'release']
export const RELEASE_IMPACT_LABELS = ['release:patch', 'release:minor', 'release:major']

const DEFAULT_REPOSITORY = 'thaifurforo/coral-compass'
const BRANCH_PATTERN = /^(feature|fix|hotfix|chore|refactor|docs|release)\/([1-9]\d*)-([a-z0-9]+(?:-[a-z0-9]+)*)$/
const VERSION_PATTERN = /^v(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)$/
const CLOSING_PATTERN = new RegExp([
  String.raw`<!--[\s\S]*?(?:-->|$)|`,
  String.raw`(?<![\p{L}\p{M}\p{N}_])(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)(?:\s*:\s*|\s+)`,
  String.raw`(?:(?<shortRepository>[\w.-]+/[\w.-]+)?#(?<shortNumber>\d+)(?![\p{L}\p{M}\p{N}_])`,
  String.raw`|(?<openingAngle><)?https?://(?:www\.)?github\.com/(?<urlRepository>[\w.-]+/[\w.-]+)/issues/(?<urlNumber>\d+)`,
  String.raw`(?:(?<closingAngle>>)|(?=[.,;:!)]*(?:\s|$))))`,
].join(''), 'giu')

export function getLabelNames(labels = []) {
  return labels
    .map((label) => (typeof label === 'string' ? label : label?.name))
    .filter((name) => typeof name === 'string' && name.trim().length > 0)
}

export function getClosingIssueNumbers(body, repository = DEFAULT_REPOSITORY) {
  if (typeof body !== 'string' || body.trim().length === 0) {
    return []
  }

  const localRepository = repository.toLowerCase()
  const numbers = new Set()
  for (const { groups } of body.matchAll(CLOSING_PATTERN)) {
    const issueNumber = groups.shortNumber ?? groups.urlNumber
    if (!issueNumber || Boolean(groups.openingAngle) !== Boolean(groups.closingAngle)) {
      continue
    }
    const referenceRepository = groups.shortRepository ?? groups.urlRepository
    const number = Number(issueNumber)
    if (referenceRepository && referenceRepository.toLowerCase() !== localRepository) {
      throw new Error(`O pull request referencia uma issue de outro repositório: ${referenceRepository}#${number}.`)
    }
    numbers.add(number)
  }
  return [...numbers]
}

export function parseBranchName(headRefName) {
  const match = BRANCH_PATTERN.exec(headRefName ?? '')
  if (!match) {
    throw new Error(
      'O nome da branch precisa seguir tipo/numero-slug, com tipo feature, fix, hotfix, chore, refactor, docs ou release.',
    )
  }

  return {
    type: match[1],
    issueNumber: Number(match[2]),
    slug: match[3],
  }
}

export function resolveExpectedImpact({ branchType, labels = [] }) {
  const labelNames = getLabelNames(labels)
  if (labelNames.includes('breaking-change') || branchType === 'release') {
    return 'release:major'
  }
  if (branchType === 'feature') {
    return 'release:minor'
  }
  if (['fix', 'hotfix', 'chore', 'refactor', 'docs'].includes(branchType)) {
    return 'release:patch'
  }
  throw new Error(`Tipo de branch sem impacto de release: ${branchType}`)
}

export function convertToReleaseVersion(version) {
  const match = VERSION_PATTERN.exec(version)
  if (!match?.groups) {
    throw new Error(`A versão da release precisa usar o formato vMAJOR.MINOR.PATCH: ${version}`)
  }

  return {
    version,
    major: Number(match.groups.major),
    minor: Number(match.groups.minor),
    patch: Number(match.groups.patch),
  }
}

function compareReleaseVersion(left, right) {
  for (const part of ['major', 'minor', 'patch']) {
    if (left[part] < right[part]) {
      return -1
    }
    if (left[part] > right[part]) {
      return 1
    }
  }
  return 0
}

export function getLatestSemVerReleaseTag(releases = []) {
  let latest = null

  for (const release of releases) {
    if (release?.isDraft || release?.draft) {
      continue
    }

    const tagName = release?.tagName ?? release?.tag_name
    if (typeof tagName !== 'string' || tagName.length === 0) {
      continue
    }

    try {
      const parsed = convertToReleaseVersion(tagName)
      if (latest === null || compareReleaseVersion(parsed, latest) > 0) {
        latest = parsed
      }
    } catch {
      continue
    }
  }

  return latest?.version ?? 'v0.0.0'
}

export function getNextReleaseVersion(currentVersion, impactLabel) {
  const parsed = convertToReleaseVersion(currentVersion)

  switch (impactLabel) {
    case 'release:patch':
      return `v${parsed.major}.${parsed.minor}.${parsed.patch + 1}`
    case 'release:minor':
      return `v${parsed.major}.${parsed.minor + 1}.0`
    case 'release:major':
      return `v${parsed.major + 1}.0.0`
    default:
      throw new Error(`Label de impacto de release não suportada: ${impactLabel}`)
  }
}

export function isStableRelease(version) {
  return convertToReleaseVersion(version).major >= 1
}

export function getIssueMilestoneTitle(issue) {
  const milestone = issue?.milestone
  if (typeof milestone === 'string') {
    const title = milestone.trim()
    return title.length > 0 ? title : null
  }

  const title = milestone?.title
  if (typeof title !== 'string') {
    return null
  }

  const trimmed = title.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function assertClosingIssuesHaveMilestone({ issues = [] } = {}) {
  const missing = issues.filter((issue) => getIssueMilestoneTitle(issue) === null)
  if (missing.length === 0) {
    return
  }

  const formatted = missing.map((issue) => `#${issue.number}`).join(', ')
  throw new Error(`A issue fechada precisa ter milestone: ${formatted}`)
}

function getTypeLabels(labelNames) {
  return labelNames.filter((name) => BRANCH_TYPES.includes(name))
}

function getImpactLabels(labelNames) {
  return labelNames.filter((name) => RELEASE_IMPACT_LABELS.includes(name))
}

export function assertPullRequest({ pullRequest, existingIssueNumbers = [], repository }) {
  const body = pullRequest?.body ?? ''
  const issueNumbers = getClosingIssueNumbers(body, repository)
  if (issueNumbers.length === 0) {
    throw new Error('O pull request precisa fechar pelo menos uma issue com Closes, Fixes ou Resolves.')
  }

  const missingIssues = issueNumbers.filter((number) => !existingIssueNumbers.includes(number))
  if (missingIssues.length > 0) {
    const formatted = missingIssues.map((number) => `#${number}`).join(', ')
    throw new Error(`O pull request referencia issue inexistente neste repositório: ${formatted}`)
  }
  if (issueNumbers.length > 1) {
    throw new Error('O pull request precisa fechar exatamente uma issue distinta.')
  }

  const branch = parseBranchName(pullRequest?.headRefName)
  if (!issueNumbers.includes(branch.issueNumber)) {
    throw new Error(
      `O número #${branch.issueNumber} da branch precisa estar entre as issues fechadas pelo pull request.`,
    )
  }

  const labelNames = getLabelNames(pullRequest?.labels)
  const typeLabels = getTypeLabels(labelNames)
  if (typeLabels.length !== 1 || typeLabels[0] !== branch.type) {
    throw new Error(
      `O pull request precisa ter exatamente a label de tipo ${branch.type}, igual ao prefixo da branch.`,
    )
  }

  if (pullRequest?.baseRefName !== 'main') {
    return {
      branch,
      issueNumbers,
      impactLabel: null,
    }
  }

  const impactLabels = getImpactLabels(labelNames)
  if (impactLabels.length !== 1) {
    throw new Error(
      'O pull request para main precisa ter exatamente uma label de impacto: release:patch, release:minor ou release:major.',
    )
  }

  const expectedImpact = resolveExpectedImpact({
    branchType: branch.type,
    labels: labelNames,
  })
  if (impactLabels[0] !== expectedImpact) {
    throw new Error(
      `A label de impacto precisa ser ${expectedImpact} para a branch ${pullRequest.headRefName}.`,
    )
  }

  return {
    branch,
    issueNumbers,
    impactLabel: impactLabels[0],
  }
}

function runGh(args, { allowFailure = false } = {}) {
  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    env: process.env,
  })

  if (result.status !== 0) {
    if (allowFailure) {
      return null
    }
    const detail = (result.stderr || result.stdout || '').trim()
    throw new Error(`gh ${args.join(' ')} falhou.${detail ? ` ${detail}` : ''}`)
  }

  const output = (result.stdout ?? '').trim()
  if (output.length === 0) {
    return null
  }
  return JSON.parse(output)
}

function writeJsonTempFile(payload) {
  const directory = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), 'release-payload-'))
  const path = join(directory, 'payload.json')
  writeFileSync(path, `${JSON.stringify(payload)}\n`, 'utf8')
  return path
}

function runGhApi(endpoint, method, payload) {
  const payloadFile = writeJsonTempFile(payload)
  return runGh(['api', endpoint, '--method', method, '--input', payloadFile])
}

function getPullRequestFromGitHub(repository, pullRequestNumber) {
  return runGh([
    'pr',
    'view',
    String(pullRequestNumber),
    '--repo',
    repository,
    '--json',
    'number,body,labels,title,headRefName,baseRefName',
  ])
}

function getIssueFromGitHub(repository, issueNumber) {
  const issue = runGh(['api', `repos/${repository}/issues/${issueNumber}`], { allowFailure: true })
  if (issue === null || issue.pull_request !== undefined) {
    return null
  }
  return issue
}

function getClosingIssuesFromGitHub(repository, issueNumbers) {
  return issueNumbers
    .map((issueNumber) => getIssueFromGitHub(repository, issueNumber))
    .filter((issue) => issue !== null)
}

function validatePullRequestOnGitHub(repository, pullRequestNumber) {
  const pullRequest = getPullRequestFromGitHub(repository, pullRequestNumber)
  const issueNumbers = getClosingIssueNumbers(pullRequest.body ?? '', repository)
  const closingIssues = getClosingIssuesFromGitHub(repository, issueNumbers)
  const existingIssueNumbers = closingIssues.map((issue) => issue.number)
  const result = assertPullRequest({ pullRequest, existingIssueNumbers, repository })
  assertClosingIssuesHaveMilestone({ issues: closingIssues })
  const issues = result.issueNumbers.map((number) => `#${number}`).join(', ')
  const impact = result.impactLabel ? ` e impacto ${result.impactLabel}` : ''
  console.log(`Pull request #${pullRequestNumber} vinculado a ${issues}${impact}.`)
  return { pullRequest, ...result }
}

function buildReleaseNotes({
  repository,
  version,
  targetCommitish,
  previousTag,
  impactLabel,
  issueNumbers,
}) {
  const payload = {
    tag_name: version,
    target_commitish: targetCommitish,
    configuration_file_path: '.github/release.yml',
  }
  if (previousTag !== 'v0.0.0') {
    payload.previous_tag_name = previousTag
  }

  const generated = runGhApi(`repos/${repository}/releases/generate-notes`, 'POST', payload)
  const issueText = issueNumbers.length > 0 ? issueNumbers.map((number) => `#${number}`).join(', ') : 'nenhuma'
  const gate = [
    '## Automação de Release',
    '',
    `- Impacto: \`${impactLabel}\``,
    `- Issues vinculadas: ${issueText}`,
    '- Publicado a partir de um PR mesclado em `main`',
  ].join('\n')

  return `${gate}\n\n${generated.body}`
}

function publishMergedPullRequest(repository, pullRequestNumber, targetCommitish) {
  const validated = validatePullRequestOnGitHub(repository, pullRequestNumber)
  if (validated.pullRequest.baseRefName !== 'main' || !validated.impactLabel) {
    throw new Error('A publicação de release só ocorre para pull request mesclado em main.')
  }

  const labelsToCopy = [validated.branch.type, validated.impactLabel]
  for (const issueNumber of validated.issueNumbers) {
    runGhApi(`repos/${repository}/issues/${issueNumber}/labels`, 'POST', { labels: labelsToCopy })
  }

  const releases = runGh([
    'release',
    'list',
    '--repo',
    repository,
    '--limit',
    '100',
    '--json',
    'tagName,isDraft,isPrerelease',
  ]) ?? []
  const previousTag = getLatestSemVerReleaseTag(releases)
  const nextVersion = getNextReleaseVersion(previousTag, validated.impactLabel)
  const releaseNotes = buildReleaseNotes({
    repository,
    version: nextVersion,
    targetCommitish,
    previousTag,
    impactLabel: validated.impactLabel,
    issueNumbers: validated.issueNumbers,
  })
  const stable = isStableRelease(nextVersion)

  runGhApi(`repos/${repository}/releases`, 'POST', {
    tag_name: nextVersion,
    target_commitish: targetCommitish,
    name: nextVersion,
    body: releaseNotes,
    draft: false,
    prerelease: !stable,
    make_latest: stable ? 'true' : 'false',
  })

  console.log(`Release ${nextVersion} publicada a partir do PR #${pullRequestNumber}.`)
}

function readArg(flag) {
  const index = process.argv.indexOf(flag)
  if (index === -1 || index === process.argv.length - 1) {
    return undefined
  }
  return process.argv[index + 1]
}

function runCli() {
  const mode = readArg('--mode')
  const repository = readArg('--repository') ?? process.env.GITHUB_REPOSITORY
  const pullRequestNumber = Number(readArg('--pr'))
  const targetCommitish = readArg('--target') ?? 'main'

  if (!mode) {
    throw new Error('Informe --mode ValidatePullRequest ou PublishMergedPullRequest.')
  }
  if (!repository) {
    throw new Error('Informe --repository ou defina GITHUB_REPOSITORY.')
  }
  if (!Number.isInteger(pullRequestNumber) || pullRequestNumber <= 0) {
    throw new Error('Informe --pr com o número do pull request.')
  }

  if (mode === 'ValidatePullRequest') {
    validatePullRequestOnGitHub(repository, pullRequestNumber)
    return
  }

  if (mode === 'PublishMergedPullRequest') {
    publishMergedPullRequest(repository, pullRequestNumber, targetCommitish)
    return
  }

  throw new Error(`Modo não suportado: ${mode}`)
}

const invokedDirectly =
  Boolean(process.argv[1]) && fileURLToPath(import.meta.url) === resolve(process.argv[1])

if (invokedDirectly) {
  try {
    runCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }
}
