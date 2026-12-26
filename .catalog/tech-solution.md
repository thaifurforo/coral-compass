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

## Solução

O MVP é um aplicativo web estático. React e TypeScript mostram as telas. O catálogo do jogo fica em JSON versionado, com fonte por campo, nome em inglês e em pt-BR, e o ícone do jogo já ingerido. As regras de preço, busca, receita, calendário, idioma e referência de ícone ficam fora da UI. O progresso pessoal fica no navegador e pode ser exportado e importado em arquivo local.

Não há conta, API, leitura de save nem consulta à wiki durante o uso.

## Fora desta solução

- Motor de decisão, lucro e ranking de plantio
- Servidor, banco remoto e sincronização
- Tradução de nome do jogo pela interface
- Busca do ícone na wiki durante o uso, ou escolha do ícone pela interface

## Próxima etapa

`harness-tasks`. A revisão da arquitetura para o ícone do jogo e a interface foram aprovadas. As tasks foram escritas e aguardam aprovação. A implementação só começa depois dessa aprovação.
