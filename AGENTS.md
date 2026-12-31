# Coral Compass

Antes de consultar qualquer outro arquivo do projeto, leia [`.catalog/workflow-automatico.md`](.catalog/workflow-automatico.md) e siga a orientação de investigação e seleção de modelos desse documento.

Guia de consulta para Coral Island. O MVP é uma base de dados de itens, receitas e calendário de plantio. A fase 2 pode acrescentar apoio à decisão.

## Documentos

- PRD: [.catalog/PRD.md](.catalog/PRD.md)
- Arquitetura: [.catalog/architecture.md](.catalog/architecture.md)
- Stack: [.catalog/stack.md](.catalog/stack.md)
- Domínio: [.catalog/domain.md](.catalog/domain.md)
- Solução técnica: [.catalog/tech-solution.md](.catalog/tech-solution.md)
- Interface: [.catalog/interface.md](.catalog/interface.md)
- Design system: [.catalog/design-system.md](.catalog/design-system.md)
- Tasks: [.catalog/mvp/mvp.md](.catalog/mvp/mvp.md)
- Roadmap: [.catalog/roadmap.md](.catalog/roadmap.md)
- CI/CD: [.catalog/cicd.md](.catalog/cicd.md)
- Convenções: [.catalog/conventions.md](.catalog/conventions.md)
- Tracking: [.catalog/project-tracking.md](.catalog/project-tracking.md)
- Workflow automático: [.catalog/workflow-automatico.md](.catalog/workflow-automatico.md)
- Issues: [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass/issues)
- Épicos (milestones): lista **vigente, não fechada** em [.catalog/project-tracking.md](.catalog/project-tracking.md). A lista distingue épicos finalizáveis — iniciativa, onda, jornada ou release — de três perpétuos: Documentação, Ajustes e fixes e Melhorias e dívidas técnicas.
- Quadro: [Coral Compass](https://github.com/users/thaifurforo/projects/4)
- Configuração do harness: [harness.config.yaml](harness.config.yaml)
- Skills do harness e demais skills do projeto: pasta local `.agents/skills`, fora do repositório

A revisão da arquitetura para o ícone do jogo, a interface e as tasks foram aprovadas. A etapa atual do harness é `harness-implementation`. Cada task de implementação usa branch e pull request próprios. A primeira leva aprovada é T-01 e T-02. A US-07 amplia o MVP com itens de consulta e crafting, receitas do menu Criação, processamento em máquina, máquinas possuídas e nível de Domínio.

Toda issue nova nasce no Project `Coral Compass` e com um épico (milestone) listado em [.catalog/project-tracking.md](.catalog/project-tracking.md). Cada pull request fecha uma issue, usa branch `{tipo}/{numero}-{slug}` e, quando aponta para `main`, leva exatamente uma label `release:*` coerente com o prefixo. O pull request não entra no Project e não recebe milestone. Todo merge em `main` gera GitHub Release; deploy e smoke de produção seguem os sensores do diff completo e das pendências desde a última produção verificada. A primeira versão formal é a estável `1.0.0`. O preview fica em `https://thaifurforo.github.io/coral-compass/preview/` e publica à mão o pull request escolhido. O pipeline está em [.catalog/cicd.md](.catalog/cicd.md).

O workflow automático de implementação está em [.catalog/workflow-automatico.md](.catalog/workflow-automatico.md). A usuária escolhe as features, revisa requisitos e critérios, e dá ok antes do ciclo. Pergunta e conflito sobem antes do workflow começar. O modelo de cada papel segue [Seleção e alternância de modelos](.catalog/workflow-automatico.md#seleção-e-alternância-de-modelos). Implementação, review, testes e QA usam sessões independentes quando houver julgamento. Depois dos gates, o agente mescla. A proteção de `main` continua só com os checks de CI e de rastreio.

## Gates de agentes

Quando os commits alteram apenas documentação, os agentes não fazem novos testes, QA e E2E. Em pull requests, T-41 classifica o diff completo e executa os sensores correspondentes; documentação interna não instala dependências nem roda audit. Em push para `main`, T-42 seleciona sensores pelo diff completo e pelo acumulado desde a última produção com deploy e smoke verificados; sem histórico ou prova confiável, executa sensores integrais, deploy e smoke. Preview manual e coleta semanal continuam integrais. A matriz de custo e evidência está em [.catalog/workflow-automatico.md](.catalog/workflow-automatico.md).

Depois dos primeiros testes, QA e E2E, uma modificação pontual refaz esses gates só no que foi alterado ou no que a alteração pode impactar. Não é necessário refazer a suíte inteira nem a jornada completa. O detalhe está em [.catalog/workflow-automatico.md](.catalog/workflow-automatico.md).

## Validação de dado da wiki na VM

Na máquina virtual do ciclo, a etapa de review, teste ou QA que exige abrir `https://coralisland.wiki` para validar dado é pulada quando o Cloudflare impede a leitura da página. O parecer registra o motivo, o status HTTP quando houver e que o campo da ficha não ficou legível. Esse pulo não reprova o gate sozinho. Os demais critérios do gate continuam valendo.

A ingestão local com Chrome e sessão real continua sendo o caminho quando alguém estiver na própria máquina. A wiki oficial rege os fatos e a Fandom só confere divergência, exceto nos presentes de NPC, que seguem a regra por par em [.catalog/features/npc-e-presentes.md](.catalog/features/npc-e-presentes.md). O jogo local tem prioridade para nomes e ícones. Só demonstração do jogo comprova texto localizado. Quando o Cloudflare bloquear a VM, a captura do fato da wiki acontece fora da VM. O detalhe está em [.catalog/workflow-automatico.md](.catalog/workflow-automatico.md).

## Camadas

```text
Types → Config → Repository → Service → Runtime → UI
```

A UI não calcula preço, não classifica receita, não decide plantio, não traduz nome do jogo e não escolhe ícone pelo id. Persistência passa pelo Repository. Regra de domínio fica no Service. O ícone do jogo entra no catálogo na ingestão.

## Idioma

Toda a documentação do repositório, descrições de commit e textos de acompanhamento devem ser escritos em português brasileiro, com acentuação correta.

O aplicativo oferece pt-BR e inglês, com padrão pt-BR. Para nomes e ícones, a instalação local tem prioridade. Para os demais fatos, vale a wiki oficial. Só demonstração do jogo comprova texto localizado. Se não houver essa comprovação, usar lote manual com sugestões e campo livre ou pedir imagem. Nunca usar ilustração representativa. A Fandom só confere divergência, exceto nos presentes de NPC ([.catalog/features/npc-e-presentes.md](.catalog/features/npc-e-presentes.md)). Nome em pt-BR editorialmente aprovado ou preservado segue o contrato em [.catalog/domain.md](.catalog/domain.md). O nome original em inglês também fica no catálogo. Quando o PRD citar um nome do jogo, pode usar o nome em inglês da wiki e, se o texto do jogo em pt-BR já estiver confirmado, pode citar os dois.

## Repositório público

O repositório público é `thaifurforo/coral-compass`.

Não commitar, colar em issue, pull request, log ou documentação:

- senhas, tokens, chaves de API, cookies e arquivos `.env`;
- conteúdo de save do jogo;
- export de inventário, doações, preferências ou qualquer progresso pessoal;
- dado pessoal que não seja necessário ao projeto.

Nome e e-mail de autor de commit não são dados sensíveis. Para reduzir exposição nos próximos commits, preferir o e-mail `noreply` do GitHub.

Dados do jogo podem ser versionados, com a fonte registrada. A wiki oficial rege os fatos. O jogo local prevalece para nomes e ícones. A Fandom serve só para divergências, exceto nos presentes de NPC ([.catalog/features/npc-e-presentes.md](.catalog/features/npc-e-presentes.md)). Texto localizado só é comprovado por demonstração do jogo. Nomes editoriais aprovados ou preservados exigem referência registrada, sem dados pessoais.

Antes de cada push, revisar o diff em busca de secret ou dado pessoal. Se algo sensível já tiver sido enviado, parar, avisar e orientar a rotação do segredo. Não tentar esconder o vazamento só apagando o arquivo no commit seguinte.

Segredo de verdade fica fora do git. Se um exemplo de ambiente for necessário, usar `.env.example` sem valores reais.

Não publicar caminho local da máquina.

O progresso do jogador fica no navegador e no arquivo de exportação local. Esse arquivo não entra no repositório.

## Scrape da wiki oficial

Leitura ao vivo de `coralisland.wiki` usa o Chrome real da máquina, com sessão já aberta. Fetch direto, Playwright com `launch()` e outro cliente HTTP sem essa sessão caem no Cloudflare e recebem 403.

Só use esse fluxo quando a tarefa precisar ler a wiki. Ingestão a partir de `.ingest/`, teste, build e o aplicativo em tempo de uso não abrem o Chrome e não consultam a wiki.

1. Inicie o Chrome real com porta de depuração e um perfil dedicado, fora do repositório e fora do perfil do dia a dia. No Windows, use o caminho completo do `chrome.exe` se ele não estiver no PATH:

```text
chrome.exe --remote-debugging-port=9222 --user-data-dir="<perfil-dedicado>"
```

2. Nessa janela, abra `https://coralisland.wiki`, passe pela verificação do Cloudflare e confirme que a página carregou.

3. Conecte o Playwright com `chromium.connectOverCDP` em `http://127.0.0.1:9222`. Reuse o contexto e a aba já abertos. Não chame `launch()`.

4. Leia a wiki a partir dessa aba, pela API `/w/api.php`. A API oficial não fica em `/api.php`.

5. Grave o resultado em `.ingest/`. A ingestão seguinte lê esses arquivos locais.

O script `scripts/fetch-item-type-scrape.mjs` segue esse fluxo. `scripts/ingest-item-types.mjs` só lê o scrape local. A conferência na Fandom pode usar fetch comum.

A captura ampla de texto e de ilustrações de personagem (issue 158) segue o mesmo fluxo em `scripts/fetch-wiki-pages.mjs` e `scripts/fetch-npc-assets.mjs`, com as partes puras em `scripts/wiki-capture-utils.mjs`.
