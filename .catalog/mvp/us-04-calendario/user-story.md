# US-04 — Calendário de plantio

**Agrupamento:** MVP
**Status:** Pendente
**Requisitos:** RF-10, RF-11

## História

Como jogadora em sessão curta de plantio,
quero informar a data e ver o que ainda pode ser plantado,
para não plantar cultura que não amadurece antes da virada.

## Critérios de aceite

- **CA-55 a CA-61:** dia de 1 a 28, estação, ano, Classificação da Cidade, estufa e fazenda subaquática. Valor fora da faixa é recusado e o último válido permanece.
- **CA-62 a CA-75:** fatos de plantio, cultura oceânica só com a fazenda liberada, regra D+N, estufa, árvore, planta frutífera, separação do que não amadurece e ausência de lucro.
- **KPI-04:** no dia 20, cultura de 10 dias exclusiva da estação é inviável, e cultura de 4 dias da mesma estação é viável.
- Sem data válida, o calendário pede a data e não lista plantio.
- Cada linha mostra o ícone da cultura devolvido pelo catálogo.

## Fora do escopo

Ranking de lucro, fertilizante, corvo e cultura gigante.

## Referências

- Agrupamento: `../mvp.md`
- Spec técnica: `./tech-spec.md`
- Mockup: [mockup-calendario.png](../../assets/interface/mockup-calendario.png)
