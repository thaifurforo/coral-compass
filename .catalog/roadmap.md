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
| Scrape prévio de dados e assets | data | proposta | Chrome com sessão real na wiki | [scrape-previo.md](./data/scrape-previo.md) |
| Refatoração do domínio e do catálogo | chore | proposta | scrape prévio, exceto o fato universal de presente | [refatoracao-catalogo.md](./data/refatoracao-catalogo.md) |
| Receita como forma de obter o item, sem nome nem ícone duplicados | chore | proposta | issues 132 e 135–138 concluídas; resposta sobre as receitas genéricas | [refatoracao-catalogo.md](./data/refatoracao-catalogo.md) |

### 2. Receitas e ficha do item

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Receitas desbloqueadas, marcação manual | feature | aprovado | — | [receitas-e-ficha.md](./features/receitas-e-ficha.md) |
| Ficha única do item | enhancement | aprovado | — | [receitas-e-ficha.md](./features/receitas-e-ficha.md) |
| Filtro de tipo na aba Receitas | enhancement | aprovado | — | [receitas-e-ficha.md](./features/receitas-e-ficha.md) |

### 3. Inventário e busca

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Busca sem acentuação | enhancement | proposta | — | [inventario-e-busca.md](./features/inventario-e-busca.md) |
| Preferência na lista e filtro por preferência | enhancement | proposta | — | [inventario-e-busca.md](./features/inventario-e-busca.md) |
| Filtros de pendentes do museu e do templo | feature | proposta | — | [inventario-e-busca.md](./features/inventario-e-busca.md) |
| PM-07 — Inventário por qualidade | feature | proposta | acordo com PM-05 sobre a quantidade gravada | [inventario-e-busca.md](./features/inventario-e-busca.md) |

### 4. Calendário e colheita

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Correção do dia de colheita acima de 28 | fix | proposta | — | [calendario-e-colheita.md](./features/calendario-e-colheita.md) |
| Página nova do calendário, com lucro mínimo (PM-04) | enhancement | proposta | correção do dia; custo da semente e rendimento, do scrape | [calendario-e-colheita.md](./features/calendario-e-colheita.md) |
| Dados de colheita na ficha do item | enhancement | proposta | correção do dia | [calendario-e-colheita.md](./features/calendario-e-colheita.md) |

### 5. NPCs e presentes

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Presentes que valem para todos os NPCs, hoje descartados na ingestão | fix | proposta | fato universal no catálogo | [npc-e-presentes.md](./features/npc-e-presentes.md) |
| Demais presentes e itens que faltam no catálogo | data | proposta | scrape prévio | [npc-e-presentes.md](./features/npc-e-presentes.md) |
| Lista, busca e filtro de NPC, ficha do NPC e ilustrações | feature | proposta | scrape prévio | [npc-e-presentes.md](./features/npc-e-presentes.md) |

### 6. Interface visual

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| Base incremental com Tailwind e shadcn/ui | chore | proposta | — | [tailwind-shadcn.md](./engineering/tailwind-shadcn.md) |
| Banner, barra superior, ícones, Museu, Templo e preferência | enhancement | proposta | base com Tailwind e shadcn/ui | [interface-visual.md](./features/interface-visual.md) |

### 7. Leitura de save

| Iniciativa | Classificação | Estado | Depende de | Módulo |
|---|---|---|---|---|
| PM-05 — Inventário, data e presentes conhecidos | release | aprovado | conferência do formato do save | [leitura-de-save.md](./features/leitura-de-save.md) |
| Receitas desbloqueadas a partir do save | feature | bloqueado | PM-05 e marcação manual | [leitura-de-save.md](./features/leitura-de-save.md) |
| PM-14 — Demais dados pessoais pelo save | feature | bloqueado | PM-05 | [leitura-de-save.md](./features/leitura-de-save.md) |

## Ordem recomendada

É uma proposta. Itens da mesma linha podem andar em paralelo, respeitando os arquivos em comum.

1. Correção do dia de colheita; busca sem acentuação; presentes que valem para todos os NPCs; scrape prévio.
2. Receita como forma de obter o item, de preferência antes da ficha única; receitas e ficha do item; preferência e filtros de pendentes; refatoração do catálogo, só no recorte que o scrape justificar.
3. Demais presentes e itens que faltam; base com Tailwind e shadcn/ui.
4. Lista e ficha de NPC; página nova do calendário e dados de colheita; interface visual.
5. PM-07, depois de acertar com PM-05 como a quantidade é gravada.

A leitura de save segue em frente própria. PM-14 e receitas pelo save só começam depois dela.

## Descartado por enquanto

PM-03, PM-06b, PM-08, PM-09 e PM-11, além de conta online e da migração do armazenamento local. O que cada um significa está em [descartadas-por-enquanto.md](./features/descartadas-por-enquanto.md).

## Já entregue

- PM-01: filtro por tipo e grupo e ordenação, na Busca e no Inventário.
- PM-02: Inventário só com o estoque e Busca com o catálogo completo.
- PM-06a: presentes de NPC, com a aba Presentes e o bloco na ficha do item.
- PM-13: estado visual dos botões de doação e de oferta.
