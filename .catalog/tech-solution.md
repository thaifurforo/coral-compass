# Coral Compass — Solução técnica do MVP

Tracking: `project_tracking.tool: github`. A solução técnica vive neste arquivo e nos documentos abaixo. A issue correspondente é [#4](https://github.com/thaifurforo/coral-compass/issues/4).

## Documentos

- PRD: [PRD.md](./PRD.md)
- Arquitetura: [architecture.md](./architecture.md)
- Stack: [stack.md](./stack.md)
- Domínio: [domain.md](./domain.md)
- Interface: [interface.md](./interface.md)
- Design system: [design-system.md](./design-system.md)
- Tasks: [mvp/mvp.md](./mvp/mvp.md)
- CI/CD: [cicd.md](./cicd.md)
- Convenções: [conventions.md](./conventions.md)
- Tracking: [project-tracking.md](./project-tracking.md)

## Solução

O MVP é um aplicativo web estático. React e TypeScript mostram as telas. O catálogo do jogo fica em JSON versionado, com fonte por campo, nome original em inglês e resolução pt-BR rastreável. A wiki oficial rege os fatos. Para nomes e ícones, vale primeiro a instalação local, depois a wiki oficial e, se ainda pendente, um anexo manual. O anexo manual com fonte `manual-icon` é exceção restrita aos cinco grupos Any bar, Any gem, Any kelp, Any kelp essence e Any Organic, documentada como agrupamento de ícones reais do jogo em uma só imagem, com auxílio de IA só como conveniência de edição e nada gerado pela IA. Só demonstração do jogo comprova texto localizado. Sem essa comprovação, o lote manual aceita sugestões e campo livre ou pede imagem, nunca ilustração representativa. A Fandom só confere divergência, exceto nos presentes de NPC, que seguem a [regra por par](features/npc-e-presentes.md#regra-por-par-de-presente), e nas imagens de conservas e dos grupos Any Artifact e Any Fossil registradas como extraídas do jogo (`game-icon`). Nomes editoriais aprovados e preservados exigem fonte e referência conforme [domain.md](./domain.md). As regras de preço, busca, receita, calendário, idioma e referência de ícone ficam fora da UI. O progresso pessoal fica no navegador e pode ser exportado e importado em arquivo local.

A publicação de produção é o GitHub Pages em `https://thaifurforo.github.io/coral-compass/`. Cada pull request fecha uma issue, usa branch tipada e roda lint, type-check, testes, auditoria, o build com a base `/coral-compass/` e o gate de rastreio. O site de produção e a GitHub Release só atualizam depois do merge em `main`. A primeira versão formal do aplicativo é a estável `1.0.0`. O ambiente de teste fica em `https://thaifurforo.github.io/coral-compass/preview/` e só publica quando a pipe manual recebe o número do pull request.

Não há conta, API, leitura de save nem consulta à wiki durante o uso.

## Fora desta solução

- Motor de decisão, lucro e ranking de plantio
- Servidor, banco remoto e sincronização
- Resolução de nome do jogo pela interface
- Busca do ícone na wiki durante o uso, ou escolha do ícone pela interface
- Servidor de aplicação, container ou pasta `gh-pages` com o build commitado

## Próxima etapa

`harness-implementation`. A revisão da arquitetura para o ícone do jogo, a interface e as tasks foram aprovadas. A implementação começa por T-01 e T-02.
