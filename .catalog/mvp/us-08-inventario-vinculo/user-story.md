# US-08 — Busca no inventário e vínculo com as fichas

**Agrupamento:** MVP
**Status:** Pendente
**Requisitos:** RF-01, RF-07, RF-08

## História

Como jogadora em partida,
quero achar um item no inventário e ver o estoque na ficha e na receita,
para não percorrer o catálogo inteiro e para ajustar a quantidade sem sair da consulta.

## Critérios de aceite

- **CA-104 e CA-105:** busca do inventário pelo nome, lista completa com campo vazio, estado vazio sem resultado, utensílios fora do filtro.
- **CA-106:** o item do inventário abre a ficha desse item, e o voltar respeita a origem.
- **CA-100:** a ficha do item mostra e edita a quantidade em estoque.
- **CA-101 a CA-103:** a ficha da receita mostra e edita o estoque do ingrediente específico e do item produzido, soma o grupo e abre a ficha do item.

## Fora do escopo

O Inventário limitado ao estoque já é entrega desta linha. A busca à parte para adicionar itens fora do estoque é uma proposta futura registrada no [roadmap](../../roadmap.md).

A US-07 já está em `main`. A T-23 ajusta a busca da T-21 ao contrato desta story.

## Referências

- Agrupamento: `../mvp.md`
- Spec técnica: `./tech-spec.md`
- Mockups: [mockup-inventario.png](../../assets/interface/mockup-inventario.png), [mockup-ficha.png](../../assets/interface/mockup-ficha.png), [mockup-receita.png](../../assets/interface/mockup-receita.png)
