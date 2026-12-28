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

Neste ciclo, a suíte Playwright já existente cobre jornadas do aplicativo e roda como gate E2E no build do pull request. A ordem das features de produto e a leitura de save continuam conforme os requisitos aprovados para cada ciclo; o número de cada release continua automático no merge em `main`.

## Papéis e modelos

Cada papel abaixo é uma sessão própria. Review, testes unitários, testes funcionais, e2e e QA são feitos por agentes diferentes do implementador. As sessões não compartilham memória. Para cada papel, inclusive implementação, escolher dinamicamente o modelo disponível de menor custo que passe nos casos de referência daquele papel e tenha capacidade mínima para a tarefa. Registrar nome/versão do modelo, consumo ou custo informado pela plataforma e motivo. Não presumir que uma sessão pode ser retirada enquanto seu critério ainda depender dela.

| Papel | Modelo | Faz | Não faz |
|---|---|---|---|
| Orquestrador | o ambiente do ciclo | Encadeia etapas, cria issues no Project `Coral Compass` e com milestone, dispara papéis, confere gates e mescla o PR depois dos gates | Escrever o código da feature, julgar a própria revisão, mudar critério de aceite |
| Especificação | sessão própria, antes do ciclo | Confere se requisito e critério estão claros e registra pergunta aberta | Começar implementação com pergunta aberta |
| Planejamento | sessão própria | Quebra em user story e tasks, com dependência e gate | Inventar comportamento que o critério não pede |
| Implementador | Modelo disponível de menor custo que passe nos casos de referência de implementação | Código da task, na branch da issue | Revisar, testar como juiz, fazer QA, mesclar |
| Autor de testes | Modelo disponível de menor custo que passe nos casos de referência de testes | Testes unitários e funcionais a partir do critério e do diff | Receber o relato do implementador como prova |
| Revisor | Modelo disponível de menor custo que passe nos casos de referência de review | Review do diff contra o critério e as convenções | Reescrever o critério para o código passar |
| QA | Modelo disponível de menor custo que passe nos casos de referência de QA | Exercita o build do pull request e as jornadas E2E aplicáveis | Aceitar o “como testar” do PR sem reproduzir; depender do preview publicado |
| Documentação | sessão própria, quando o contrato mudar | Atualiza `.catalog/` só quando a entrega muda contrato, interface ou convenção | Duplicar issue em markdown de status |
| CI | GitHub Actions | Espera `Sensores do pull request` e `Validar rastreio do pull request` | Tratar CI verde como substituto de QA de tela |

O implementador pode rodar lint, typecheck e os testes já existentes para não abrir pull request quebrado. Essa execução é higiene. O gate de teste é a suíte que o autor de testes independente confirma ou amplia, rodada de novo por ele.

### Matriz aprovada de custo e evidência

O custo é medido por papel e por execução: tokens de entrada e saída, quando disponíveis, e custo monetário informado pelo serviço; CI registra minutos de runner e custo faturado quando disponível. Não converter tokens em dinheiro com uma tarifa presumida. Separar custo inicial (desenho, configuração e validação), manutenção (por período ou mudança) e custo recorrente (por execução). Contabilizar criação, testes e revisão, CI, falhas/repetições e trabalho residual; não lançar economia por uma sessão necessária que foi apenas deslocada.

| Gate/papel | Critério de aprovação | Método e evidência | Custo inicial / manutenção / recorrente | Execuções previstas e capacidade mínima | Risco e escalonamento |
|---|---|---|---|---|---|
| Recorte e especificação | Requisitos e aceite revisados; conflitos resolvidos; ok da usuária antes de código | Sessão própria; decisão e perguntas registradas na issue | Inicial: horas/tokens da preparação; manutenção: atualização por mudança de requisito; recorrente: consumo da sessão | Uma vez por ciclo; uma sessão capaz de cobrir todo o recorte | Ambiguidade ou conflito bloqueia início e volta à usuária |
| Tasks e rastreio | Issues no Project, milestone, dependências, aceite e branch/PR coerentes | Orquestrador confere issue e Project; PR e gate registram fechamento/labels | Inicial: zero script novo; manutenção: convenções; recorrente: chamadas do orquestrador e CI | Por task/PR; conferir cada issue fechada | Projeto inacessível ao token é conferido pelo orquestrador; ausência de evidência bloqueia |
| Implementação | Diff atende a task e respeita camadas | Modelo selecionado pelos casos de referência; diff e SHA | Inicial: casos de referência; manutenção: atualizar fluxo; recorrente: tokens/sessão por task e custo de correção | Uma sessão por task, com correções quando necessárias | Falha de contrato, risco ou dúvida sobe antes de assumir comportamento |
| Review independente | Nenhum Blocker ou Major aberto | Sessão nova de revisor, casos de referência do papel, parecer ligado ao SHA | Inicial: casos de referência; manutenção: conservar/atualizar amostra; recorrente: tokens/custo da revisão | Uma sessão por SHA candidato, mais repetições após correção; precisa detectar os defeitos de referência | Ambiguidade, risco alto, divergência ou falha de referência escala para modelo de maior capacidade e/ou revisão adicional independente |
| Teste unitário e funcional | Critérios de regra têm caso feliz, falha e limite; suíte passa | Autor independente escreve/ajusta casos, executa `npm test`, registra comandos e resultado | Inicial: casos e integração; manutenção: atualizar testes por contrato; recorrente: tokens de análise e tempo/custo de execução | Uma rodada por SHA; reexecutar após correção; capacidade de entender regra e validar saída | Falha ou cobertura insuficiente retorna ao implementador; ambiguidade escala |
| E2E | Jornadas aplicáveis passam no artefato do PR | Playwright e parecer independente no build | Inicial: configuração e casos de referência; manutenção: fixtures e jornadas; recorrente: tokens e minutos de runner, incluindo instalação quando necessária | Uma rodada por SHA quando o diff impactar jornadas; capacidade de exercitar fluxos do navegador no build publicado | Falha, instabilidade sem diagnóstico ou jornada sem cobertura exige correção/diagnóstico |
| QA | Comportamento observado no build bate com aceite | Sessão independente reproduz no artefato do PR; passos e resultado registrados | Inicial: roteiro do aceite; manutenção: atualizar roteiro; recorrente: sessão e tempo de execução | Uma rodada por SHA; após primeira rodada, escopo pontual só conforme regra vigente | Divergência, risco ou evidência insuficiente escala para execução/capacidade adicional |
| Documentação | `.catalog/` reflete mudança de contrato, interface ou convenção | Revisão do diff documental contra o comportamento e a issue | Inicial: política vigente; manutenção: sincronizar páginas; recorrente: tokens/tempo do autor e revisor quando necessário | Quando o contrato/documentação muda | Contradição entre páginas bloqueia merge e exige reconciliação |
| CI e rastreio | Sensores e rastreio verdes no SHA; release/publicação conforme pipeline | GitHub Actions atual, em ordem integral; resumo de checks, logs e artefatos | Inicial: pipeline existente; manutenção: revisão a cada mudança do workflow; recorrente: minutos de runner e faturamento disponível | Integral em todo PR, push à main e agenda configurada; preservar capacidade de concluir todos os sensores | Falha, telemetria ausente ou classificador desconhecido mantém execução integral e bloqueia conforme resultado |
| Merge e publicação | Gates aplicáveis aprovados no mesmo SHA; deploy, smoke e release conferidos | Agente mescla; Actions publica e registra resultados | Inicial: configuração já existente; manutenção: workflow; recorrente: execução de deploy/smoke/release | Por merge em `main` | Deploy ou smoke falho interrompe próxima task dependente até recuperação |

### Matriz por tipo de diff

As dispensas abaixo descrevem o comportamento candidato após T-41/T-42 serem implementadas, validadas e ativadas. Até lá, toda linha usa os sensores integrais do PR e o fluxo atual de publicação. A distinção entre testes unitários dos agentes e sensores automatizados do CI permanece explícita. `npm audit --audit-level=high` é obrigatório sempre que o fluxo instalar dependências ou executar código do projeto; a classificação não pode dispensá-lo nesses casos.

| Categoria | PR: manter | PR: dispensar após T-41 | Pós-merge: regra candidata após T-42 | Fallback |
|---|---|---|---|---|
| Documentação interna (`.catalog/`, `README.md` raiz, `AGENTS.md`; sem catálogo público) | Rastreio, revisão documental e Docs se contrato/convenção mudar | Lint, typecheck, testes, build, check:dist, instalação, npm audit e upload de artefato, quando a classificação integral confirmar ausência de impacto | Comparar o push completo à última produção verificada; sem impacto publicado novo, manter release e dispensar deploy/smoke | Diff incompleto/desconhecido executa sensores integrais e publicação completa |
| `catalog/README.md` ou outra documentação publicada | Rastreio, revisão documental, instalação, npm audit, validação/build do artefato, check:dist e upload do artefato | Lint, typecheck, testes unitários e Playwright se não houver impacto de regra/tela; manter validação de catálogo quando aplicável | Considerar publicável: deploy e smoke necessários se houver mudança desde a última produção verificada | Se não for possível provar que apenas conteúdo publicado mudou, sensores integrais |
| Testes unitários isolados | Rastreio, lint, typecheck e testes unitários afetados (`npm test` enquanto não houver seletor validado); npm audit pois executa código | Build, check:dist, Chromium e E2E quando não houver mudança de produto nem de jornada | Sem mudança publicada no diff, manter release e dispensar deploy/smoke se a referência de produção for confiável | Alteração simultânea de código ou configuração amplia a classificação |
| Cenários Playwright (`e2e/`, configuração ou fixtures), sem outros arquivos | Rastreio, instalação, npm audit, build/check:dist, upload do artefato e E2E | Testes unitários, lint e typecheck, por não incidirem no diff E2E isolado | Sem mudança publicada, manter release e dispensar deploy/smoke com base verificada | Se houver código/configuração compartilhada fora de E2E ou classificação incerta, executar sensores integrais |
| Ingestão isolada (`scripts/ingest-*`, extratores e seus testes), sem catálogo versionado alterado | Rastreio, instalação, npm audit, lint/typecheck quando scripts os usam e testes focados de ingestão/validação de seed | Build de UI, check:dist, upload do artefato e E2E se catálogo, runtime e interface não mudaram | Sem artefato publicado alterado, manter release e dispensar deploy/smoke com referência verificada | Se catálogo versionado mudar, combinar com categoria de dados/catálogo; se impacto não for claro, integral |
| Imagens estáticas | Rastreio, verificação de arquivos, build/check:dist e upload do artefato; QA visual independente e E2E das jornadas afetadas | Testes unitários sem relação com o asset e jornadas não afetadas | Considerar mudança publicável e fazer deploy/smoke se posterior à produção verificada | Imagem compartilhada, referência desconhecida ou asset inválido exige checagem integral; imagem que afete jornada exige E2E dessa jornada |
| Código, dados publicados, dependências, infraestrutura/workflows ou configuração compartilhada | Todos os sensores, testes/QA/E2E aplicáveis e rastreio | Nenhuma dispensa por categoria | Deploy e smoke; manter release por merge | Falha de CI ou produção não verificada bloqueia dispensa e mantém fluxo completo |
| Diff misto ou desconhecido | União dos passos de todas as categorias afetadas | Só dispensar passo se todas as mudanças forem classificadas e a equivalência estiver demonstrada | Classificar push inteiro e comparar mudanças publicáveis desde a última produção verificada | Cobertura integral; sem base verificada, deploy e smoke completos |

O classificador futuro deve considerar o diff completo contra a base comum e o head, não apenas o último commit. Para rename, combinar impacto do caminho anterior e do novo; para exclusão, considerar o que o arquivo removido afetava. Diff vazio sem explicação, incompleto, caminho desconhecido, erro de classificação ou alteração do próprio classificador usa cobertura integral.

Em T-42, a decisão de publicar compara o impacto do push todo para sensores com o impacto acumulado desde a última execução de produção que concluiu deploy e smoke. Tag de release, preview e execução com falha não contam como produção verificada. Sem SHA de referência confiável, publicar e rodar smoke integralmente. Todo merge continua gerando release, inclusive docs; o preview manual segue completo e a coleta semanal (GC) mantém sensores integrais.

### Medição, seleção e mudança de custo

Enquanto não houver histórico confiável, manter todos os controles vigentes. Registrar uma amostra de execuções normais de PR documental, PR de lógica e caso sem telemetria, anotando SHA/base, papéis acionados, tokens/custo reportados, CI, falhas, repetições, manutenção e trabalho residual. No caso sem telemetria, marcar a medição como desconhecida e não alegar economia; manter o fluxo integral. Comparar a mesma cobertura e critérios de qualidade.

Para cada proposta, calcular economia líquida conservadora: `execuções previstas × economia por execução − custo inicial − manutenção`. O ponto de equilíbrio não basta para adoção: exigir resultado positivo. No exemplo aprovado, com custo inicial mais manutenção de 12 e economia unitária de 2, seis execuções resultam em `6 * 2 - 12 === 0`; sete resultam em `7 * 2 - 12 > 0`. Scripts novos só entram após demonstrar ganho conservador positivo e equivalência de comportamento/cobertura. Até lá, preferir comandos já existentes.

Comparar modelos com casos de referência do papel e registrar consumo/custo efetivamente exposto. Se o modelo de menor custo falhar, escalar por ambiguidade, risco ou falha; repetir julgamento em sessão independente. CI verde não substitui review, teste independente ou QA subjetivo. Reavaliar manutenção e custo real após amostra suficiente, sem reduzir capacidade mínima nem cobertura.

As regras de dispensa de sensores do CI em PR e de publicação pós-merge são futuras: dependem, respectivamente, de T-41 e T-42. Até sua implementação e ativação, CI permanece integral em todo PR e o comportamento atual de publicação permanece vigente.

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
gate E2E aplicável executado no build do pull request
        ↓
tasks + issues no GitHub, cada issue no Project Coral Compass e com milestone
        ↓
para cada task, em ordem de dependência:
  implementação com o modelo selecionado para o papel
  sensores locais de higiene
  review, testes unitários, testes funcionais, e2e e QA em sessões independentes com modelos selecionados por papel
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
| Review | Modelo selecionado para review, sessão nova | Nenhum Blocker ou Major aberto | Teste de gate e QA |
| Unidade | Modelo selecionado para testes, sessão nova | Cada critério de regra tem caso feliz, falha e limite, e `npm test` passa | QA |
| Funcional | Modelo selecionado para testes, sessão nova | O fluxo da task passa no Runtime, ou na tela quando a regra só aparece na UI | Merge |
| QA | Modelo selecionado para QA, sessão nova | Comportamento observado no build do PR bate com o critério | Merge |
| E2E | Modelo selecionado para QA, sessão nova | Jornada aplicável no navegador passa no artefato do PR | Merge |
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

Este repositório já tem suíte E2E em Playwright. O gate E2E executa a jornada aplicável no artefato do PR; a instalação do navegador e a execução entram na medição de custo do CI. Até T-41, os sensores continuam integrais em cada pull request. Mudança só de documentação, sem efeito de tela, dispensa novos testes, QA e E2E pelos agentes. Depois da primeira rodada, uma modificação pontual refaz testes, QA e E2E só no que foi alterado ou no que a alteração pode impactar. Ver [Gates pontuais e mudança só de documentação](#gates-pontuais-e-mudança-só-de-documentação).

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
