# Coral Compass — Solução técnica do MVP

Tracking: `project_tracking.tool: local`. A solução técnica vive neste arquivo e nos documentos abaixo. Não há issue externa.

## Documentos

- PRD: [PRD.md](./PRD.md)
- Arquitetura: [architecture.md](./architecture.md)
- Stack: [stack.md](./stack.md)
- Domínio: [domain.md](./domain.md)

## Solução

O MVP é um aplicativo web estático. React e TypeScript mostram as telas. O catálogo do jogo fica em JSON versionado, com fonte por campo e nome em inglês e em pt-BR. As regras de preço, busca, receita, calendário e idioma ficam fora da UI. O progresso pessoal fica no navegador e pode ser exportado e importado em arquivo local.

Não há conta, API, leitura de save nem consulta à wiki durante o uso.

## Fora desta solução

- Motor de decisão, lucro e ranking de plantio
- Servidor, banco remoto e sincronização
- Tradução de nome do jogo pela interface

## Próxima etapa

`harness-interface`, depois da revisão desta arquitetura. A implementação só começa depois de interface e tasks.
