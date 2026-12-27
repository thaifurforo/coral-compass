# Project Tracking — Coral Compass

## Ferramenta atual

**Ferramenta:** `github`

**Release:** `github-auto-release`

**Repositório:** `thaifurforo/coral-compass`

**Project:** `Coral Compass` — <https://github.com/users/thaifurforo/projects/4>

**Referência de padrão:** [fom-oracle](https://github.com/thaifurforo/fom-oracle) e o quadro [Fields of Mistria Oracle](https://github.com/users/thaifurforo/projects/2)

O tracking permanente do projeto fica no GitHub:

- **GitHub Issues:** fonte de verdade para user stories e tasks técnicas.
- **GitHub Project v2:** quadro operacional do Coral Compass.
- **GitHub Milestones:** agrupamento temático de roadmap, sem número de versão.
- **GitHub Releases:** histórico versionado e changelog do aplicativo.

## Estrutura

### Issues

- Cada user story usa uma issue `US-XX`.
- Cada task técnica usa uma issue `T-XX`.
- Entrega fora do breakdown do MVP também usa issue própria, como a release `1.0.0`.
- Toda issue nova nasce no Project `Coral Compass` e com um milestone temático.
- O pull request fecha a issue da entrega com `Closes`, `Fixes` ou `Resolves`.
- O pull request não entra no Project e não recebe milestone.

### Project

O Project `Coral Compass` acompanha as issues do repositório. O campo `Linked pull requests` mostra o vínculo entre issue e pull request.

O `GITHUB_TOKEN` do gate de rastreio lê a issue e o milestone. Esse token não consulta o Project privado da usuária. O orquestrador confere se a issue está no Project `Coral Compass` antes de abrir a branch e de novo antes do merge. Não se cria token extra para essa checagem.

### Milestones de roadmap

- [MVP](https://github.com/thaifurforo/coral-compass/milestone/1)
- [Ciclo atual](https://github.com/thaifurforo/coral-compass/milestone/2)

A milestone organiza o recorte de produto. Ela não representa número de versão.

- **MVP:** catálogo, busca, receitas, calendário e estado pessoal.
- **Ciclo atual:** workflow automático, suíte e2e, correção da ordem do e2e no CI e as features de produto já aprovadas deste ciclo.

O gate [`Validar rastreio do pull request`](../.github/workflows/pr-gate.yml) recusa pull request cuja issue fechada esteja sem milestone.

## Versionamento e releases

Releases automáticas nascem do merge de pull request em `main`.

- As labels `release:patch`, `release:minor` e `release:major` registram o impacto.
- O prefixo da branch define o impacto esperado. Divergência bloqueia o merge.
- Todo pull request para `main` fecha pelo menos uma issue.
- A próxima versão sai da maior GitHub Release SemVer publicada. Sem release, a base é `v0.0.0`.
- O cálculo segue SemVer: patch incrementa patch; minor incrementa minor e zera patch; major incrementa major e zera minor e patch.
- A release `v1.0.0` é a primeira versão estável do Coral Compass.

### Classificação do impacto

- `release:patch`: correção, hotfix, documentação, refatoração e chore.
- `release:minor`: capacidade funcional compatível em branch `feature`.
- `release:major`: branch `release`, breaking change, ou fechamento incompatível de contrato.

## Automação de release

O caminho suportado para publicar release é o workflow automático depois do merge em `main`.

- [`pr-gate.yml`](../.github/workflows/pr-gate.yml) valida o pull request antes do merge.
- [`auto-release.yml`](../.github/workflows/auto-release.yml) publica a GitHub Release quando o pull request entra em `main`.
- Release não nasce de workflow manual, fechamento de milestone ou fechamento avulso de issue.
- Para bloquear merge, o ruleset de `main` exige os checks `Sensores do pull request` e `Validar rastreio do pull request`.
- Depois desses checks e dos gates de [workflow-automatico.md](workflow-automatico.md), o agente mescla. A release continua automática no merge em `main`.

## Labels

- Tipo de branch: `feature`, `fix`, `hotfix`, `chore`, `refactor`, `docs`, `release`
- Impacto: `release:patch`, `release:minor`, `release:major`
- Rastreio: `user-story`, `task`, `tech-solution`, `prd`, `rf-01` a `rf-14`
- Changelog: `bug`, `documentation`, `tests`, `infra`, `changelog`, `breaking-change`, `ignore-for-release`

## Fontes ativas

- Progresso: GitHub Issues + Project v2.
- Roadmap: GitHub Milestones temáticas.
- Changelog versionado: GitHub Releases.
