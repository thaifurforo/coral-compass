# Spec técnica — US-02 Busca e ficha do item

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

A busca e a ficha são a consulta principal. Preço, nome e ícone saem do Service. A UI não calcula e não monta caminho de ícone.

## Solução

`searchItems` e `getItem` devolvem nome de exibição, aviso de pt-BR, referência de ícone, preço, usos, museu, ofertas e preferência. Dado ausente vem como não informado na fonte.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| Busca nos dois nomes, qualquer idioma de tela | Buscar só no idioma atual | RF-01 |
| Cálculo de preço no Service | Calcular na ficha | ADR-05 |
| Marcação de museu e oferta no estado pessoal | Guardar no catálogo | O catálogo não muda com o progresso |

## Tarefas

### T-04 — Resolver nome e ícone
**Descrição:** Implementar `DisplayName` e `GameIcon`. Em pt-BR, usar o texto confirmado do jogo. Sem confirmação, devolver o inglês e o aviso. Ícone ausente devolve `missing`.
**Critérios de aceite relacionados:** CA-86, CA-90, ADR-07
**Where:** `src/service`
**Done when:** testes cobrem nome confirmado, fallback e ícone `missing`.
**Gate:** `npm test`
**Depends:** T-03
**Reuses:** catálogo semente
**Parallel:** não
**Branch:** `cursor/t-04-nome-icone-dba7`
**Tamanho:** M

### T-06 — Busca de item
**Descrição:** Busca a partir de duas letras, nos dois nomes. Resultado com ícone, nome, preferência e marca de museu quando couber. Estados vazio e sem resultado.
**Critérios de aceite relacionados:** CA-01, CA-02, CA-03, CA-04, CA-83, CA-22, CA-33
**Where:** `src/service`, `src/runtime`, `src/ui`
**Done when:** Turnip é encontrado por Turnip e pelo nome em pt-BR confirmado, trecho funciona, e busca sem resultado não abre outra ficha.
**Gate:** `npm test` e conferência com [mockup-busca.png](../../assets/interface/mockup-busca.png)
**Depends:** T-04, T-05
**Reuses:** casco da US-01
**Parallel:** não
**Branch:** `cursor/t-06-busca-dba7`
**Tamanho:** M

### T-07 — Ficha com preço e usos
**Descrição:** Mostrar preço, usos, uso artesanal, dado não informado e caminho até a receita. Exemplo de aceite: Basic 50 vira 58, 65, 75 e 100.
**Critérios de aceite relacionados:** CA-05 a CA-16
**Where:** `src/service`, `src/ui`
**Done when:** a ficha de Turnip mostra preço por qualidade e o uso em Fish soup pelo grupo Any vegetable, com ícones do catálogo.
**Gate:** `npm test` e conferência com [mockup-ficha.png](../../assets/interface/mockup-ficha.png)
**Depends:** T-06
**Reuses:** resolução de nome e ícone
**Parallel:** não
**Branch:** `cursor/t-07-ficha-dba7`
**Tamanho:** M

### T-08 — Museu, templo e preferência
**Descrição:** Marcar doação, concluir oferta e gravar preferência. As duas marcações são independentes.
**Critérios de aceite relacionados:** CA-17 a CA-34
**Where:** `src/service`, `src/repository`, `src/ui`
**Done when:** Turnip aparece fora do museu e na oferta Spring Sesajen; marcar uma coisa não marca a outra; a preferência aparece na busca.
**Gate:** `npm test`
**Depends:** T-07, T-12
**Reuses:** ficha
**Parallel:** não
**Branch:** `cursor/t-08-museu-templo-dba7`
**Tamanho:** M

## Impactos

Usa o estado pessoal. T-08 depende de T-12 para a marcação sobreviver ao recarregar. Não muda contrato.

## Referências

- User story: `./user-story.md`
- PRD: [PRD.md](../../PRD.md)
