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

**A lista de épicos não é fechada.** Ela contém os vigentes no repositório, não um catálogo completo. Épicos finalizáveis podem representar:

- **Iniciativa:** objetivo técnico ou funcional amplo, agrupando uma US, várias tarefas ou uma dívida reconhecida;
- **Onda:** grupo aprovado de features entregues no mesmo ciclo;
- **Jornada:** fluxo completo da jogadora, da entrada à conclusão da tarefa;
- **Release:** pacote fechado que precisa ser publicado junto, sem usar o nome da versão como nome do épico.

Os épicos finalizáveis são abertos quando o trabalho aprovado entra no ciclo e fechados pelo agente quando a última tarefa termina. Antes do fechamento, o agente confere se há escopo aprovado sem issue; escopo não registrado não pode ser considerado encerrado. Ao fechar o épico, o workflow automático marca suas issues com `epico-fechado`. Uma issue reaberta, uma tarefa criada para a mesma entrega ou trabalho aprovado movimentado para o épico exige reabrir o milestone antes de vincular a issue.

**Épicos perpétuos** não representam um produto concluído. Eles permanecem abertos enquanto houver essa categoria recorrente:

| Épico perpétuo | Milestone |
| --- | --- |
| Documentação do repositório, tracking, convenções e melhorias de texto | [Documentação](https://github.com/thaifurforo/coral-compass/milestone/3) |
| Correções de defeito, ajustes pontuais, hotfixes e fixes | [Ajustes e fixes](https://github.com/thaifurforo/coral-compass/milestone/4) |
| Dívidas técnicas, infraestrutura, CI e chores recorrentes | [Melhorias e dívidas técnicas](https://github.com/thaifurforo/coral-compass/milestone/8) |

**Épicos finalizáveis vigentes**:

| Épico | Tipo | Milestone |
| --- | --- | --- |
| Catálogo, busca, receitas, calendário e estado pessoal aprovados no primeiro pacote | Jornada ou release concluída | [MVP](https://github.com/thaifurforo/coral-compass/milestone/1) |
| Consulta ao catálogo e progresso do jogador aprovados neste ciclo | Onda concluída | [Consulta e progresso](https://github.com/thaifurforo/coral-compass/milestone/2) |
| Redução de custo e repetição dos gates sem perder cobertura | Iniciativa concluída | [Redução do custo dos gates](https://github.com/thaifurforo/coral-compass/milestone/6) |
| Recuperação de tradução, nomes preservados e ícones do catálogo | Iniciativa | [Tradução e ícones do catálogo](https://github.com/thaifurforo/coral-compass/milestone/5) |
| Correção de duplicatas, identidade, dados e integridade do catálogo | Iniciativa | [Confiabilidade dos dados do catálogo](https://github.com/thaifurforo/coral-compass/milestone/7) |

**Como escolher o épico ao criar a issue**

- Entrega aprovada com o mesmo objetivo de um épico finalizável vigente → usar esse épico, mesmo que a tarefa seja fix, refactor, docs ou chore;
- Conjunto novo aprovado de features, objetivo técnico ou pacote de release que mereça recorte próprio → criar um épico finalizável no GitHub;
- Documentação, tracking, convenções ou texto sem entrega de produto → `Documentação`;
- Correção pontual, ajuste de defeito ou hotfix sem novo ciclo de produto → `Ajustes e fixes`;
- Dívida técnica, infraestrutura, CI ou chore recorrente sem entrega de produto → `Melhorias e dívidas técnicas`;
- Nenhum épico existente ou perpétuo serve → criar milestone no GitHub, atualizar esta seção e só então abrir a issue.

Os registros históricos de teste sem entrega de produto (`probe-blocked`, `probe-create-2` e `probe-do-not-keep`) não devem receber épico retrospectivamente. Eles são mantidos fechados fora da classificação atual. Esse regime não se aplica a issues novas ou a tarefas de entrega.

No fechamento manual pelo agente, a sequência é: conferir a última tarefa fechada, conferir o escopo aprovado e a ausência de issue pendente, atualizar esta lista e fechar o milestone no GitHub. O fechamento não é uma release; releases continuam nas GitHub Releases.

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
