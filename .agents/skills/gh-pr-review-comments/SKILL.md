---
name: gh-pr-review-comments
description: Use when Codex is asked to handle GitHub PR review comments, classify unresolved review threads, decide which feedback can change code versus receive only a factual reply, or close out PR feedback with gh, git, commits, pushes, GraphQL thread resolution, and explicit scope control.
---

# GitHub PR Review Comments

## Overview

Use this skill to process open GitHub pull request review threads with auditability, explicit user approval, and strict scope control. Treat each unresolved thread as a decision that must be classified before any code change or GitHub reply.

This skill is reviewer-agnostic. Include open review threads from any author by default, including Copilot. Filter by author, file, or thread only when the user explicitly asks for that scope.

## Canonical Definition: "Open Comments"

For this skill, "open comments" means only inline review threads on changed files.

- Include only review threads from `repository.pullRequest.reviewThreads` / `pull_request_read(method="get_review_comments")`.
- Include only code-review conversation threads (the same kind that shows `Resolve conversation` in GitHub UI).
- Count as open only items with `isResolved=false`.
- Keep `isOutdated=true` items in the open set when `isResolved=false`.
- Exclude top-level PR conversation comments (`pull_request_read(method="get_comments")`).
- Exclude general review summaries (`pull_request_read(method="get_reviews")`).

### Mandatory Open-Thread Filter Set

Apply these filters in this exact order before any classification:

1. Correct source: pull from PR GraphQL `reviewThreads`.
2. Type scope: keep only code-review conversation threads (`Resolve conversation` type).
3. Open status: keep only `isResolved=false`.
4. Full pagination: fetch all pages (`first: 100` + `endCursor`) until completion.
5. Author scope: no author filter before open-status filtering.

Never skip or reorder this filter set.

### Glossary

- review comment: inline comment in a review thread attached to a diff location.
- free PR comment: top-level PR conversation comment, not attached to diff thread.
- resolved thread: review thread where `isResolved=true`.
- outdated unresolved thread: review thread where `isOutdated=true` and `isResolved=false`; still open for this workflow.

## Required Workflow

1. Identify the PR and branch.
   - Use `gh pr view` to read the PR number, URL, title, body, base branch, head branch, and current review state.
   - Use `git status --short` before changing files. Do not overwrite or revert unrelated user or third-party changes.
   - Confirm the local checkout matches the PR head branch or deliberately switch only when needed.

2. Gather the full review surface before planning.
    - Read the current diff with `gh pr diff`, `git diff`, or local file inspection as appropriate.
    - Query open review threads with `gh api graphql` or `pull_request_read(method="get_review_comments")`; include thread IDs, resolved state, outdated state when available, comment author, body, path, line, reply IDs, and existing replies.
    - Treat `reviewThreads` / `get_review_comments` as the only source of pending items for this skill.
    - Never use `get_comments` or `get_reviews` to count pending review work.
    - Apply the Mandatory Open-Thread Filter Set exactly as written (source -> type -> status -> pagination -> no-author-filter).
    - Pagination is mandatory: keep requesting pages using `pageInfo { hasNextPage endCursor }` until `hasNextPage=false`.
    - Aggregate all pages into one working set before any classification or "no open threads" conclusion.
    - Include all unresolved review threads by default (`isResolved=false`) and only filter by author if the user explicitly requests it after the open set is built.
    - Keep unresolved outdated threads in the open set when `isResolved=false`.
    - Keep the comment author in the working notes and user-facing plan for auditability.
    - Record an explicit collection checkpoint: `pages_fetched`, `total_threads_collected`, `unresolved_threads_collected`, `completed_pagination=true`.

3. Build the active scope gate before classifying any thread.
   - Collect the PR title, PR body, and PR metadata first.
   - Identify whether the PR closes an issue through `Closes`, `Fixes`, or `Resolves` in the PR body.
   - If a closing issue exists, read that issue's title and body and treat it as the only linked issue scope by default.
   - Build an `active scope` note using only: PR title, PR body, and the closed issue title/body when present.
   - Do not use the parent issue, epic, or US to expand scope unless that broader requirement is explicitly restated in the PR body or in the closed issue itself.
   - If no closing issue exists, reduce the scope analysis to PR title and PR body only.
   - Write the scope note before classifying comments so every thread decision can cite the same scope source.

4. Classify every open thread before editing.
   - `implement`: the comment identifies a real issue that is clearly inside the active scope and should be fixed in code.
   - `respond-only: out-of-scope`: the comment is technically valid or plausible, but falls outside the active scope built from the PR and closed issue.
   - `respond-only: outdated`: the code changed so the comment no longer applies.
   - `respond-only: already-resolved`: the requested behavior is already present in the current branch.
   - `respond-only: do-not-apply`: the suggestion is incorrect, harmful, conflicts with project rules, or should not be applied for technical reasons unrelated to scope.
   - `defer/needs-user-decision`: the right outcome depends on product intent, risk, or a tradeoff the user must decide.

5. Apply the mandatory scope rules.
   - Out-of-scope comments never generate code edits in the current PR.
   - Out-of-scope comments always receive an objective reply in Portuguese explaining the scope boundary.
   - Out-of-scope comments always produce a registration task for `.catalog/concerns.md`.
   - Never use "small cleanup", "already in this file", "better to fix now", or "the parent issue covers it" as justification to expand scope.
   - Never use review comments to expand the PR scope without fresh user approval.

6. Present an approval plan before editing.
   - Stop and show the user a concise plan before making any code changes or GitHub replies.
   - Group `implement` threads by behavioral intent and state exactly how they will be fixed.
   - List the verification commands planned for the code changes.
   - List each respond-only thread with the classification and the intended reply or objective reply intent.
   - Separate out-of-scope items explicitly so the user can see that they will not be implemented in this PR.
   - List deferred threads with the specific decision needed.
   - Do not apply fixes, commit, push, reply, or resolve threads until the user approves the plan.
   - Before each approved plan execution, create a compact context-reset handoff with: PR number, active scope source, collection checkpoint, approved actions, planned verification, respond-only replies, deferred threads, and any user decisions.
   - After the handoff, pass the Context Reset Gate below before implementation starts. Resume execution only from the handoff plus fresh local/remote state checks.

### Context Reset Gate

Before executing an approved review/fix plan, prefer a real context reset, but do not ask the user to send `/clear` into a plain chat window where it will be treated as a normal message.

Use the first available option:

1. `automatic-reset`: if the agent interface exposes a real context/session reset capability that the agent can trigger, use it automatically after writing the handoff.
2. `user-command-reset`: if automatic reset is unavailable and the user is in an interface where `/clear` is known to be accepted as a session command, ask the user to run `/clear` there before implementation continues.
3. `handoff-only-fresh-state`: if neither automatic reset nor a real user command interface is available, do not request `/clear`. Continue only from the compact handoff and immediately re-check fresh local/remote state, including branch, `git status --short`, PR metadata, diff, review threads with full pagination, and any required check status that affects the next action.

Record the selected reset mode in the working notes before editing. If the selected mode is `handoff-only-fresh-state`, explicitly state that no reliable context reset command was available in the current interface.

7. Apply only approved fixes.
   - Make only the edits approved for `implement` threads.
   - Keep changes inside the active PR review scope. Do not opportunistically refactor unrelated code.
   - For this repository, respect the layer order `Types -> Config -> Repository -> Service -> Runtime -> UI`; UI must not implement business rules or access filesystem, SQLite, parsing, save files, or local installation data directly.
   - Run the narrowest meaningful verification first, then broader checks when the touched area warrants it.
   - If a verification command cannot run, capture the exact failure and do not imply the change is verified.

8. Commit and push before replying when patches were made.
   - Re-run `git status --short` and review the diff.
   - Stage selectively so unrelated changes are not included.
   - Commit with a Conventional Commit / semantic commit message, such as `fix: ...`, `docs: ...`, `test: ...`, `ci: ...`, or `chore: ...`, matching the reviewed change.
   - Push the PR branch before responding to or resolving threads.
   - Do not reply "fixed" to a thread for an unpushed local patch.

9. Re-query threads after the push or before respond-only handling.
    - Fetch the latest thread state with `gh api graphql`.
    - Re-run full pagination (`hasNextPage/endCursor`) and rebuild the full thread set before deciding what remains unresolved.
    - Determine remaining pending work only from unresolved inline review threads (`isResolved=false`).
    - Identify which comments became outdated, which remain unresolved, and which still need a response.
    - Do not assume GitHub updated thread state until the fresh query confirms it.

10. Respond and resolve thread-by-thread.
    - Reply to each `implement` thread with the concrete action taken and reference the commit SHA when a patch was pushed.
    - Reply to `respond-only: out-of-scope` with a short Portuguese response that states the item was not changed in this PR because it is outside the current scope, that it can be re-evaluated later, and that it was registered in `.catalog/concerns.md`.
    - Reply to `respond-only: already-resolved`, `respond-only: outdated`, and `respond-only: do-not-apply` threads with a concise objective justification.
    - Resolve only threads that were actually treated by a pushed commit, are objectively outdated, are already resolved, or have a clear non-application justification.
    - Do not resolve a comment without an objective response.
    - Leave `defer/needs-user-decision` threads unresolved unless the user made the decision and approved the response.

11. Enter the post-implementation check loop (mandatory).
   - Return to planning mode immediately after each implementation/push round.
   - Inspect PR checks and identify the required checks for merge (for this repository, include at least `CI` and `PR Release Gate` when they are required).
   - If required checks are red or pending due to failures, produce a new concise fix plan focused only on those failures and any direct regressions.
   - Require explicit user approval for each new fix plan before editing again.
   - Treat each approved fix plan as a new plan execution: write a fresh context-reset handoff and pass the Context Reset Gate before editing.
   - Apply only the approved fixes, commit, push, and re-check statuses.
   - Repeat until all required checks are green.

12. Enforce no-regression behavior on each loop iteration.
    - Keep every fix cycle inside the active PR review scope; do not add unrelated cleanup.
    - Re-run the narrowest meaningful verification first, then broader checks only when needed by touched areas.
    - If the same required checks keep failing with no measurable progress across iterations, stop automatic looping and escalate to the user with: failing check names, latest error signals, attempted fixes, and explicit pending decisions.

13. Re-query review threads after required checks are green.
    - Fetch open/unresolved threads again with `gh api graphql` using full pagination to detect new comments posted during the check/fix loop.
    - Treat only unresolved inline review threads as applicable pending items.
    - If new applicable threads exist, restart the full cycle: scope gate -> classify -> approval plan -> implement/respond -> commit/push -> check loop.
    - If no new applicable thread exists, proceed to final confirmation.

14. Final confirmation.
    - Re-query unresolved review threads with full pagination.
    - Confirm that no approved applicable thread remains unresolved.
    - Confirm and report the final completeness gate: `pages_fetched`, `total_threads_collected`, `unresolved_threads_collected`, and `completed_pagination=true`.
    - When available, report the concrete pagination total (example format: `total_threads_collected=156`).
    - Confirm required checks are green at completion time.
    - Report any remaining unresolved thread with its author, reason, and next action.

## Approval Plan Format

Use a compact plan like this before editing:

```markdown
## PR Review Comment Plan

### Scope gate
- PR: <number> — <title>
- Escopo ativo: <resumo baseado em PR title/body e issue fechada>
- Issue fechada considerada: <issue ou none>

### Will implement
- Thread <id> by <author> on `<path>:<line>`: <summary>
  - Fix: <specific code change>
  - Verification: `<command>`

### Will respond only
- Thread <id> by <author> on `<path>:<line>`: <classification>
  - Reply intent: <short factual reply>

### Out of scope / will not implement
- Thread <id> by <author> on `<path>:<line>`: <why it is outside active scope>
  - Reply intent: <pt-BR scope reply>
  - Concerns entry: <short debt record to add in `.catalog/concerns.md`>

### Deferred
- Thread <id> by <author> on `<path>:<line>`: <decision needed>
```

If a section is empty, write `None`.

## .catalog/concerns.md Contract

When a technically valid review comment is out of scope, record it in `.catalog/concerns.md` as active technical debt or active concern.

Minimum fields for each new review-driven entry:

- Short description
- Category / severity
- Origin as `PR #N / thread <id> / reviewer <login>`
- Reason it is out of scope
- Suggested re-evaluation action
- Registration date in ISO format

Resolved items must be removed from `.catalog/concerns.md`. The PR that resolves the item must describe what was resolved and how.

## Rationalization Table

Treat these as hard stop red flags:

| Rationalization | Required conclusion |
|---|---|
| "É uma melhoria pequena." | Still out of scope unless the active scope explicitly covers it. |
| "Já estou no arquivo, aproveito." | Prohibited scope creep. Do not patch it. |
| "A US-mãe cobre isso." | Ignore unless that requirement is explicitly restated in the PR body or closed issue. |
| "Melhor resolver agora para evitar outro review." | Prohibited scope expansion without new approval. |

## GraphQL Notes

Use `gh api graphql` for review thread operations when `gh pr view` does not expose enough detail. Prefer variables over string interpolation for IDs. Typical operations:

- Query PR review threads and comments from `repository.pullRequest.reviewThreads`.
- Add a reply with `addPullRequestReviewThreadReply`.
- Resolve a thread with `resolveReviewThread`.
- Always request `pageInfo { hasNextPage endCursor }` and execute cursor pagination until completion.
- Never classify or close the workflow from a partial page sample.

Keep GraphQL responses in the working notes long enough to avoid mixing up thread IDs, but do not commit temporary outputs unless the user asks.

## Guardrails

- Do not edit code, commit, push, reply, or resolve threads before the user approves the review comment plan.
- Do not start executing any approved review/fix plan until a compact handoff exists and the Context Reset Gate has been completed.
- Do not ask the user to send `/clear` in a plain chat interface where it is not a real session command.
- Do not resolve any comment without a direct response explaining the outcome.
- Do not respond to threads before pushing when the response depends on a local patch.
- Do not alter old resolved comments unless the user explicitly asks.
- Do not mix review fixes with unrelated cleanup or refactors.
- Never revert or overwrite changes made by the user or other agents.
- Do not expose internal scores, private reasoning, or speculation in GitHub replies; keep replies factual and auditable.
- Require fresh user approval before each new fix plan created by the post-implementation check loop.
- Do not claim completion while required checks are failing or pending due to actionable failures.
- If iterative fixes stop producing progress, pause and escalate with objective diagnostics instead of forcing more blind retries.
- Do not conclude "no open threads" unless the completeness gate confirms pagination finished and full aggregation succeeded.
- Do not use `get_comments` or `get_reviews` as pending-review sources for this skill.
- Do not filter by author before building the unresolved open-thread set.
- Do not treat non-thread PR comments as review-thread workload.
- Do not accept an out-of-scope review comment with a local patch "just this once".
- Do not use a review thread to expand the task without fresh user approval.
- Every out-of-scope reply must leave an audit trail in `.catalog/concerns.md`.

## Validation and Pressure Tests

Run this RED/GREEN/REFACTOR battery before declaring the skill done:

1. RED baseline without this scope gate:
    - Comment is technically valid but outside the task closed by the PR.
    - Comment tries to pull in a parent issue or US not explicitly assumed by the PR.
    - Comment suggests a tempting cleanup that is outside the declared scope.
    - Scenario with many free PR comments and few inline unresolved threads; baseline tends to overcount open work.
    - Scenario where author filtering is applied too early; baseline drops valid unresolved threads from other reviewers.
2. Document the baseline rationalizations verbatim when they appear:
   - "É uma melhoria pequena."
   - "Já estou no arquivo, aproveito."
   - "A US-mãe cobre isso."
   - "Melhor resolver agora para evitar outro review."
3. GREEN with this skill present:
    - The same out-of-scope cases are classified as `respond-only: out-of-scope`.
    - No code patch is proposed for those cases.
    - The reply is in Portuguese and states scope boundary, later re-evaluation, and `.catalog/concerns.md` registration.
    - Pending count includes only unresolved inline review threads (`isResolved=false`), not free PR comments.
    - Threads with `isOutdated=true` and `isResolved=false` remain in the open set.
    - Full pagination summary is explicit (`pages_fetched`, `total_threads_collected`, `unresolved_threads_collected`, `completed_pagination=true`).
4. REFACTOR:
   - Re-check loopholes and add red flags if a new rationalization appears.
   - Keep in-scope comments working as `implement`.

## Response Style

GitHub thread replies should be short, specific, and in Portuguese brasileiro:

- For applied changes: `Corrigido em <sha>: <descrição curta>.`
- For already resolved: `Isso já está atendido no branch atual; não foi necessária nova alteração.`
- For outdated: `A thread ficou desatualizada após as mudanças mais recentes; o trecho referenciado não se aplica mais.`
- For not applied: `Não apliquei a sugestão por <motivo técnico específico>.`
- For out of scope: `Não ajustei este ponto neste PR porque ele está fora do escopo da task/descrição atual. O item pode ser reavaliado depois e foi registrado em .catalog/concerns.md.`
