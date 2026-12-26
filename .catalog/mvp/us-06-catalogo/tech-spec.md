# Spec técnica — US-06 Catálogo semente e ampliação

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

A ingestão acontece fora do aplicativo. O aplicativo só lê o catálogo publicado. O PRD pede validar um conjunto pequeno antes de ampliar.

## Solução

Catálogo JSON versionado, manifesto, fontes, termos, ícones e rastros de campo, no modelo de [domain.md](../../domain.md). A ingestão pode ser um script no repositório. O aplicativo não baixa a wiki.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| Semente validado antes da ampliação | Catálogo completo primeiro, ou só fixture | Decisão deste breakdown e mitigação do PRD |
| Ícone baixado na ingestão | UI montar o ícone | ADR-07 |

## Tarefas

### T-02 — Ingerir o catálogo semente
**Descrição:** Publicar o JSON semente, os arquivos de ícone e as fontes. Validar utensílios, Turnip, Fish soup e o texto do jogo em pt-BR antes de considerar o semente fechado.
**Critérios de aceite relacionados:** RNF-03, RNF-09, cobertura do semente desta epic
**Where:** `catalog/`, script de ingestão fora de `src/ui`
**Done when:** o manifesto tem versão; Turnip, Fish soup e os 9 utensílios estão no JSON; cada ícone informado tem arquivo e fonte; nome pt-BR confirmado aponta para fonte do jogo.
**Gate:** teste que lê o semente e falha se faltar fonte, versão ou arquivo de ícone informado
**Depends:** nenhuma
**Reuses:** modelo de domínio
**Parallel:** sim, com T-01
**Branch:** `cursor/t-02-catalogo-semente-dba7`
**Tamanho:** G

### T-15 — Ampliar o catálogo do MVP
**Descrição:** Depois do semente validado nas telas, ampliar itens, receitas, museu, ofertas e plantio até a cobertura do PRD, com a mesma regra de fonte, nome e ícone.
**Critérios de aceite relacionados:** cobertura do catálogo, CA-45, RNF-06, RNF-09
**Where:** `catalog/`
**Done when:** a documentação do catálogo lista o que entrou e o que ficou de fora; item sem dado de cobertura não é publicado como completo; as telas continuam lendo o catálogo sem mudança de contrato.
**Gate:** o mesmo teste de fonte, versão e ícone, agora sobre o catálogo ampliado
**Depends:** T-02, T-07, T-10, T-11
**Reuses:** ingestão do semente
**Parallel:** não
**Branch:** `cursor/t-15-catalogo-mvp-dba7`
**Tamanho:** G

## Impactos

T-15 não muda contrato. Se a ampliação exigir campo novo, a arquitetura volta ao debate antes de seguir.

## Referências

- User story: `./user-story.md`
- PRD: [PRD.md](../../PRD.md)
