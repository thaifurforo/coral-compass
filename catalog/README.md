# Catálogo semente

Versão: `seed-0.1.0`

A ingestão leu a wiki Fandom de Coral Island em 2026-12-26. A wiki `coralisland.wiki` recusou a leitura automática nesta sessão. Os fatos abaixo saíram das páginas Fandom citadas no JSON. O ícone publicado é o arquivo do jogo servido por essa wiki, gravado em `catalog/icons/`.

## O que entrou

- Utensílios de partida: Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan
- Turnip, com preço por qualidade, plantio de 4 dias na primavera, Town Rank F e uso no grupo Any vegetable
- Cauliflower, cultura de 10 dias da mesma estação, para o exemplo do dia 20
- Shrimp, peixe doável no museu e membro de Any fish
- Sake, ingrediente de Fish soup
- Fish soup, com Sake, Any fish, Any vegetable, Pot e rendimento 2
- Oferta Spring Sesajen no Crop altar, com o requisito de 1 Turnip
- Qualidades Basic, Bronze, Silver, Gold e Osmium, estação Spring e Town Rank F

## O que ficou de fora

- Nome em pt-BR confirmado. Não houve leitura do texto do jogo nesta ingestão. Todo termo do semente está `unconfirmed`, sem tradução inventada.
- Iron Skewer. A página Cooking da Fandom lista esse utensílio além dos 9 de partida. Ele só entra se a validação confirmar que ainda existe no jogo.
- Os outros requisitos de Spring Sesajen: Carrot, Daisy, Wasabi e Morel. A ficha do Turnip já registra a oferta. Os demais itens entram na ampliação.
- Crop Price e Fish Price. O preço publicado é o preço base da wiki, sem o bônus de habilidade.
- Cobertura completa de itens, receitas, museu, templo e plantio. Isso é T-15.

## Divergências

- A wiki chama a primeira qualidade de Base. O PRD e o domínio usam Basic. O semente guarda o id `basic` e registra o rótulo Base da fonte.
- A página Cooking da Fandom inclui Iron Skewer. A lista de partida do PRD tem 9 utensílios.

## Como validar

```bash
node --test scripts/validate-seed.test.mjs
```
