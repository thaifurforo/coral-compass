# Spec técnica — US-03 Receitas e inventário

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

A prontidão depende do inventário e dos utensílios. A classificação fica no Service. A tela só mostra as três listas e o que falta.

## Solução

`listInventory`, `listUtensils`, `setInventoryQuantity`, `setUtensilOwned`, `searchRecipes`, `getRecipe` e `listRecipeReadiness`.

Quase pronta: faltam no máximo 2 ingredientes distintos, ou falta só o utensílio. Três ou mais ingredientes distintos faltando é bloqueada.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| Uma quantidade por item | Inventário por qualidade | PRD do MVP |
| Grupo genérico somando estoque dos membros | Exigir um item fixo | RF-09 |

## Tarefas

### T-09 — Inventário e utensílios
**Descrição:** Listar itens e utensílios com nome e ícone. Gravar quantidade e posse. Recusar quantidade que não seja inteiro maior ou igual a zero.
**Critérios de aceite relacionados:** CA-41 a CA-46
**Where:** `src/service`, `src/repository`, `src/ui`
**Done when:** quantidade 0 tira o item do estoque, os 9 utensílios do semente aparecem, e o estado continua depois de recarregar.
**Gate:** `npm test` e conferência com [mockup-inventario.png](../../assets/interface/mockup-inventario.png)
**Depends:** T-04, T-05, T-12
**Reuses:** resolução de nome e ícone
**Parallel:** sim, com T-11, depois de T-12
**Branch:** `cursor/t-09-inventario-dba7`
**Tamanho:** M

### T-10 — Receitas, ficha e prontidão
**Descrição:** Buscar receita, abrir a ficha e classificar prontas, quase prontas e bloqueadas, com o que falta.
**Critérios de aceite relacionados:** CA-35 a CA-40, CA-47 a CA-54, KPI-03
**Where:** `src/service`, `src/ui`
**Done when:** Fish soup mostra Sake, Any fish, Any vegetable, Pot e rendimento 2; com Shrimp no estoque e Pot marcado, Any fish pode ser cumprido; mudar o inventário muda a lista.
**Gate:** `npm test` e conferência com os mockups de receitas e da ficha da receita
**Depends:** T-09
**Reuses:** inventário e utensílios
**Parallel:** não
**Branch:** `cursor/t-10-receitas-dba7`
**Tamanho:** G

## Impactos

A classificação lê o estado pessoal e não grava o catálogo.

## Referências

- User story: `./user-story.md`
- Domínio: [domain.md](../../domain.md)
