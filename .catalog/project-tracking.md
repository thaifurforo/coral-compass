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
- **GitHub Milestones:** épicos do roadmap, sem número de versão.
- **GitHub Releases:** histórico versionado e changelog do aplicativo.

## Estrutura

### Issues

- Cada user story usa uma issue `US-XX`.
- Cada task técnica usa uma issue `T-XX`.
- Entrega fora do breakdown do MVP também usa issue própria, como a release `1.0.0`.
- Toda issue nova nasce no Project `Coral Compass` e com um épico (milestone) listado abaixo.
- O pull request fecha a issue da entrega com `Closes`, `Fixes` ou `Resolves`.
- O pull request não entra no Project e não recebe milestone.

### Project

O Project `Coral Compass` acompanha as issues do repositório. O campo `Linked pull requests` mostra o vínculo entre issue e pull request.

O `GITHUB_TOKEN` do gate de rastreio lê a issue e o milestone. Esse token não consulta o Project privado da usuária. O orquestrador confere se a issue está no Project `Coral Compass` antes de abrir a branch e de novo antes do merge. Não se cria token extra para essa checagem.

A label `epico-fechado` marca issue de milestone fechado. A view **Épicos abertos** filtra `-label:epico-fechado`. A criação e o salvamento dessa view ficam com a usuária.

O workflow [`epico-fechado.yml`](../.github/workflows/epico-fechado.yml) mantém a label:

- milestone `closed`: aplica `epico-fechado` em todas as issues daquele milestone;
- milestone `opened`: remove a label dessas issues;
- issue `milestoned` ou `demilestoned`: aplica se o milestone de destino estiver fechado; remove se estiver aberto ou se a issue ficar sem milestone.

O `GITHUB_TOKEN` desse workflow usa `issues: write` e `contents: read`. Não arquiva o item no fechamento do milestone.

### Milestones como épicos

No Coral Compass, **cada milestone do GitHub é um épico**. O `harness.config.yaml` mapeia o nível `epic` da hierarquia para o milestone. Milestones não representam número de versão; a versão do aplicativo continua nas GitHub Releases.

**A lista de épicos não é fechada.** Os milestones abaixo são os vigentes no repositório, não um catálogo completo. Uma feature nova, ou um conjunto de features aprovado que mereça recorte próprio no roadmap, pode virar **épico de produto novo**: crie o milestone no GitHub, registre-o neste documento e abra as issues já no Project `Coral Compass` e nesse épico. O mesmo vale para novo épico perpétuo quando o trabalho não couber nos perpétuos existentes nem no épico de produto atual.

**Épicos de produto** agrupam entregas de capacidade visível ao jogador ou infraestrutura que prepara um ciclo de produto:

| Épico | Milestone |
| --- | --- |
| MVP concluído e entregas de release ligadas ao primeiro pacote | [MVP](https://github.com/thaifurforo/coral-compass/milestone/1) |
| Consulta ao catálogo e progresso do jogador aprovados neste ciclo, mais a suíte e2e que prepara o ciclo | [Consulta e progresso](https://github.com/thaifurforo/coral-compass/milestone/2) |

**Épicos perpétuos** recebem trabalho que não é feature de produto do ciclo vigente: documentação, tracking, convenções, correções, CI e chores técnicos. Eles permanecem abertos. Os dois abaixo são os perpétuos atuais; crie outro milestone perpétuo quando uma issue não couber neles nem no épico de produto onde o trabalho deveria estar.

| Épico perpétuo | Milestone |
| --- | --- |
| Documentação do repositório, tracking e melhorias de texto | [Melhorias de Documentação](https://github.com/thaifurforo/coral-compass/milestone/3) |
| Correções de defeito, ajustes de CI, hotfixes e fixes | [Ajustes e fixes](https://github.com/thaifurforo/coral-compass/milestone/4) |

**Como escolher o épico ao criar a issue**

- Feature de produto ou suíte e2e que prepara o ciclo → o épico de produto vigente (`Consulta e progresso` hoje, ou `MVP` enquanto o trabalho ainda pertencer ao pacote inicial). Se o recorte for outro conjunto aprovado de features, use ou crie o épico de produto correspondente.
- Documentação, convenções, tracking e texto → `Melhorias de Documentação`.
- Fix, hotfix, CI e chore técnico sem entrega de produto → `Ajustes e fixes`.
- Nenhum épico existente serve → crie milestone no GitHub, atualize esta seção e só então abra a issue.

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
- Épico fechado: `epico-fechado` marca issue de milestone fechado. A view **Épicos abertos** filtra `-label:epico-fechado`.

## Fontes ativas

- Progresso: GitHub Issues + Project v2.
- Roadmap: GitHub Milestones (épicos).
- Changelog versionado: GitHub Releases.
