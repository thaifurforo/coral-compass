# Spec técnica — US-04 Calendário de plantio

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

O calendário mostra fatos. A regra D+N e as exceções de estação, estufa, árvore e oceano ficam no Service.

## Solução

`setCalendar` valida a entrada. `listPlantings` separa viável e inviável, com motivo em texto. Rank abaixo do exigido marca a semente como bloqueada e não a remove.

## Tarefas

### T-11 — Data e listas de plantio
**Descrição:** Formulário de data e desbloqueios, recusa de dia inválido, e as duas listas com fatos, motivo e ícone.
**Critérios de aceite relacionados:** CA-55 a CA-75, KPI-04
**Where:** `src/service`, `src/ui`
**Done when:** dia 29 mostra “Dia precisa ser um inteiro de 1 a 28.” e mantém o dia anterior; no dia 20, a cultura de 4 dias do semente aparece como viável e a de 10 dias como inviável; a lista não mostra lucro.
**Gate:** `npm test` e conferência com [mockup-calendario.png](../../assets/interface/mockup-calendario.png)
**Depends:** T-04, T-05, T-12
**Reuses:** estado pessoal e resolução de nome
**Parallel:** sim, com T-09, depois de T-12
**Branch:** `cursor/t-11-calendario-dba7`
**Tamanho:** G

## Impactos

O semente precisa das duas culturas de exemplo. A ampliação do catálogo entra em T-15.

## Referências

- User story: `./user-story.md`
- PRD: [PRD.md](../../PRD.md)
