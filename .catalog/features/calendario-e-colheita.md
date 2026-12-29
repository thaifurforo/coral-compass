# Calendário e colheita

**Classificação:** fix (entrega A); enhancement (entregas B e C)
**Estado:** entrega A entregue pela T-50 (issue 147). A ficha (C) segue em revisão. A página nova (B) depende de rendimento e custo vindos do scrape.
**IDs:** RF-CAL.1 a RF-CAL.12; CA-CAL.1 a CA-CAL.17. Absorve PM-04 e substitui CA-74 quando B for entregue. CA-64 também muda com B. RF-11 e CA-62 a CA-75 seguem valendo no restante.

## Objetivo e limite

Três entregas separáveis, cada uma em pull request próprio:

- **A (fix):** corrigir o dia de colheita acima de 28.
- **B (enhancement):** página nova do calendário, com item, dia da primeira colheita, rebrotas restantes e lucro mínimo. Absorve PM-04.
- **C (enhancement):** dados de colheita na ficha do item.

A página não lê save, não diz qual cultura plantar e não calcula lucro por dia. O estado pessoal não muda. Rendimento e custo entram pelo scrape prévio. Sem dado, não se inventa valor.

## Situação atual

Código (`src/`):

- `service/plantings.ts`, `evaluatePlanting` (linhas 168 a 232):
  - Árvore (183 a 193): colheita é `dia + 28` (linha 187). O motivo diz "dentro do dia 28" (linhas 46 e 191) mesmo quando passa.
  - Estufa (207 a 212): vira viável antes de checar a estação.
  - Duas estações (218 a 224): viável na segunda estação sem olhar o dia.
  - Motivo inviável mostra o dia bruto, por exemplo "dia 30" (linhas 47 e 48).
  - `fact.growthDays ?? 28` (linha 186): padrão silencioso para árvore sem dado, contra RNF-06.
- `orderedSeasons` (linhas 105 a 107): ordena pela ordem do ano. Em `winter,spring`, o inverno vira a última estação. Em `spring,winter`, a primavera vira a primeira.
- `toRow` (linha 276): `harvestDay = dia + growthDays`, sem estação. Testes fixam 30 em `service/plantings.test.ts` (linhas 183 e 184) e em `runtime/calendar.test.ts` (linhas 57 a 59).
- `types/calendar.ts` (linhas 34 a 53): `PlantingRow` não tem estação de colheita, rebrotas nem lucro.
- `ui/CalendarScreen.tsx`: duas listas, "Ainda pode plantar" e "Não amadurece a tempo". O bloqueio é um alerta dentro do cartão. Não há caixa de bloqueio.
- `ui/item-sheet.tsx` e `ItemSheet` (`types/catalog.ts`, linhas 318 a 334): sem bloco de plantio.

Catálogo (`catalog/catalog.json`, mvp-0.8.0, conferido por script em 28/12/2026):

- 89 fatos: 55 de terra, 12 de planta frutífera, 7 de árvore frutífera e 15 oceânicos.
- `growthDays` informado em 89 de 89. `regrows` nulo em 0. Toda rebrota tem `regrowIntervalDays`. Preço básico informado em 89 de 89.
- Estações: 51 de terra com uma; 4 de terra com duas (Radish, Snowdrop, Hot pepper e Lily); 12 frutíferas com duas; 7 árvores com uma; 15 oceânicos com as quatro.
- Janela que cruza o fim do ano (`winter,spring`): Avocado, Lychee e Snake fruit (frutíferas) e Snowdrop (terra).
- Rank exigido: F 16, E 20, D 18, C 19, B 1; 15 sem rank, todos oceânicos. As 7 árvores exigem C.
- Ingestão (`scripts/ingest-mvp-catalog.mjs`): planta frutífera fixa 10 dias e rebrota 4 (linhas 454 a 461); árvore fixa 28 dias e rebrota 4 (linhas 475 a 482). São 19 fatos com valor fixo, não lido da ficha.

Defeitos confirmados:

1. Árvore: Durian, plantio na primavera dia 10. Hoje: "colhe no dia 38, dentro do dia 28". Correto: verão, dia 10. **Corrigido pela T-50.**
2. Inviável com dia bruto: Cauliflower, primavera dia 20, 10 dias. Hoje: "colhe no dia 30". Correto: verão, dia 2. **Corrigido pela T-50.**
3. Estufa e duas estações: 154 combinações de dia × estação dizem "dentro do dia 28" com colheita depois do dia 28. Árvore: 784 combinações (7 árvores × 4 estações × 28 dias). **Corrigido pela T-50.**
4. Inverno + primavera: 4 fatos mudam de veredito em 84 de 8.288 combinações (74 fatos × 4 estações × 28 dias). Avocado, inverno dia 20: hoje inviável, correto viável. Avocado, primavera dia 25: hoje viável, correto inviável. **Corrigido pela T-50.**
5. Rebrota nula: `factsFor` (linha 239) mostra "Não rebrota" para nulo. Hoje não ocorre (0 nulos), mas o tipo aceita `null`. **Corrigido pela T-50.**

## Decidido

Decisões da usuária em 28/12/2026:

- Cada estação tem 28 dias. "Dia 30" é defeito.
- Página: "Desbloqueado" acima. "Bloqueado" em caixa separada abaixo, dizendo o Town Rank que desbloqueia.
- Página focada em: item; dia da primeira colheita se plantar hoje; quantas vezes ainda rebrota se plantar hoje (nesta estação e nas próximas, se a planta não murchar); lucro mínimo.
- Árvore frutífera nunca morre: mostrar só a cada quantos dias produz.
- Lucro mínimo = valor de venda do básico × quantidade que deve render, com rebrotas, menos custo da semente. Árvore: lucro estimado em 1 ano inteiro.
- PM-04 (ranking e lucro) faz parte desta melhoria. Substitui CA-74.
- Ficha: estações de plantio e de produção, tempo até a primeira colheita, tempo até as próximas (se houver) e tipo.

Interpretação a confirmar: a página deixa de mostrar tipo, estações e preço por qualidade. Esses fatos vão para a ficha (C). Isso muda CA-64.

## Proposta

### (a) Dia, estação e ano

Ordem das estações: primavera 0, verão 1, outono 2, inverno 3. Dia de 1 a 28.

1. Posição do plantio no ano: `P = 28 × índice + dia` (de 1 a 112).
2. Posição da colheita: `H = P + N`, com N dias até a primeira colheita.
3. Converter H: estação = `((H − 1) ÷ 28) mod 4`; dia = `((H − 1) mod 28) + 1`; anos a somar = `(H − 1) ÷ 112`, com divisão inteira.
4. Janela: começa na estação sem antecessora na lista, no ciclo do ano (`winter,spring` começa no inverno). Tem 28 dias por estação.
5. Terra e planta frutífera: viável quando `28 × ((índice − início) mod 4) + dia + N ≤ 28 × número de estações`.
6. Árvore: amadurece em `P + N`, com N da fonte (28 no catálogo). Não morre. Frutifica só na estação dela. Para árvore, o dia calculado é o de amadurecer, não o de colheita; a primeira fruta fica para B.
7. Estufa e oceano: a regra de morte não se aplica. Ver P-CAL.2 e P-CAL.3.

Exemplos (conferidos por script e à mão):

- Primavera dia 10 + 20 dias: H = 30, **verão, dia 2**.
- Primavera dia 20 + 10 (Cauliflower): H = 30, verão, dia 2. Inviável: janela de 28 dias.
- Inverno dia 28 + 1: P = 112 e H = 113, **primavera, dia 1, ano seguinte**.
- Avocado (inverno e primavera, 10 dias), inverno dia 20: P = 104 e H = 114, **primavera, dia 2, ano seguinte**. Na janela de 56 dias, a colheita cai no dia 30. Viável.
- Avocado, primavera dia 25: na janela, 28 + 25 + 10 = 63 > 56. Inviável. A planta morre no fim da primavera; a colheita cairia em verão, dia 7.
- Snowdrop (primavera e inverno, 12 dias), inverno dia 20: P = 104 e H = 116, **primavera, dia 4, ano seguinte**. Viável. Hoje sai inviável.
- Durian (árvore, primavera, 28 dias), primavera dia 10: H = 38, **amadurece no verão, dia 10**. Como árvore só frutifica na estação dela, a frase "Fora da estação dela, a árvore não frutifica." aparece porque ela amadurece fora da primavera. Se plantada no inverno dia 10, amadurece na primavera, dia 10, ano seguinte, e a frase não aparece.

Motivo proposto: "Plantio na Primavera, dia 10, com 20 dias: colhe no Verão, dia 2." Se passar da janela, acrescenta que a planta morre antes da colheita. Nome de estação vem do catálogo, com preposição pelo id (na Primavera; no Verão, no Outono, no Inverno).

### (a) Rebrotas restantes

Seja `H1` a primeira colheita dentro da janela, `I` o intervalo e `L` o fim da janela (28 dias por estação). Se `H1 > L`, a planta é inviável e não há rebrota. Senão, rebrotas = `(L − H1) ÷ I`, com divisão inteira. As colheitas caem em `H1 + k × I`, para k de 1 a rebrotas.

- **Terra de uma estação (L = 28).** Tomate, verão, N = 10, I = 4, plantio no dia 5: H1 = verão 15. `(28 − 15) ÷ 4 = 3`. Colheitas: verão 15, 19, 23 e 27. **Três rebrotas.**
- **Terra ou planta frutífera de duas estações (L = 56).** Avocado, inverno dia 20, I = 4: H1 = 30 na janela (primavera 2). `(56 − 30) ÷ 4 = 6`. Colheitas: primavera 2, 6, 10, 14, 18, 22 e 26. **Seis rebrotas.** Morre no fim da primavera, salvo na estufa.
- **Dentro da estação, sem rebrota.** Soybean, primavera, N = 7, I = 4, plantio no dia 20: H1 = 27. `(28 − 27) ÷ 4 = 0`. O cartão mostra "rebrota a cada 4 dias; nesta estação, nenhuma vez".
- **Árvore.** Não morre, então não há contagem. Mostra só "produz a cada I dias".
- **Estufa e oceano.** Horizonte não definido (P-CAL.2 e P-CAL.3). Mostra "rebrota a cada I dias", sem contagem.

### (b) Lucro mínimo

`lucro mínimo = preço básico × rendimento × colheitas − custo da semente`

- Preço básico: `itemPrices`, qualidade basic. Sem Crop Price.
- Colheitas: 1 + rebrotas, pela regra acima.
- Rendimento e custo da semente: não estão no catálogo. Sem valor, o lucro mostra "não informado" com o motivo ("falta rendimento" ou "falta custo da semente"). Nunca 0.
- Horizonte (proposta):
  - terra de uma estação e planta frutífera: a janela;
  - árvore: uma estação de fruta inteira, 28 ÷ 4 = 7 colheitas, com a árvore madura (P-CAL.1);
  - estufa e oceano: "por 1 colheita", rotulado, até P-CAL.2 e P-CAL.3.
- O lucro é total, não por dia. Não é recomendação.

Exemplos. Preço, dias e colheitas vêm do catálogo e das regras. Rendimento e custo são **inventados**:

- Tomate (preço básico 34), verão dia 5, 4 colheitas. Rendimento 1 e custo 10, inventados: 34 × 1 × 4 − 10 = **126**.
- Avocado (preço básico 59), inverno dia 20, 7 colheitas. Rendimento 1 e custo 20, inventados: 59 × 1 × 7 − 20 = **393**.
- Durian (preço básico 155), árvore, 7 colheitas pela proposta. Rendimento 1 e custo 50, inventados: 155 × 1 × 7 − 50 = **1.035**. Pela alternativa de 112 dias a partir do plantio, plantio no dia 10 daria 3 colheitas: 155 × 3 − 50 = **415**.

Destino das inviáveis (proposta):

Hoje, "Não amadurece a tempo" junta dois motivos. Na primavera dia 20, sem árvores e oceânicos, há 67 plantas: 14 viáveis, 8 não amadurecem e 45 estão fora da estação. Proposta:

- **Ainda pode plantar:** desbloqueadas e viáveis. Ordem em P-CAL.4.
- **Não amadurece a tempo nesta estação:** recolhido por padrão.
- **Fora desta estação:** recolhido por padrão.
- **Bloqueados:** todo rank acima do jogador, no fim da página, recolhido. Mostra "Desbloqueia no Town Rank X". Rank tem precedência: semente bloqueada aparece só aqui, mesmo fora de estação.

Com Town Rank F, na primavera dia 20: das 14 plantas viáveis, 9 vão para Bloqueados e 5 ficam em Ainda pode plantar (Carrot, Daisy, Peony, Potato e Turnip). Bloqueados tem 58 itens no rank F, 38 no E, 20 no D, 1 no C e 0 no B.

Toque no cartão abre a ficha do item (nova origem: Calendário).

Esboço em texto:

```text
DESKTOP (cartões em 3 colunas)

Calendário
Dia 20 · Primavera · Ano 1 · Town Rank F                        [Editar data]

Ainda pode plantar (5)
┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
│ [ícone] Turnip       │ │ [ícone] Daisy        │ │ [ícone] Potato       │
│ Colhe: primavera 24  │ │ Colhe: primavera 24  │ │ Colhe: primavera 25  │
│ Não rebrota          │ │ Não rebrota          │ │ Não rebrota          │
│ Lucro: não informado │ │ Lucro: não informado │ │ Lucro: não informado │
└──────────────────────┘ └──────────────────────┘ └──────────────────────┘

Não amadurece a tempo nesta estação (8)                             [mostrar]
Fora desta estação (45)                                             [mostrar]
Bloqueados (58)                                                     [mostrar]

CELULAR (até 600 px)

Calendário
Dia 20 · Primavera · Ano 1 · Rank F                        [Editar data]
Ainda pode plantar (5)
  [ícone] Turnip · Colhe: primavera 24 · Não rebrota · Lucro: não informado
  [ícone] Daisy  · Colhe: primavera 24 · Não rebrota · Lucro: não informado
Não amadurece a tempo nesta estação (8)                                ▸
Fora desta estação (45)                                                ▸
Bloqueados (58)                                                        ▸
```

### (c) Ficha de colheita

Bloco "Colheita" na ficha, só para item com fato de plantio:

- **Tipo:** Planta comum (terra), Planta frutífera, Árvore frutífera ou Cultura oceânica. Oceânica entra porque a fonte tem 15 fatos. "Planta comum" é texto de interface, não nome do jogo.
- **Estações de plantio:** na ordem do ciclo. Oceânica mostra "todas".
- **Estações de produção:** "não informado na fonte" até a captura separar (P-CAL.5).
- **Primeira colheita:** "N dias" ou "não informado na fonte".
- **Próximas colheitas:** "a cada I dias", "não rebrota" ou "não informado na fonte". Árvore: "a cada 4 dias (a conferir)".

## Requisitos

(a)

- RF-CAL.1: converter o plantio em estação, dia e anos a somar, com a regra de Proposta (a), inclusive janela que cruza o fim do ano. A janela começa na estação sem antecessora na lista, não na ordem do ano.
- RF-CAL.2: o motivo mostra estação e dia de colheita. "dentro do dia 28" e "passa do dia 28" saem. Exceção: cultura fora da estação, sem estufa, não tem dia de colheita (`harvest` nulo), porque não pode ser plantada; estufa, oceano e árvore mantêm o dia.
- RF-CAL.3: árvore não usa 28 como padrão. Rebrota nula mostra "não informado na fonte", nunca "Não rebrota". Sem dado de crescimento, a árvore mostra "não informado na fonte" e não é viável.
- RF-CAL.4: `harvestDay` sai de `PlantingRow` e vira estação, dia e anos a somar. Os testes mudam, com o delta declarado.

(b)

- RF-CAL.5: a página mostra, nesta ordem: Ainda pode plantar, Não amadurece a tempo nesta estação, Fora desta estação e Bloqueados.
- RF-CAL.6: cada cartão mostra item, primeira colheita, rebrotas restantes e lucro mínimo. Árvore mostra só o intervalo de produção.
- RF-CAL.7: semente com rank acima do jogador aparece só em Bloqueados, com o rank que desbloqueia.
- RF-CAL.8: o lucro segue a fórmula. Falta de dado mostra "não informado" com o motivo. Nunca 0.
- RF-CAL.9: a página não diz qual cultura plantar nem calcula lucro por dia. A ordem é P-CAL.4.
- RF-CAL.10: a página lê a data e os desbloqueios do estado pessoal. A UI não calcula; o Service calcula e o Runtime repassa.

(c)

- RF-CAL.11: a ficha ganha o bloco Colheita (tipo, estações de plantio e de produção, primeira colheita em dias, próximas colheitas), vindo do Service.
- RF-CAL.12: o bloco não mostra dia de colheita.

## Critérios de aceite

(a)

- CA-CAL.1: primavera dia 10 + 20 dias mostra "colhe no verão, dia 2". Nenhum texto mostra "dia 30" nem "dentro do dia 28" quando a colheita passa do dia 28.
- CA-CAL.2: Durian, primavera dia 10, mostra "verão, dia 10". O motivo não diz "dentro do dia 28".
- CA-CAL.3: Avocado, inverno dia 20, aparece viável com colheita "primavera, dia 2". Avocado, primavera dia 25, aparece inviável, com motivo de morte antes da colheita.
- CA-CAL.4: Snowdrop, inverno dia 20, aparece viável com colheita "primavera, dia 4".
- CA-CAL.5: fixture com `regrows: null` mostra "não informado na fonte", e árvore com `growthDays: null` não usa 28 nem é viável.
- CA-CAL.6: no catálogo mvp-0.8.0, o veredito muda em 84 de 8.288 combinações, todas em Avocado, Lychee, Snake fruit e Snowdrop.

(b)

- CA-CAL.7: rank F, primavera dia 20: Ainda pode plantar mostra Carrot, Daisy, Peony, Potato e Turnip. Soybean aparece em Bloqueados com "Desbloqueia no Town Rank E".
- CA-CAL.8: Tomate, verão dia 5, mostra "Colhe: verão, dia 15", "Rebrota: 3 vezes nesta estação" e lucro não informado.
- CA-CAL.9: Avocado, inverno dia 20, mostra "Colhe: primavera, dia 2" e "Rebrota: 6 vezes até o fim da primavera".
- CA-CAL.10: fixture com rendimento 1 e custo 10 faz Tomate (básico 34) mostrar lucro 126. Sem custo, mostra "não informado: falta custo da semente".
- CA-CAL.11: Durian mostra "Produz a cada 4 dias" e nenhuma contagem de rebrota.
- CA-CAL.12: estufa e oceano mostram "por 1 colheita", rotulado, até P-CAL.2 e P-CAL.3 serem respondidas. Nenhum cartão mostra lucro 0 quando falta dado.

(c)

- CA-CAL.13: ficha de Tomate mostra Planta comum, plantio verão, produção não informado na fonte, primeira colheita 10 dias e próximas a cada 4 dias.
- CA-CAL.14: ficha de Turnip mostra "não rebrota". Ficha de Durian mostra Árvore frutífera, primeira colheita 28 dias e "a cada 4 dias (a conferir)".
- CA-CAL.15: item sem fato de plantio não mostra o bloco Colheita.
- CA-CAL.16: os testes de `plantings.test.ts` (linhas 180 a 184) e `calendar.test.ts` (linhas 57 a 59) trocam o 30 pelo dia e estação de colheita, com o delta no pull request.
- CA-CAL.17: quando B for entregue, PRD troca CA-74 por este módulo, e `domain.md` deixa de dizer que o calendário não calcula lucro.

## Dados necessários

| Dado | No catálogo hoje | Captura local ou scrape | Entrega |
|---|---|---|---|
| Preço básico | 89 de 89 | Já existe | B |
| Dias até a primeira colheita | 89 de 89; 19 fixos (12 frutíferas com 10 e 7 árvores com 28) | Ficha (`growth`) e tabelas; conferir os 19 | A, B, C |
| Rebrota e intervalo | `regrows` nunca nulo; intervalo em todas as 46 rebrotas; 19 fixos com intervalo 4 | Ficha (`regrowth`), prosa e tabelas | A, B, C |
| Estações de plantio | Lista única | Ficha e tabelas | A, C |
| Estações de produção | Não existe | Só se a fonte publicar; não inferir | C |
| Rendimento por colheita | Não existe | Prosa (Banana: duas por colheita), não normalizado; `yieldPerHarvest` proposto | B |
| Custo da semente | Não existe | `seed_price` nas 89 fichas; `seedCost` proposto | B |
| Town Rank | 74 com rank; 15 oceânicos sem | Tabela e ficha | B |

## Camadas e estado pessoal

- **Types:** `PlantingFact` ganha rendimento e custo com status. `PlantingRow` ganha colheita (estação, dia, anos), rebrotas e lucro, cada um nulo quando faltar dado. `SeasonId` vem da refatoração (RF-REF.2).
- **Config:** 28 dias e 112 dias ficam em `service/calendar.ts`, junto de `CALENDAR_SEASONS`, que já guardava a ordem das estações. O horizonte da árvore vem de `growthDays` da fonte, sem constante. Não foi criado módulo em `config/`.
- **Repository:** `catalog-load.ts` lê rendimento e custo com status. Nulo não vira zero.
- **Service:** regra de dia, janela, rebrota e lucro. A ficha de colheita vem por `getItem`.
- **Runtime:** `listPlantings` e `getItem` só repassam.
- **UI:** `CalendarScreen` nova e bloco Colheita em `item-sheet`.
- **Estado pessoal:** nenhum campo novo. Lê dia, estação, ano, rank, estufa e fazenda submarina já gravados. Não lê save.

## Dependências

- A não depende de nada e deve sair antes de B e C.
- B depende de A, de rendimento e custo (scrape prévio; P-SCR2 sobre rendimento) e dos tipos da refatoração (RF-REF.2 e RF-REF.10). Sem rendimento, o lucro sai "não informado" e a página segue.
- C depende de A só para o texto do dia. Tempo e tipo já existem.
- A UI de B pode usar Tailwind e shadcn/ui quando a base estiver pronta (`../engineering/tailwind-shadcn.md`).
- PM-05 (leitura de save): quando existir, a data pode vir do save. Não bloqueia.
- Ao entregar B, atualizar PRD (CA-74, RF-11 e CA-64), `domain.md` e `interface.md` (Calendário e ficha).

## Perguntas abertas

- **P-CAL.1 — Árvore: janela do lucro.** B1: 112 dias a partir do plantio. B2: uma estação de fruta inteira, com a árvore madura. Recomendação: B2 (7 colheitas), porque não depende do dia do plantio. Pela B1, plantar no dia 1 da primavera daria zero colheitas.
- **P-CAL.2 — Estufa e estação.** Com estufa, plantar fora da estação dela é viável? Hoje sim (linhas 207 a 212). Recomendação: confirmar na página Greenhouse durante a captura; até lá, manter o veredito atual, marcado como a confirmar.
- **P-CAL.3 — Estufa e oceano: horizonte.** Recomendação: lucro "por 1 colheita", rotulado, até a fonte confirmar a regra.
- **P-CAL.4 — Ordem de Ainda pode plantar.** A decisão cita ranking no PM-04; `interface.md` e a CA-74 dizem que a lista não ordena por lucro. Recomendação: lucro mínimo do maior para o menor, "não informado" no fim, empate por nome.
- **P-CAL.5 — Estações de produção sem dado separado.** Recomendação: "não informado na fonte" até a captura separar, sem copiar o plantio.
