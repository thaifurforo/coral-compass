# US-02 — Busca e ficha do item

**Agrupamento:** MVP
**Status:** Pendente
**Requisitos:** RF-01, RF-02, RF-03, RF-04, RF-05, RF-06

## História

Como jogadora em partida,
quero buscar um item pelo nome do jogo e abrir a ficha,
para ver preço, uso, museu, templo e a preferência de vender ou manter.

## Critérios de aceite

- **CA-01 a CA-04 e CA-83:** busca por nome completo ou trecho, em inglês ou no pt-BR do jogo, sem diferenciar maiúsculas. Sem resultado, estado vazio. Selecionar abre a ficha escolhida.
- **CA-100:** a ficha mostra e edita a quantidade em estoque. O detalhe do vínculo está na US-08.
- **CA-05 a CA-10:** preço por qualidade, preço próprio da fonte, cálculo a partir do Basic, preço único, item que não pode ser vendido, sem Crop Price.
- **CA-11 a CA-16:** usos de cozinha e crafting, inclusive grupo, caminho até a receita, item sem uso e uso artesanal quando a fonte tiver o dado.
- **CA-17 a CA-22:** museu doável ou não, marcar e desmarcar, permanência e indicação na busca.
- **CA-23 a CA-29:** ofertas com altar, quantidade e qualidade, marcar e desmarcar, sem misturar museu e templo.
- **CA-30 a CA-34:** preferência vender, manter ou sem preferência, visível na ficha e na busca.
- Ícone de item, receita, grupo e utensílio vem da referência do catálogo. Ícone ausente não esconde o nome.
- Nome sem pt-BR confirmado aparece em inglês, com aviso.

## Fora do escopo

Classificar receitas pelo inventário e listar plantio. A ficha só abre a receita.

## Referências

- Agrupamento: `../mvp.md`
- Spec técnica: `./tech-spec.md`
- Mockups: [mockup-busca.png](../../assets/interface/mockup-busca.png), [mockup-ficha.png](../../assets/interface/mockup-ficha.png)
