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

Depois desse ok, review, testes, QA, merge e release seguem sem nova rodada de aprovação de código. O handoff operacional entre planejamento e implementação não exige novo ok quando o aceite já está aprovado; se o plano ou a execução mudar requisito, critério ou escopo, o ciclo para e pergunta à usuária. Se o mesmo Blocker persistir depois de três rodadas de correção, o ciclo para e pergunta à usuária.

## Requisitos do ciclo atual

Os requisitos do ciclo atual estão aprovados no arquivo `ciclo-atual-requisitos.md` do Project. Este repositório não copia esse texto, não copia progresso pessoal e não copia save.

Neste ciclo, a suíte Playwright já existente cobre jornadas do aplicativo e roda como gate E2E no build do pull request. A ordem das features de produto e a leitura de save continuam conforme os requisitos aprovados para cada ciclo; o número de cada release continua automático no merge em `main`.

## Papéis e modelos

Cada papel abaixo é uma sessão própria. Review, testes unitários, testes funcionais, e2e e QA são feitos por agentes diferentes do implementador. As sessões não compartilham memória. Para cada papel, inclusive implementação, escolher dinamicamente um modelo disponível que passe nos casos de referência daquele papel e tenha capacidade mínima para a tarefa. Entre os que atendem, vale a ordem do arquivo local; sem ela, o de menor custo dentro da faixa. As regras estão em [Seleção e alternância de modelos](#seleção-e-alternância-de-modelos), e as referências a menor custo neste documento seguem essa precedência. Registrar nome/versão do modelo, consumo ou custo informado pela plataforma e motivo. Não presumir que uma sessão pode ser retirada enquanto seu critério ainda depender dela.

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
| CI | GitHub Actions | Espera `Sensores do pull request` e `Validar rastreio do pull request` | Tratar CI verde como substituto de QA de tela ou prova de sensor pulado, de pós-merge ou de preview |

O implementador pode antecipar higiene focada (lint, typecheck e testes já existentes afetados pela mudança) para não abrir pull request quebrado. Essa execução é higiene e não substitui gate. O autor de testes independente confirma ou amplia a suíte e registra a evidência na identidade do CI definida em [Gates](#gates); pode usar o CI do pull request como execução determinística única quando a prova corresponder a essa identidade e condição, nos termos de [Gates pontuais e mudança só de documentação](#gates-pontuais-e-mudança-só-de-documentação), e não repete a execução já comprovada, salvo falha, instabilidade, mudança de identidade/condição ou evidência insuficiente.

### Investigação e leitura

Depois deste documento, o agente pode consultar outros arquivos do projeto, mas prioriza agrupar buscas e leituras exploratórias em subagentes investigativos, somente leitura. Eles usam a faixa `busca` de [Seleção e alternância de modelos](#seleção-e-alternância-de-modelos) e a ordem de modelos vigente, sem abrir novos subagentes para o mesmo levantamento. Cada subagente devolve um resumo curto com os caminhos, as linhas relevantes e as lacunas encontradas.

Uma leitura pontual pode ser feita diretamente quando abrir outra sessão custar mais do que a própria leitura. O implementador e quem julga um gate conferem na fonte os trechos que sustentam sua decisão; o resumo do subagente é ponto de partida, não evidência de gate.

### Seleção e alternância de modelos

O modelo muda conforme o tipo de tarefa. Este documento define as faixas e as regras. Os modelos de cada faixa ficam só no arquivo local de configuração, porque dependem das contas e das cotas de quem executa o ciclo.

| Faixa | Tarefas e papéis | Capacidade esperada | Sem opção disponível |
|---|---|---|---|
| `busca` | Busca, leitura e conferência simples, em apoio a qualquer papel | Modelo leve; gratuito quando atender | Usar a faixa `implementacao-revisao`; sem opção nela, esperar e avisar a usuária |
| `testes-qa` | Autor de testes e QA, incluindo E2E | Modelo intermediário, que opere ferramentas e navegador | Usar a faixa `implementacao-revisao`; sem opção nela, esperar e avisar a usuária |
| `planejamento` | Especificação e planejamento, incluindo pesquisa para definir escopo e critérios | Modelo forte em planejamento e julgamento | Esperar e avisar a usuária |
| `implementacao-revisao` | Implementação e revisão de escopo normal | Modelo intermediário em código e julgamento | Esperar e avisar a usuária |
| `implementacao-revisao-simples` | Implementação e revisão de mudanças simples, inclusive documentais de baixo risco | Modelo leve; gratuito para conteúdo público quando atender aos critérios do papel | Usar `implementacao-revisao`; sem opção nela, esperar e avisar a usuária |
| `dificil` | Ambiguidade, risco alto ou resultado insuficiente nas outras faixas | Modelo de maior capacidade | Esperar e avisar a usuária |

A tabela vale com ou sem arquivo local, e o arquivo não muda a última coluna. “Sem opção disponível” inclui cota esgotada, modelo fora do ar e modelo sem capacidade para o papel.

Escolher a faixa pelo papel e pelo risco. Uma mudança documental complexa não entra automaticamente na faixa simples. A escolha do modelo para planejar não determina o modelo que implementa ou revisa. A implementação e a revisão continuam em sessões independentes.

Todo candidato precisa ter a capacidade mínima e passar nos casos de referência do **papel original** da tarefa. Isso vale para o primeiro da lista, para cada troca, para a mudança de faixa e para a escolha sem arquivo local. Um modelo usado em QA, por exemplo, atende aos casos de QA mesmo quando vem da faixa `implementacao-revisao`. Candidato que não atende é pulado, com o motivo registrado.

O orquestrador usa o modelo da conversa em que o ciclo roda e não segue essa tabela.

#### Piloto Plan + writing-plans e execução econômica

No piloto, usar o modo Plan e a skill `writing-plans` quando um plano evitar redescoberta. O plano é curto para comportamento claro, sem plano detalhado para mudança mecânica ou documental e pleno para risco alto. Planejar continua na faixa `planejamento` vigente; o modo Plan não troca o modelo escolhido. A implementação delimitada pode testar a faixa econômica cabível sem rebaixar automaticamente os juízes: revisão, testes, E2E e QA continuam na faixa do papel e no risco da tarefa. O QA só usa roteiro fechado quando ele contiver apenas as referências do próprio papel e o modelo tiver competência de navegador e de operar o artefato, aprovada nos casos de referência de QA. Os perfis locais de modelos e a ordem de fallback permanecem os vigentes; o piloto não altera `.agents/modelos.yaml`.

#### Arquivo local

A configuração fica em `.agents/modelos.yaml`, na raiz do checkout principal do repositório. A pasta `.agents/` não é versionada. O arquivo não existe em outras worktrees; nelas, o orquestrador lê o do checkout principal, que é o primeiro caminho de `git worktree list`.

```yaml
versao: 1
tarefas:
  busca:
    modelos:
      - conta-a/modelo-leve
      - conta-b/modelo-leve
  testes-qa:
    modelos:
      - conta-a/modelo-intermediario
      - conta-b/modelo-intermediario
  planejamento:
    modelos:
      - conta-a/modelo-forte
      - conta-b/modelo-forte
  implementacao-revisao:
    modelos:
      - conta-a/modelo-intermediario
      - conta-b/modelo-intermediario
  implementacao-revisao-simples:
    modelos:
      - conta-a/modelo-leve
      - conta-b/modelo-leve
  dificil:
    modelos:
      - conta-b/modelo-de-maior-capacidade
      - conta-a/modelo-forte
```

- A ordem da lista é a prioridade definida pela usuária e prevalece sobre o menor custo. Ela parte do modelo gratuito ou mais barato que atenda à faixa e pode ser diferente em `dificil`.
- As alternativas devem incluir contas diferentes, para que o fim de uma cota não pare o ciclo.
- O arquivo não guarda chave, token nem outra credencial.
- Para as tarefas deste repositório, ele prevalece sobre a configuração geral da ferramenta de agentes.
- Se o arquivo não existir ou não tiver a faixa, o orquestrador escolhe, dentro da faixa aplicável, o modelo disponível de menor custo que atenda ao papel, registra a escolha e propõe à usuária criar ou completar o arquivo. A falta dele não bloqueia o ciclo.

#### Alternância

1. O orquestrador começa pelo primeiro modelo da faixa que atenda ao papel.
2. Se a cota acabar ou o modelo ficar indisponível, ele confere o que a sessão interrompida já alterou e abre outra com o modelo seguinte. A sessão nova recebe só o contexto permitido em [Isolamento](#isolamento).
3. A conta sem cota não é tentada de novo no mesmo ciclo, salvo se a cota voltar.
4. Resultado errado ou incompleto não se resolve com outro modelo da mesma faixa. A tarefa sobe para `dificil`. Se o resultado insuficiente já veio de `dificil`, o ciclo para nessa tarefa e pergunta à usuária.
5. Sem opção disponível, vale a última coluna da tabela. Ao esperar, o ciclo para nessa tarefa e avisa a usuária. Não se troca por um modelo sem capacidade comprovada.
6. Trocar de sessão por cota ou indisponibilidade não conta como rodada de correção. Mudar de modelo ou de faixa também não zera a contagem: o mesmo Blocker continua limitado a três rodadas.

Trocar de modelo não dispensa gate, evidência nem sessão independente. Quem revisa ou testa continua em sessão diferente de quem implementou, mesmo que o modelo seja o mesmo. Levantamento feito na faixa `busca` é ponto de partida e precisa ser conferido no código antes de virar decisão.

Modelo gratuito pode usar os dados enviados. Ele só recebe conteúdo público deste repositório, nunca segredo, save nem dado pessoal.

### Matriz aprovada de custo e evidência

O custo é medido por papel e por execução: tokens de entrada e saída, quando disponíveis, e custo monetário informado pelo serviço; CI registra minutos de runner e custo faturado quando disponível. Não converter tokens em dinheiro com uma tarifa presumida. Separar custo inicial (desenho, configuração e validação), manutenção (por período ou mudança) e custo recorrente (por execução). Contabilizar criação, testes e revisão, CI, falhas/repetições e trabalho residual; não lançar economia por uma sessão necessária que foi apenas deslocada.

| Gate/papel | Critério de aprovação | Método e evidência | Custo inicial / manutenção / recorrente | Execuções previstas e capacidade mínima | Risco e escalonamento |
|---|---|---|---|---|---|
| Recorte e especificação | Requisitos e aceite revisados; conflitos resolvidos; ok da usuária antes de código | Sessão própria; decisão e perguntas registradas na issue | Inicial: horas/tokens da preparação; manutenção: atualização por mudança de requisito; recorrente: consumo da sessão | Uma vez por ciclo; uma sessão capaz de cobrir todo o recorte | Ambiguidade ou conflito bloqueia início e volta à usuária |
| Tasks e rastreio | Issues no Project, milestone, dependências, aceite e branch/PR coerentes | Orquestrador confere issue e Project; PR e gate registram fechamento/labels | Inicial: zero script novo; manutenção: convenções; recorrente: chamadas do orquestrador e CI | Por task/PR; conferir cada issue fechada | Projeto inacessível ao token é conferido pelo orquestrador; ausência de evidência bloqueia |
| Implementação | Diff atende a task e respeita camadas | Modelo selecionado pelos casos de referência; diff e SHA; handoff com issue/aceite, base, arquivos/interfaces/invariantes, passos verificáveis e limites | Inicial: casos de referência; manutenção: atualizar fluxo; recorrente: tokens/sessão por task e custo de correção | Uma sessão por task, com correções quando necessárias | Falha de contrato, risco ou dúvida sobe antes de assumir comportamento |
| Review independente | Nenhum Blocker ou Major aberto | Sessão nova de revisor, casos de referência do papel, parecer ligado ao head e à identidade do CI | Inicial: casos de referência; manutenção: conservar/atualizar amostra; recorrente: tokens/custo da revisão | Uma sessão por SHA candidato, mais repetições após correção; precisa detectar os defeitos de referência | Ambiguidade, risco alto, divergência ou falha de referência escala para modelo de maior capacidade e/ou revisão adicional independente |
| Teste unitário e funcional | Critérios de regra têm caso feliz, falha e limite; suíte passa | Autor independente escreve/ajusta casos, usa a prova do CI do PR na identidade do CI ou executa `npm test` e registra comandos, run/tentativa e resultado | Inicial: casos e integração; manutenção: atualizar testes por contrato; recorrente: tokens de análise e tempo/custo de execução | Uma rodada por SHA; reexecutar após correção; capacidade de entender regra e validar saída | Falha ou cobertura insuficiente retorna ao implementador; ambiguidade escala |
| E2E | Jornadas aplicáveis passam no artefato do PR | Playwright e parecer independente no build; o CI do PR pode ser a execução única quando a prova tiver a identidade do CI e os cenários aplicáveis | Inicial: configuração e casos de referência; manutenção: fixtures e jornadas; recorrente: tokens e minutos de runner, incluindo instalação quando necessária | Uma rodada por SHA quando o diff impactar jornadas; capacidade de exercitar fluxos do navegador no build publicado | Falha, instabilidade sem diagnóstico ou jornada sem cobertura exige correção/diagnóstico |
| QA | Comportamento observado no build bate com aceite | Sessão independente reproduz no artefato do PR; passos e resultado registrados; roteiro fechado só com referências do papel quando aplicável | Inicial: roteiro do aceite; manutenção: atualizar roteiro; recorrente: sessão e tempo de execução | Uma rodada por SHA; após primeira rodada, escopo pontual só conforme regra vigente | Divergência, risco ou evidência insuficiente escala para execução/capacidade adicional |
| Documentação | `.catalog/` reflete mudança de contrato, interface ou convenção | Revisão do diff documental contra o comportamento e a issue | Inicial: política vigente; manutenção: sincronizar páginas; recorrente: tokens/tempo do autor e revisor quando necessário | Quando o contrato/documentação muda | Contradição entre páginas bloqueia merge e exige reconciliação |
| CI e rastreio | Sensores classificados e rastreio verdes na identidade do CI; release e publicação conforme pipeline | GitHub Actions; resumo de classes, passos, logs e artefatos; identidade do CI e retries pertinentes | Inicial: pipeline existente; manutenção: revisão a cada mudança do workflow; recorrente: minutos de runner e faturamento disponível | PR conforme impacto; push à `main` conforme T-42; preview manual e GC integrais | Falha, telemetria ausente ou classificação desconhecida amplia para execução integral e bloqueia conforme resultado |
| Merge e publicação | Gates aplicáveis aprovados na mesma identidade do CI; decisão, deploy/smoke quando exigidos e release conferidos | Agente mescla; Actions publica e registra resultados | Inicial: configuração já existente; manutenção: workflow; recorrente: execução de sensores, deploy/smoke quando exigidos e release | Por merge em `main` | Falha de sensor, deploy ou smoke exigido interrompe próxima task dependente até recuperação |

### Matriz por tipo de diff

T-41 classifica sensores em pull requests; T-42 classifica sensores e publicação em pushes para `main`. A distinção entre testes unitários dos agentes e sensores automatizados do CI permanece explícita. Quando uma classe exige instalação ou execução de código, `npm audit --audit-level=high` permanece obrigatório.

| Categoria | PR: executar | PR: dispensar | Push para `main` (T-42) | Fallback |
|---|---|---|---|---|
| Documentação interna (`.catalog/*.md`, `README.md` raiz, `AGENTS.md`; sem catálogo público) | Rastreio e revisão documental/agente Docs quando contrato ou convenção mudar | Todos os sensores de código, incluindo instalação, audit e artefato | Sensores conforme diff completo e acumulado; deploy pode ser dispensado com evidência; release sempre | Diff inválido, incompleto, vazio ou desconhecido exige integral e deploy |
| `catalog/README.md` | Instalação, audit, build, `check:dist` e artefato | Lint, typecheck, unit, Chromium e E2E | Sensores conforme diff completo e acumulado; deploy conforme classificação; release sempre | Qualquer diff misto soma passos; erro ou incompletude exige integral e deploy |
| Teste unitário isolado (`src/**/*.test.ts` aceito pelo padrão do classificador) | Instalação, lint, typecheck, unit e audit | Build, `check:dist`, Chromium, E2E e artefato | Sensores conforme diff completo e acumulado; deploy conforme classificação; release sempre | Remoção de teste, mudança de outro tipo ou caminho fora do padrão exige integral e deploy |
| Cenário Playwright (`e2e/*.spec.ts` no padrão do classificador) | Instalação, audit, build, `check:dist`, Chromium, E2E e artefato; CI serve o `dist` já validado sem reconstruir | Lint, typecheck e unit | Sensores conforme diff completo e acumulado; rebuild de publicação e smoke conforme classificação; release sempre | Configuração/fixture fora do padrão, diff misto ou classificação incerta exige integral e deploy |
| Ingestão (`scripts/ingest-*`, `scripts/extract-*`) | Cobertura integral conservadora | Nenhum passo | Sensores integrais, deploy e smoke; release sempre | Mantém cobertura integral, inclusive quando combinada com outra classe |
| Imagens estáticas | Cobertura integral conservadora | Nenhum passo | Sensores integrais, deploy e smoke; release sempre | Mantém cobertura integral enquanto impacto nas jornadas for incerto |
| Código, dados publicados, dependências, infraestrutura/workflows ou configuração compartilhada | Todos os sensores, testes/QA/E2E aplicáveis e rastreio | Nenhuma dispensa por categoria | Sensores integrais, deploy e smoke; release sempre | Falha ou classe compartilhada mantém execução integral |
| Diff misto ou desconhecido | União dos passos das classes; fallback amplo para classe desconhecida | Só dispensa passo ausente em todas as classes identificadas | União dos sensores do diff completo e das pendências acumuladas; release sempre | Diff incompleto, inválido, vazio, erro de classificação, política alterada ou histórico/prova ausente: sensores integrais, deploy e smoke |

O classificador considera o diff completo contra a base comum e o head, não apenas o último commit. Para rename, combina impacto do caminho anterior e do novo; exclusão de teste aciona cobertura integral. Diff vazio, incompleto, malformado, caminho desconhecido, erro de classificação ou alteração do próprio classificador usa cobertura integral. A sessão de CI registra o impacto residual considerado pela revisão e a evidência dos passos já concluídos. Não repetir uma execução determinística já evidenciada para a mesma identidade do CI e condição; repetir apenas quando mudar a identidade ou a condição, houver falha/instabilidade ou a evidência faltar ou for insuficiente.

Em T-42, a decisão considera o diff completo do push para sensores e também toda pendência acumulada desde a última produção com deploy e smoke verificados. Tag de release, preview, deploy dispensado ou execução com falha não contam como produção verificada. Sem histórico ou prova confiável, executam-se sensores integrais, deploy e smoke. Antes de publicar, verifica-se a ponta de `main`; o build para E2E não substitui o rebuild de publicação. O orquestrador aceita dispensa de deploy somente com decisão e evidência documentadas. Todo merge gera release, inclusive docs; preview manual e coleta semanal (GC) continuam integrais.

### Medição, seleção e mudança de custo

Enquanto não houver histórico confiável, manter todos os controles vigentes. Registrar uma amostra de execuções normais de PR documental, PR de lógica e caso sem telemetria de custo, anotando identidade do CI, papéis acionados, tokens/custo reportados, CI, falhas, repetições, manutenção e trabalho residual. Quando o custo não estiver observável, concluir e registrar a amostra e comparar tokens separadamente quando houver esse dado, marcando o custo como desconhecido: isso impede alegar economia ou adotar com base nela, preservados os controles vigentes. Comparar a mesma cobertura e critérios de qualidade.

O piloto de reaproveitamento do CI e de planejamento/execução econômica mede separadamente: (a) a reutilização da prova do CI do PR, por sensor ou cenário reaproveitado e execução evitada; (b) o custo do planejamento; e (c) o custo da execução. A linha de base é por risco e inclui #200 (documentação), #201 (UI/lógica) e #198 (ingestão/verificação semântica), usados como referências históricas, não tarifas nem metas; o E2E histórico comprova cobertura, mas não custo nem latência comparáveis ao baseline. A comparação pareada mantém os mesmos critérios de aceite e cobertura e os mesmos juízes independentes, e uma única amostra verifica o processo, não economia geral. Por amostra, registrar custo e tokens quando observáveis (entrada e saída e custo informado pelo serviço; sem tarifa presumida), fila, primeira falha útil quando houver, latência até a aprovação para merge, retrabalho ou escalonamento e qualidade (Blocker/Major, aceite e retrabalho de review/QA). Custo desconhecido permite concluir a amostra e comparar tokens à parte, mas impede alegar economia ou adotar com base nela.

Critérios de adoção e interrupção do piloto: nenhuma perda de Blocker/Major, critério de aceite, independência de gate ou identidade de evidência (identidade do CI e registros de review, testes e QA no mesmo head); ganho líquido conservador positivo pela fórmula desta seção; e latência até a primeira falha útil, quando houver, e até a aprovação para merge sem ultrapassar a mediana vigente das entregas pareadas de risco e escopo comparáveis — sem par comparável, a amostra é inconclusiva. Interromper a adoção e manter o fluxo aprovado se qualquer critério falhar, se a latência ultrapassar a mediana ou não houver par, ou se o resultado for inconclusivo; custo desconhecido não impede concluir a amostra nem comparar tokens, mas bloqueia alegação de economia e adoção com base nela. O piloto não cria comandos, workflows, classificador nem muda o pipeline ou a cobertura obrigatória do CI.

Para cada proposta, calcular economia líquida conservadora: `execuções previstas × economia por execução − custo inicial − manutenção`. A `economia por execução` é a diferença líquida entre o fluxo vigente e o proposto, incluindo plano, repasse, retestes, retrabalho e escalonamentos; só depois a fórmula desconta custo inicial e manutenção. O ponto de equilíbrio não basta para adoção: exigir resultado positivo. No exemplo aprovado, com custo inicial mais manutenção de 12 e economia unitária de 2, seis execuções resultam em `6 * 2 - 12 === 0`; sete resultam em `7 * 2 - 12 > 0`. Scripts novos só entram após demonstrar ganho conservador positivo e equivalência de comportamento/cobertura. Até lá, preferir comandos já existentes.

Comparar modelos com casos de referência do papel e registrar consumo/custo efetivamente exposto. Se o modelo de menor custo falhar, escalar por ambiguidade, risco ou falha; repetir julgamento em sessão independente. CI verde não substitui review, teste independente ou QA subjetivo. Reavaliar manutenção e custo real após amostra suficiente, sem reduzir capacidade mínima nem cobertura.

T-41 condiciona sensores de pull request. T-42 condiciona sensores e deploy/smoke de push para `main` conforme diff completo e pendências acumuladas desde a última produção verificada. Release sempre ocorre; sem histórico ou evidência confiável, sensores, deploy e smoke são integrais. Preview manual e GC seguem integrais.

## Isolamento

O handoff operacional para a etapa seguinte registra issue e aceite, base, arquivos, interfaces, invariantes, passos verificáveis e limites.

Revisor, autor de testes e QA recebem só:

- issue e critérios de aceite;
- fontes e documentos de `.catalog/` permitidos ao papel;
- diff ou SHA do pull request e identidade do CI quando houver;
- instruções do artefato: build ou `dist` do CI, base da aplicação e comandos para subir quando couber.

Juízes independentes recebem aceite, fontes permitidas, diff/SHA e instruções do artefato; o plano, os passos ou o raciocínio do executor não são roteiro exclusivo nem substituem a conferência própria do juiz. Não recebem a conversa do implementador, justificativa de atalho, nem o raciocínio de outro juiz como fato. Cada um começa em sessão nova, sem memória da sessão anterior.

O autor de testes escreve casos a partir do critério de aceite. Se o código e o critério divergirem, o critério vence e o gate falha.

QA usa dado de fixture ou o catálogo publicado. Não usa save, export real nem progresso pessoal.

## Contexto das sessões

A sessão principal (orquestrador) é nova a cada entrega separável, após encerrar o PR e os gates aplicáveis, ou em ponto seguro quando ficar longa. Se a continuidade exigir a mesma sessão, usar compactação seletiva, sem compactar a cada turno nem alterar configuração global. Nenhum job ativo é perdido ou abandonado: só trocar de sessão quando houver dono e acompanhamento claros.

O handoff local é não versionado, tem no máximo uma tela e só existe quando houver trabalho a retomar. Registra objetivo, decisões vigentes, issue/PR/base/head, gates e links, próximo passo, bloqueios e atividades com IDs. O GitHub é a fonte de verdade: conferir estado e reconciliar jobs, runs e sessões antes de agir, sem duplicar trabalho. O handoff local não substitui o handoff de cada papel nem quebra o isolamento entre eles.

Na sessão principal ficam veredito, SHA, achados e links; logs, capturas e diffs ficam nas fontes. Avisos que não exigem ação são agrupados, e a espera é por evento ou check determinístico, sem ocupar agente nem duplicar execuções. Decisões e bloqueios são reportados assim que surgirem.

A orquestração de rotina prioriza o modelo econômico elegível, começando por opção gratuita quando ela atender à tarefa e o conteúdo for público. Isso não muda perfis, modelos padrão, roteamento nem a política de papéis, e o julgamento mantém a capacidade exigida. Medir por entrega chamadas, tokens de entrada e leituras de cache, tempo e retrabalho; registrar a cota quando isolável e marcá-la como desconhecida se não houver o dado. Tratar preços públicos por token como estimativa separada: gráficos agregados e contagens de tokens não demonstram custo real nem economia de cota por entrega. Nada aqui altera CI, gates, reaproveitamento de prova ou dispensa de mudança só de documentação.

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
tasks + issues no GitHub, cada issue no Project Coral Compass e com milestone
        ↓
para cada task, em ordem de dependência:
  planejamento quando o plano evitar redescoberta (Plan + writing-plans)
  implementação com o modelo selecionado para o papel e a faixa cabível
  higiene focada antecipada (lint, typecheck e testes afetados)
  PR com Closes, branch, labels e template
  CI + gate de rastreio (review e avaliação de cobertura podem correr junto)
  review, testes unitários, testes funcionais, e2e e QA em sessões independentes, usando a prova do CI do PR quando cobrir a identidade do CI e a condição
  documentação, se o contrato mudou
  qualquer commit posterior, inclusive testes ou docs, revalida identidade do CI, CI + rastreio e gates de impacto
  merge pelo agente
  conferir a ponta de main e a decisão T-42
  se exigidos: rebuild de publicação, Pages e smoke
  esperar release automática (sempre)
        ↓
próxima task, só depois do merge da anterior quando a base for main
```

Pedidos seguintes reutilizam este workflow. Entram em “usuária escolhe as features” e só começam depois do ok.

## Gates

Um gate só passa com evidência registrada no pull request ou na issue.

**Identidade do CI.** A prova de CI de um sensor ou cenário é identificada pelo conjunto verificável: base do pull request (branch de destino e commit de referência), head do pull request (ponta da branch), base comum usada no diff (ancestral comum calculado entre base e head), SHA de merge efetivamente testado, run e tentativa, artefato gerado e base da aplicação quando aplicáveis. Qualquer mudança nesse conjunto ou evidência ausente exige nova verificação; a prova não cobre sensor pulado nem execução de pós-merge ou de preview.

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
| CI | GitHub Actions | `Sensores do pull request` e `Validar rastreio do pull request` verdes na identidade do CI definida nesta seção | Merge |
| Projeto | Orquestrador | A issue fechada está no Project `Coral Compass`. O `GITHUB_TOKEN` do gate não lê esse Project privado, e não se inventa token para essa checagem | Merge |
| Merge | Agente | Gates de review, testes, QA, e2e quando couber, docs, projeto e CI passaram na identidade do CI definida nesta seção, com os pareceres no mesmo head | Release |
| Publicação | CI depois do merge | Release sempre; Pages e smoke quando T-42 exigir, com ponta de `main` verificada | Próxima task em `main` |

Falha de review, teste, QA ou e2e volta ao implementador com o achado, sem o histórico da sessão que falhou. Nova rodada abre sessão nova.

O mesmo Blocker admite três rodadas de correção. Na terceira falha, o ciclo para e pergunta à usuária.

Correção de CI feita pelo implementador reabre review, testes, QA e e2e no head novo, no recorte da seção [Gates pontuais e mudança só de documentação](#gates-pontuais-e-mudança-só-de-documentação). Veredito antigo não vale para diff novo.

## Gates pontuais e mudança só de documentação

Quando os commits do pull request alteram apenas documentação, os agentes não fazem novos testes, QA e E2E. O parecer registra que o diff é só documentação. Review do texto, o gate Docs quando couber, os sensores classificados do CI e o rastreio continuam.

Depois dos primeiros testes, QA e E2E da entrega, uma modificação pontual refaz esses gates só no que foi alterado ou no que a alteração pode impactar. Os agentes não precisam refazer a suíte inteira, o QA completo nem a jornada e2e completa. O parecer registra o recorte refeito e o que ficou coberto pelo veredito anterior no head da primeira rodada.

A primeira rodada de testes, QA e E2E da entrega continua completa, salvo a dispensa de mudança só de documentação. Se a correção pontual alterar contrato, tela compartilhada ou regra que outras jornadas usam, o recorte inclui o que essa alteração pode impactar.

Na primeira rodada, o CI do pull request pode ser a única execução determinística de um sensor ou cenário que ele já cobriu pela classificação aplicável, desde que o parecer registre a identidade do CI definida em [Gates](#gates), os sensores e cenários que passaram e os retries pertinentes. Um check verde isolado não prova sensor pulado nem execução de pós-merge ou de preview. Quem julga a cobertura e a autoria dos testes independentes é o papel de testes; o QA residual continua com o QA. A higiene focada antecipada do implementador não substitui gate. Nova verificação é exigida quando mudar a identidade do CI, a condição do artefato ou do ambiente, ou quando a evidência faltar.

Review e a avaliação de cobertura podem correr junto do CI, sem esperar o check verde; o parecer final deve citar a identidade do CI correspondente. Qualquer commit posterior, inclusive de testes ou documentação, revalida a identidade do CI, os checks de CI e rastreio e os gates de impacto pelo recorte vigente; a dispensa de mudança só de documentação e o recorte pontual continuam valendo.

Os sensores do CI do pull request seguem as classes do diff e a ordem aplicável de [cicd.md](cicd.md); não são integrais por padrão. Push para `main` segue T-42; preview manual e GC continuam integrais. A dispensa documental e o recorte pontual também valem para os gates feitos pelos agentes.

## Testes, QA, e2e e preview

Teste unitário continua no Vitest em `node`: Service, Repository, Runtime e helpers.

Teste funcional é o fluxo observável da jogadora. Pode viver em Vitest quando o Runtime já expõe o comportamento. Sobe para o navegador quando o critério depende de texto na tela, foco, aba, viewport ou `localStorage` real.

QA de agente abre o build do pull request, de preferência o `dist` do CI servido com a base `/coral-compass/`. Não usa o site de produção como ambiente do PR. Na primeira rodada, QA e E2E podem usar a prova do CI do pull request quando corresponder à identidade do CI e à condição do artefato, registrando os cenários e retries pertinentes; o QA residual no build do PR continua sendo do papel de QA e não se substitui por check verde. Se a identidade do CI ou a condição mudar, ou a evidência faltar, o gate é refeito.

A pipe **Publicar preview** continua manual e fora do gate automático. O QA não espera essa pipe. Se a usuária quiser o preview publicado, isso fica como passo extra.

Este repositório já tem suíte E2E em Playwright. Quando a classificação inclui E2E, o gate executa a jornada aplicável no `dist` construído e verificado; em `ci.yml`, `npx playwright test` usa `CI_VERIFIED_DIST=true` para servir esse diretório sem reconstrução. A instalação do navegador entra na medição de custo do CI. Mudança só de documentação, sem efeito de tela, dispensa novos testes, QA e E2E pelos agentes. Depois da primeira rodada, uma modificação pontual refaz testes, QA e E2E só no que foi alterado ou no que a alteração pode impactar. Ver [Gates pontuais e mudança só de documentação](#gates-pontuais-e-mudança-só-de-documentação).

E2e não substitui teste unitário de Service, não lê save do jogo, não usa o smoke de `health.json` como jornada e não roda contra produção como gate de PR.

## Validação que exige abrir a wiki

Review, testes e QA conferem o critério contra o catálogo publicado, o diff e o build do pull request.

Quando o critério pede conferir um fato na ficha de `coralisland.wiki` e o ambiente é a máquina virtual, a abertura ao vivo dessa página é pulada se o Cloudflare impedir a leitura. O parecer registra o bloqueio, o status HTTP quando houver e que o campo da ficha não ficou legível. Esse pulo não reprova o gate sozinho. Os demais critérios do mesmo gate continuam valendo.

A ingestão local com Chrome e sessão real continua sendo o caminho quando alguém estiver na própria máquina, passar pela verificação do Cloudflare e ler a wiki nessa sessão. Fetch, navegador sem essa sessão e a própria VM não substituem essa leitura.

A wiki oficial rege os fatos publicados, com a URL registrada. Quando o Cloudflare bloquear a VM, a captura desse dado acontece fora da VM. A Fandom só confere divergência, exceto nos presentes de NPC. Para presentes, a [regra por par](features/npc-e-presentes.md#regra-por-par-de-presente) também define como aplicar as confirmações no jogo registradas pela mantenedora. A [conferência da T-52](data/conferencia-t52-presentes.md#reprodução-offline) é reproduzida com a captura local e as confirmações versionadas, sem abrir a wiki.

O [Coral Guide](domain.md#consulta-complementar-coral-guide) pode apoiar a pesquisa e a conferência, com divergências registradas. A consulta ao guia não substitui a captura na wiki oficial quando o critério a exige nem comprova, por si só, nomes em pt-BR.

## GitHub Flow, issue, labels e release

Cada issue nova nasce no Project `Coral Compass` e com um épico (milestone) vigente em [project-tracking.md](project-tracking.md). A lista de épicos não é fechada; iniciativa, onda, jornada ou release finalizável pode criar milestone próprio. Épico perpétuo só recebe trabalho recorrente que não pertença a uma entrega finalizável. Novos milestones exigem atualização do tracking antes da primeira issue.

Depois da entrega da última issue de um épico finalizável, o agente confere o escopo aprovado, a ausência de trabalho pendente registrado e o estado das issues. Se tudo estiver concluído, atualiza o tracking e fecha o milestone no GitHub. Essa operação é manual pelo agente e não automatiza o fechamento antecipado. Ao reabrir uma tarefa, criar uma issue para trabalho aprovado na mesma entrega ou mover trabalho aprovado para o épico, o agente reabre o milestone antes de vincular a issue. O fechamento não cria release; release continua automática no merge em `main`. Épicos perpétuos não fecham.

Cada pull request:

- Fecha a issue da entrega com `Closes #N`, `Fixes #N` ou `Resolves #N`
- Usa branch `{tipo}/{numero}-{slug}`
- Leva exatamente uma label de tipo igual ao prefixo
- Quando a base é `main`, leva exatamente uma label `release:*` coerente com o prefixo
- Não entra no Project e não recebe milestone

O gate de rastreio recusa issue fechada sem milestone. Antes do merge, o orquestrador confere se essa issue está no Project `Coral Compass`.

Documentação só, em `docs/*`, leva `release:patch`.

O ruleset **Proteger main** continua exigindo só os checks `Sensores do pull request` e `Validar rastreio do pull request`. O merge pelo agente não acrescenta review humano obrigatório nem review de CODEOWNERS a essa proteção.

Quando o PR altera workflow, classificador ou política executável, antes do merge o orquestrador aplica as regras confiáveis da base ao diff completo e exige cobertura integral. Confere, nos jobs e steps do GitHub Actions para a identidade do CI (base do pull request, head, base comum, SHA de merge, run/tentativa e artefato correspondente), cada passo real bem-sucedido e o rastreio; reconcilia comandos e renomeações com a versão anterior. Passo ausente, renomeação não reconciliada, dispensa ou divergência bloqueia o merge. O resumo/check definido pelo próprio PR não basta como evidência: a regra alterada só passa a valer depois do merge. Essa conferência não altera o ruleset nem credenciais.

Depois dos gates, o agente mescla. Todo merge em `main` dispara a release automática. T-42 decide sensores, deploy e smoke considerando o diff completo e as pendências desde a última produção verificada; antes de publicar, o workflow confirma a ponta de `main`. O agente não cria tag nem release à mão.

Se o merge for bloqueado pelas settings do repositório, o ciclo para e registra o bloqueio.

## Repositório público

Antes de cada push, o diff é revisado contra secret, save, export e progresso pessoal. Save e arquivo de exportação não entram no repositório, na issue, no pull request nem neste documento.
