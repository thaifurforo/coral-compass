# Roadmap — Coral Compass

Documento base do trabalho futuro. Mostra o que existe, em que estado está e do que depende. O detalhe fica no módulo de cada grupo.

Estar aqui não autoriza implementação. Cada ciclo começa com a escolha e o ok da usuária, conforme [workflow-automatico.md](./workflow-automatico.md). O andamento fica nas issues e nos milestones, conforme [project-tracking.md](./project-tracking.md).

## Como ler

- **Aprovado:** requisitos decididos. Falta só o ok para entrar em um ciclo.
- **Proposta:** a usuária pediu, mas os requisitos detalhados ainda precisam de ok.
- **Bloqueado:** depende de outra entrega ou de um dado que falta.
- **Descartado por enquanto:** fora do planejamento, documentado para uma possível volta.

Classificações: `feature`, `enhancement`, `fix`, `chore`, `release`, `data` e `documentation`. Servem para organizar este documento e não substituem as labels nem os prefixos de branch.

## Grupos

### 1. Dados e catálogo

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Scrape prévio de dados e assets (inclui aniversário do NPC e membros dos grupos "Qualquer…") | data | proposta | Chrome com sessão real na wiki | [scrape-previo.md](./data/scrape-previo.md) |
| Refatoração do domínio e do catálogo | chore | proposta | scrape prévio, exceto o fato universal de presente | [refatoracao-catalogo.md](./data/refatoracao-catalogo.md) |
| Correção dos grupos "Qualquer…" e das receitas da Gosma de Replicação | fix | proposta | coordenação com as issues 136, 137, 138 e 144; scrape para os membros, os grupos aceitos pela Gosma e o tempo (a remoção das 8 receitas não depende dele); antes de Receitas desbloqueadas | [refatoracao-catalogo.md](./data/refatoracao-catalogo.md), seção 7 |
| Receita como forma de obter o item, sem nome nem ícone duplicados | chore | proposta | correção dos grupos; issues 132 e 135–138 concluídas | [refatoracao-catalogo.md](./data/refatoracao-catalogo.md) |
| Validar rendimentos reais das culturas com a usuária | data | pendência | scrape prévio; depois, atualizar os dados (P-SCR2) | [calendario-e-colheita.md](./features/calendario-e-colheita.md) |

### 2. Receitas e ficha do item

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Receitas desbloqueadas, marcação manual | feature | aprovado | correção dos grupos (ou leitura que ignora os ids removidos) | [receitas-e-ficha.md](./features/receitas-e-ficha.md) |
| Ficha única do item | enhancement | aprovado | — | [receitas-e-ficha.md](./features/receitas-e-ficha.md) |
| Filtro de tipo na aba Receitas | enhancement | aprovado | — | [receitas-e-ficha.md](./features/receitas-e-ficha.md) |

### 3. Inventário e busca

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Preferência na lista e filtro por preferência | enhancement | proposta; P-INV-1 e P-INV-2 decididas | — | [inventario-e-busca.md](./features/inventario-e-busca.md) |
| Filtros de pendentes do museu e do templo, na Busca e no Inventário | feature | proposta; P-INV-3 decidida | — | [inventario-e-busca.md](./features/inventario-e-busca.md) |
| Alerta de item no estoque que pode ser doado ou ofertado | feature | pendência futura, sem requisito detalhado | filtros de pendentes | [inventario-e-busca.md](./features/inventario-e-busca.md), seção (c) |
| PM-07 — Inventário por qualidade | feature | proposta | acordo com PM-05 sobre a quantidade gravada | [inventario-e-busca.md](./features/inventario-e-busca.md) |

### 4. Calendário e colheita

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Página nova do calendário, com lucro mínimo (PM-04) | enhancement | proposta; P-CAL.1 e P-CAL.4 decididas | custo da semente, do scrape (rendimento sem fonte conta 1, P-SCR2) | [calendario-e-colheita.md](./features/calendario-e-colheita.md) |
| Dados de colheita na ficha do item | enhancement | proposta | — | [calendario-e-colheita.md](./features/calendario-e-colheita.md) |
| Aniversários do dia no Calendário | feature | proposta | scrape de aniversário do NPC; campo `birthday` em `CatalogNpc`; ficha do NPC, para o link | [calendario-e-colheita.md](./features/calendario-e-colheita.md), seção própria |

### 5. NPCs e presentes

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Presentes que valem para todos os NPCs, hoje descartados na ingestão (T-52, issue 149) | fix | aprovado | issue 144 concluída; fato universal no catálogo | [npc-e-presentes.md](./features/npc-e-presentes.md) |
| Demais presentes e itens que faltam no catálogo | data | proposta | scrape prévio | [npc-e-presentes.md](./features/npc-e-presentes.md) |
| Lista, busca e filtro de NPC, ficha do NPC, ilustrações e aniversário | feature | proposta; P-PN1, P-PN4 e P-PN5 decididas | scrape prévio (ilustração e aniversário) | [npc-e-presentes.md](./features/npc-e-presentes.md) |

### 6. Interface visual

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Base incremental com Tailwind e shadcn/ui | chore | proposta | — | [tailwind-shadcn.md](./engineering/tailwind-shadcn.md) |
| Banner (altura e corte), barra superior, ícones, Museu/Templo e preferência | enhancement | proposta; P-UX1 decidida | base com Tailwind e shadcn/ui | [interface-visual.md](./features/interface-visual.md) |
| Arte nova do banner, escolhida pela usuária entre opções | enhancement | proposta; P-UX2 decidida | escolha da usuária; pode sair separada da altura e do corte | [interface-visual.md](./features/interface-visual.md), seção 1 |

### 7. Leitura de save

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| PM-05 — Inventário, data e presentes conhecidos | release | aprovado | conferência do formato do save | [leitura-de-save.md](./features/leitura-de-save.md) |
| Receitas desbloqueadas a partir do save | feature | bloqueado | PM-05 e marcação manual | [leitura-de-save.md](./features/leitura-de-save.md) |
| PM-14 — Demais dados pessoais pelo save | feature | bloqueado | PM-05 | [leitura-de-save.md](./features/leitura-de-save.md) |

## Ordem recomendada

É uma proposta. Itens da mesma linha podem andar em paralelo, respeitando os arquivos em comum.

1. Presentes que valem para todos os NPCs; scrape prévio (com aniversário e membros dos grupos).
2. Correção dos grupos "Qualquer…" e da Gosma, coordenada com as issues 136–138 e 144 e antes de Receitas desbloqueadas; receita como forma de obter o item, de preferência antes da ficha única; receitas e ficha do item, com a lista do grupo; preferência e filtros de pendentes; refatoração do catálogo, só no recorte que o scrape justificar.
3. Demais presentes e itens que faltam; validação dos rendimentos com a usuária; base com Tailwind e shadcn/ui; arte do banner, quando a usuária escolher.
4. Lista e ficha de NPC, seguidas dos aniversários do dia; página nova do calendário e dados de colheita; interface visual; alerta de pendência do estoque, depois dos filtros de pendentes.
5. PM-07, depois de acertar com PM-05 como a quantidade é gravada.

A leitura de save segue em frente própria. PM-14 e receitas pelo save só começam depois dela.

## Descartado por enquanto

PM-03, PM-06b, PM-08, PM-09 e PM-11, além de conta online e da migração do armazenamento local. O que cada um significa está em [descartadas-por-enquanto.md](./features/descartadas-por-enquanto.md).

## Já entregue

- PM-01: filtro por tipo e grupo e ordenação, na Busca e no Inventário.
- PM-02: Inventário só com o estoque e Busca com o catálogo completo.
- PM-06a: presentes de NPC, com a aba Presentes e o bloco na ficha do item.
- PM-13: estado visual dos botões de doação e de oferta.
- Correção do dia de colheita acima de 28, com estação e ano seguinte (T-50, issue 147).
- Busca sem acentuação (T-51): a busca de item, de estoque e de receita ignora acento, no nome em inglês e no pt-BR resolvido.
- Lista dos itens de um grupo "Qualquer…" na ficha da receita (T-54, issue 156): clicar no grupo na receita abre os itens do grupo, com estoque e link para a ficha de cada item.
- Voltar de uma ficha ao mesmo ponto da tela (T-58, issue 164): a rolagem e o foco voltam ao controle que abriu a ficha, em Busca, Receitas, Inventário e Presentes, em desktop e em 360 px.
