# Resumo

Descreva, em poucas linhas, o objetivo deste pull request e o problema que ele resolve.

## O que foi implementado

- Liste as mudanças principais, agrupadas por área ou comportamento.
- Use português do Brasil, com acentuação correta.
- Vincule a issue com `Closes`, `Fixes` ou `Resolves`. Exemplo: Closes #72
- A issue fechada já está no Project Coral Compass e com milestone. O pull request não entra no Project e não recebe milestone.
- O nome da branch precisa seguir `{tipo}/{numero-da-issue}-{slug}`. Exemplo: `release/72-git-flow-releases`

## Critérios de aceite atendidos

- [ ] Relacione os critérios verificáveis que este pull request conclui.
- [ ] Inclua apenas itens que podem ser confirmados por teste, inspeção ou comportamento observável.

## Como testar — Engenharia

```bash
npm run lint
npm run typecheck
npm test
```

## Como testar — QA

1. Descreva o fluxo de validação manual.
2. Cite o comportamento esperado.
3. Inclua as telas ou arquivos relevantes quando necessário.

## Evidências

- Liste os comandos executados e o resultado observado.
- Se houver limitação do ambiente, deixe isso explícito.

## Fora do escopo

- Registre apenas o que este pull request não entrega.

## Checklist

- [ ] A descrição está em português do Brasil com grafia correta.
- [ ] O pull request referencia a issue correta com `Closes`, `Fixes` ou `Resolves`.
- [ ] A issue fechada está no Project Coral Compass e tem milestone.
- [ ] A branch segue `{tipo}/{numero-da-issue}-{slug}` e o número coincide com a issue fechada.
- [ ] Há exatamente uma label de tipo igual ao prefixo da branch.
- [ ] Há exatamente uma label de impacto `release:patch`, `release:minor` ou `release:major` quando a base é `main`.
- [ ] A validação foi registrada antes do merge.
- [ ] Nenhum secret ou dado pessoal foi exposto.
