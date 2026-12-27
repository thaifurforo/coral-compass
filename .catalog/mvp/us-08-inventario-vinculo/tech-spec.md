# Spec técnica — US-08 Busca no inventário e vínculo com as fichas

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

O catálogo ampliado deixa o inventário longo demais para percorrer. A consulta do item e da receita também precisa mostrar o estoque, sem a UI calcular quantidade.

## Solução

`listInventory` aceita `query`. Sem texto, devolve o catálogo. Com texto, filtra pelos dois nomes, a partir da primeira letra.

`getItem` e `getRecipe` leem o estado pessoal e devolvem quantidade. Grupo devolve a soma dos membros. A UI chama `setInventoryQuantity` e não lê o `localStorage`.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| Campo vazio lista o catálogo | Esconder a lista até buscar | No MVP a jogadora ainda registra quantidade de qualquer item |
| Filtro a partir da primeira letra | Exigir duas letras, como na aba Busca | A lista do inventário já está visível |
| Ficha do item como destino do inventário | Abrir a receita quando o item for produto | A ficha já lista os usos |
| Estoque somado no grupo | Editar um membro escolhido | O grupo não é um item |

## Tarefas

### T-22 — Contrato da busca e do vínculo
**Descrição:** Atualizar PRD, interface, arquitetura, breakdown, US-08 e o recorte pós-MVP. Sem código de tela.
**Critérios de aceite relacionados:** CA-100 a CA-106
**Where:** `.catalog/`
**Done when:** os documentos fecham busca do inventário, quantidade nas fichas e o recorte pós-MVP.
**Gate:** revisão dos documentos contra o recorte aprovado
**Depends:** T-21
**Reuses:** contrato atual de inventário, ficha e receita
**Parallel:** não
**Branch:** `cursor/t-22-contrato-inventario-dba7`
**Tamanho:** M

### T-23 — Busca no inventário
**Descrição:** Filtrar o inventário pelo nome. Campo vazio lista o catálogo. Sem resultado, estado vazio. Utensílios ficam de fora do filtro.
**Critérios de aceite relacionados:** CA-104, CA-105
**Where:** `src/service`, `src/runtime`, `src/ui`
**Done when:** Turnip aparece ao buscar Turnip ou o nome em pt-BR confirmado; busca sem resultado não inventa item; campo vazio ainda lista o catálogo.
**Gate:** `npm test` e conferência no navegador
**Depends:** T-22
**Reuses:** critério de nome da busca de item e a lista de inventário
**Parallel:** sim, com T-24, depois de T-22
**Branch:** `cursor/t-23-busca-inventario-dba7`
**Tamanho:** M

### T-24 — Vínculo entre inventário, ficha e receita
**Descrição:** Abrir a ficha do item a partir do inventário. Mostrar e editar quantidade na ficha do item e na ficha da receita. Grupo mostra estoque somado.
**Critérios de aceite relacionados:** CA-100 a CA-103, CA-106
**Where:** `src/service`, `src/runtime`, `src/ui`
**Done when:** o inventário abre a ficha; a ficha e a receita editam quantidade; Any fish mostra a soma; o voltar respeita a origem.
**Gate:** `npm test` e conferência no navegador em desktop e celular
**Depends:** T-22
**Reuses:** `setInventoryQuantity`, ficha do item e ficha da receita
**Parallel:** sim, com T-23, depois de T-22
**Branch:** `cursor/t-24-vinculo-fichas-dba7`
**Tamanho:** G

## Impactos

A ficha passa a gravar inventário. A classificação de receita continua lendo o mesmo estado. A T-21 já está em `main`; a T-23 substitui a busca de duas letras pelo contrato da US-08.

## Referências

- User story: `./user-story.md`
- PRD: [PRD.md](../../PRD.md)
- Interface: [interface.md](../../interface.md)
- Pós-MVP: [post-mvp.md](../../post-mvp.md)
