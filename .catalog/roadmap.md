# Roadmap — Coral Compass

Índice canônico das iniciativas futuras do Coral Compass.

Este documento registra estado e dependências. Requisitos aprovados continuam em PRD, domínio, interface, arquitetura e documentos canônicos de cada entrega. O acompanhamento operacional continua no GitHub Issues, Project e Milestones.

## Estados e classificações

Estados: **proposta**, **aprovado**, **bloqueado**, **descartado por enquanto**, **removido permanentemente** e **entregue**.

Classificações: `feature`, `enhancement`, `fix`, `chore`, `release`, `data` e `documentation`.

## Histórico entregue

- PM-01 — filtro por tipo e grupo de ingrediente e ordenação da Busca e do Inventário.
- PM-02 — Inventário limitado ao estoque e Busca com o catálogo completo.
- PM-06a — preferências de presentes de NPC já publicadas no catálogo.
- PM-13 — estado visual de doação e oferta.

Essas entregas permanecem no histórico e não devem ser replanejadas como iniciativas futuras.

## Iniciativas futuras

| ID | Iniciativa | Classificação | Estado | Dependência | Fonte |
|---|---|---|---|---|---|
| — | Busca à parte na Busca ou no Inventário para adicionar itens fora do estoque à lista do catálogo | enhancement | proposta | PM-02 | Interface atual e refinamentos do ciclo |
| — | Scrape completo dos dados e assets necessários às features futuras | data | proposta | acesso à wiki oficial fora da VM | Refinamentos pós-ciclo |
| — | Refatoração do domínio e do catálogo após o scrape | chore | proposta | scrape prévio e dados confirmados | Refinamentos pós-ciclo |
| PM-05 | Leitura do save: inventário agregado, data e conhecimento de presentes | release | aprovado | formato do save confirmado | PRD e interface |
| PM-14 | Preencher pelo save dados que não sejam inventário, data ou conhecimento de presentes | feature | proposta | PM-05 | Decisão vigente de recorte do save |
| PM-04 | Ranking de plantio e lucro | feature | proposta | dados completos de plantio, sementes e preços | US-04 e refinamentos pós-ciclo |
| PM-07 | Inventário separado por qualidade, com total agregado e subdivisão Básico, Bronze, Prata, Ouro e Ósmio | feature | proposta | modelo pessoal e migração de schema | PRD e refinamentos pós-ciclo |
| PM-06b | Auxílio para encontrar ou produzir itens necessários a missões ativas | feature | proposta | catálogo de missões e dados de requisitos | PRD e refinamentos pós-ciclo |
| — | Calendário corrigido para exatamente 28 dias por estação | fix | proposta | dados completos de plantio | Refinamentos pós-ciclo |
| — | Melhorias de UX/UI da barra superior, banner, menus, ícones, Museu, Templo e preferências | enhancement | proposta | revisão de interface | Refinamentos pós-ciclo |
| — | Busca sem acentuação | enhancement | proposta | contratos de nomes resolvidos | Refinamentos pós-ciclo |
| — | Filtros de itens pendentes no Museu e no Templo | enhancement | proposta | dados de elegibilidade e ofertas | Refinamentos pós-ciclo |
| — | Auditoria completa das quatro categorias principais de presentes dos NPCs e itens faltantes | data | proposta | scrape completo dos dados oficiais | Refinamentos pós-ciclo |
| — | Tailwind CSS e shadcn/ui como base incremental da interface | chore | proposta | decisão de migração visual | Stack atual |
| PM-03 | Apoio à decisão da fase 2 | feature | descartado por enquanto | — | PRD e refinamentos pós-ciclo |
| PM-08 | Atualização automática do catálogo quando a wiki mudar | feature | descartado por enquanto | — | PRD e refinamentos pós-ciclo |
| PM-09 | Planejador de máquinas artesanais | feature | descartado por enquanto | — | PRD e refinamentos pós-ciclo |
| PM-11 | Catálogo de roupa, móvel, recado e cosmético | feature | descartado por enquanto | — | PRD e refinamentos pós-ciclo |

## Removidos permanentemente

PM-10 e PM-12 não são iniciativas futuras e não devem ser reabertos como backlog ativo.

## Dependências principais

- PM-14 depende de PM-05.
- PM-04 depende dos dados completos de plantio e de uma fórmula aprovada de lucro e ranking.
- A auditoria de presentes depende da captura completa dos dados oficiais.
- Qualidade e save precisam ser reconciliados antes de PM-07 alterar o esquema pessoal.
- Missões ficam limitadas a mostrar como encontrar ou produzir itens de missões ativas; não incluem um sistema geral de acompanhamento.
