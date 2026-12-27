# Coral Compass — Workflow automático de implementação

Este documento registra o workflow automático aprovado. As regras do workflow ficam só em `.catalog/`. As skills do harness na pasta local `.agents/skills` continuam como guia de execução e não substituem este texto.

O repositório segue o GitHub Flow tipado de [.catalog/conventions.md](conventions.md), o tracking de [.catalog/project-tracking.md](project-tracking.md) e o pipeline de [.catalog/cicd.md](cicd.md).

## Abordagem

A abordagem aprovada é a **A**: pipeline do harness, com pergunta à usuária só antes de um ciclo.

O harness continua: recorte da feature, arquitetura e interface quando o recorte mudar contrato ou tela, tasks, implementação, review, testes, documentação e CI. Os gates humanos de review, merge e release passam a ser gates de agentes e de CI.

A unidade de entrega continua sendo a task, com uma branch e um pull request. A feature escolhida vira recorte com user story, critérios de aceite e tasks. Stories seguem em sequência. Tasks da mesma story só andam em paralelo quando as branches forem independentes.

## Quando a usuária entra

A usuária entra antes do ciclo. O workflow não começa sem o ok dela.

1. A usuária escolhe as features.
2. A usuária revisa requisitos e critérios de aceite.
3. Conflito ou pergunta aberta é perguntado antes do workflow começar.
4. A usuária dá ok. Só então o ciclo automático segue.

Depois desse ok, review, testes, QA, merge e release seguem sem nova rodada de aprovação de código. Se o mesmo Blocker persistir depois de três rodadas de correção, o ciclo para e pergunta à usuária.

## Requisitos do ciclo atual

Os requisitos do ciclo atual estão aprovados no arquivo `ciclo-atual-requisitos.md` do Project. Este repositório não copia esse texto, não copia progresso pessoal e não copia save.

Neste ciclo:

- A suíte e2e é a primeira entrega, antes das features de produto do ciclo.
- Filtro e ordenação, inventário só com itens marcados, presentes de NPC e botões de oferta e de doação saem primeiro.
- A leitura de save é entrega própria, em release posterior. O número de cada release continua automático no merge em `main`.

Esta gravação do workflow não implementa a suíte e2e nem as features de produto.

## Papéis e modelos

Cada papel abaixo é uma sessão própria. Review, testes unitários, testes funcionais, e2e e QA são feitos por agentes diferentes do implementador. As sessões não compartilham memória.

| Papel | Modelo | Faz | Não faz |
|---|---|---|---|
| Orquestrador | o ambiente do ciclo | Encadeia etapas, cria issues no Project `Coral Compass` e com milestone, dispara papéis, confere gates e mescla o PR depois dos gates | Escrever o código da feature, julgar a própria revisão, mudar critério de aceite |
| Especificação | sessão própria, antes do ciclo | Confere se requisito e critério estão claros e registra pergunta aberta | Começar implementação com pergunta aberta |
| Planejamento | sessão própria | Quebra em user story e tasks, com dependência e gate | Inventar comportamento que o critério não pede |
| Implementador | Composer | Código da task, na branch da issue | Revisar, testar como juiz, fazer QA, mesclar |
| Autor de testes | Grok | Testes unitários e funcionais a partir do critério e do diff | Receber o relato do implementador como prova |
| Revisor | Grok | Review do diff contra o critério e as convenções | Reescrever o critério para o código passar |
| QA | Grok | Exercita o build do pull request; cobre e2e quando a suíte existir | Aceitar o “como testar” do PR sem reproduzir; depender do preview publicado |
| Documentação | sessão própria, quando o contrato mudar | Atualiza `.catalog/` só quando a entrega muda contrato, interface ou convenção | Duplicar issue em markdown de status |
| CI | GitHub Actions | Espera `Sensores do pull request` e `Validar rastreio do pull request` | Tratar CI verde como substituto de QA de tela |

O implementador pode rodar lint, typecheck e os testes já existentes para não abrir pull request quebrado. Essa execução é higiene. O gate de teste é a suíte que o autor de testes independente confirma ou amplia, rodada de novo por ele.

## Isolamento

Revisor, autor de testes e QA recebem só:

- issue e critérios de aceite;
- documentos de `.catalog/` necessários;
- diff ou SHA do pull request;
- comandos para subir o artefato do build.

Não recebem a conversa do implementador, justificativa de atalho, nem o raciocínio de outro juiz como fato. Cada um começa em sessão nova, sem memória da sessão anterior.

O autor de testes escreve casos a partir do critério de aceite. Se o código e o critério divergirem, o critério vence e o gate falha.

QA usa dado de fixture ou o catálogo publicado. Não usa save, export real nem progresso pessoal.

## Fluxo de um ciclo

```text
usuária escolhe as features
        ↓
usuária revisa requisitos e critérios
        ↓
há conflito ou pergunta aberta? → perguntar e parar
        ↓
usuária dá ok
        ↓
primeira entrega do ciclo: suíte e2e, antes das features de produto
        ↓
tasks + issues no GitHub, cada issue no Project Coral Compass e com milestone
        ↓
para cada task, em ordem de dependência:
  implementação em Composer
  sensores locais de higiene
  review, testes unitários, testes funcionais, e2e e QA em Grok
  documentação, se o contrato mudou
  PR com Closes, branch, labels e template
  CI + gate de rastreio
  merge pelo agente
  esperar Pages e release automática
  smoke de publicação
        ↓
próxima task, só depois do merge da anterior quando a base for main
```

Pedidos seguintes reutilizam este workflow. Entram em “usuária escolhe as features” e só começam depois do ok.

## Gates

Um gate só passa com evidência registrada no pull request ou na issue.

| Gate | Quem julga | Passa quando | Bloqueia |
|---|---|---|---|
| Recorte e ok | Usuária | Features escolhidas, requisitos e critérios revisados, conflito perguntado, ok dado | Qualquer código |
| Tasks | Planejamento | Cada task tem issue no Project `Coral Compass`, milestone, dependência e gate | Branch |
| Implementação | Orquestrador, por evidência | Diff cobre a task e respeita as camadas | Review |
| Review | Grok, sessão nova | Nenhum Blocker ou Major aberto | Teste de gate e QA |
| Unidade | Grok, sessão nova | Cada critério de regra tem caso feliz, falha e limite, e `npm test` passa | QA |
| Funcional | Grok, sessão nova | O fluxo da task passa no Runtime, ou na tela quando a regra só aparece na UI | Merge |
| QA | Grok, sessão nova | Comportamento observado no build do PR bate com o critério | Merge |
| E2E | Grok, sessão nova | Jornada no navegador passa no artefato do PR, depois que a suíte existir | Merge |
| Docs | Documentação | `.catalog/` reflete contrato novo; a issue continua sendo o tracking | Merge |
| CI | GitHub Actions | `Sensores do pull request` e `Validar rastreio do pull request` verdes | Merge |
| Projeto | Orquestrador | A issue fechada está no Project `Coral Compass`. O `GITHUB_TOKEN` do gate não lê esse Project privado, e não se inventa token para essa checagem | Merge |
| Merge | Agente | Gates de review, testes, QA, e2e quando couber, docs, projeto e CI passaram no mesmo SHA | Release |
| Publicação | CI depois do merge | Pages, smoke de arquivos e GitHub Release | Próxima task em `main` |

Falha de review, teste, QA ou e2e volta ao implementador com o achado, sem o histórico da sessão que falhou. Nova rodada abre sessão nova.

O mesmo Blocker admite três rodadas de correção. Na terceira falha, o ciclo para e pergunta à usuária.

Correção de CI feita pelo implementador reabre review, testes, QA e e2e no SHA novo, no recorte da seção [Gates pontuais e mudança só de documentação](#gates-pontuais-e-mudança-só-de-documentação). Veredito antigo não vale para diff novo.

## Gates pontuais e mudança só de documentação

Quando os commits do pull request alteram apenas documentação, os agentes não fazem novos testes, QA e E2E. O parecer registra que o diff é só documentação. Review do texto, o gate Docs quando couber, os sensores do CI e o rastreio continuam.

Depois dos primeiros testes, QA e E2E da entrega, uma modificação pontual refaz esses gates só no que foi alterado ou no que a alteração pode impactar. Os agentes não precisam refazer a suíte inteira, o QA completo nem a jornada e2e completa. O parecer registra o recorte refeito e o que ficou coberto pelo veredito anterior no SHA da primeira rodada.

A primeira rodada de testes, QA e E2E da entrega continua completa, salvo a dispensa de mudança só de documentação. Se a correção pontual alterar contrato, tela compartilhada ou regra que outras jornadas usam, o recorte inclui o que essa alteração pode impactar.

Os sensores do CI continuam rodando por inteiro em cada pull request, na ordem de [cicd.md](cicd.md). Essa dispensa e esse recorte valem para os gates feitos pelos agentes.

## Testes, QA, e2e e preview

Teste unitário continua no Vitest em `node`: Service, Repository, Runtime e helpers.

Teste funcional é o fluxo observável da jogadora. Pode viver em Vitest quando o Runtime já expõe o comportamento. Sobe para o navegador quando o critério depende de texto na tela, foco, aba, viewport ou `localStorage` real.

QA de agente abre o build do pull request, de preferência o `dist` do CI servido com a base `/coral-compass/`. Não usa o site de produção como ambiente do PR.

A pipe **Publicar preview** continua manual e fora do gate automático. O QA não espera essa pipe. Se a usuária quiser o preview publicado, isso fica como passo extra.

A suíte e2e ainda não existe neste repositório. A primeira entrega do ciclo introduz essa suíte, antes das features de produto. Até essa entrega, o QA de tela permanece com agente sobre o build do PR. Mudança só de documentação, sem efeito de tela, dispensa novos testes, QA e E2E pelos agentes. Depois da primeira rodada, uma modificação pontual refaz testes, QA e E2E só no que foi alterado ou no que a alteração pode impactar. Ver [Gates pontuais e mudança só de documentação](#gates-pontuais-e-mudança-só-de-documentação).

E2e não substitui teste unitário de Service, não lê save do jogo, não usa o smoke de `health.json` como jornada e não roda contra produção como gate de PR.

## Validação que exige abrir a wiki

Review, testes e QA conferem o critério contra o catálogo publicado, o diff e o build do pull request.

Quando o critério pede conferir um fato na ficha de `coralisland.wiki` e o ambiente é a máquina virtual, a abertura ao vivo dessa página é pulada se o Cloudflare impedir a leitura. O parecer registra o bloqueio, o status HTTP quando houver e que o campo da ficha não ficou legível. Esse pulo não reprova o gate sozinho. Os demais critérios do mesmo gate continuam valendo.

A ingestão local com Chrome e sessão real continua sendo o caminho quando alguém estiver na própria máquina, passar pela verificação do Cloudflare e ler a wiki nessa sessão. Fetch, navegador sem essa sessão e a própria VM não substituem essa leitura.

A regra de fonte do catálogo publicado não muda. O dado publicado continua sendo o da wiki oficial, com a URL registrada. Quando o Cloudflare bloquear a VM, a captura desse dado acontece fora da VM. A Fandom só confere divergência e não troca a fonte publicada.

## GitHub Flow, issue, labels e release

Cada issue nova nasce no Project `Coral Compass` e com um épico (milestone) vigente em [project-tracking.md](project-tracking.md). A lista de épicos não é fechada; recorte novo de produto ou épico perpétuo exige milestone no GitHub e atualização do tracking antes da issue.

Cada pull request:

- Fecha a issue da entrega com `Closes #N`, `Fixes #N` ou `Resolves #N`
- Usa branch `{tipo}/{numero}-{slug}`
- Leva exatamente uma label de tipo igual ao prefixo
- Quando a base é `main`, leva exatamente uma label `release:*` coerente com o prefixo
- Não entra no Project e não recebe milestone

O gate de rastreio recusa issue fechada sem milestone. Antes do merge, o orquestrador confere se essa issue está no Project `Coral Compass`.

Documentação só, em `docs/*`, leva `release:patch`.

O ruleset **Proteger main** continua exigindo só os checks `Sensores do pull request` e `Validar rastreio do pull request`. O merge pelo agente não acrescenta review humano obrigatório nem review de CODEOWNERS a essa proteção.

Depois dos gates, o agente mescla. O merge em `main` publica o GitHub Pages de produção e dispara a release automática. O agente não cria tag nem release à mão.

Se o merge for bloqueado pelas settings do repositório, o ciclo para e registra o bloqueio.

## Repositório público

Antes de cada push, o diff é revisado contra secret, save, export e progresso pessoal. Save e arquivo de exportação não entram no repositório, na issue, no pull request nem neste documento.
