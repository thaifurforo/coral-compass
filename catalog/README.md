# Catálogo semente

Versão: `seed-0.1.1`

A ingestão leu `coralisland.wiki` em 2026-12-26, no Chrome real desta sessão. A wiki Fandom permanece como fonte pedida e como conferência. Os fatos do semente saíram das páginas de `coralisland.wiki` citadas no JSON. O ícone publicado é o arquivo do jogo servido por essa wiki, gravado em `catalog/icons/`.

## Validação na wiki

Os números e as regras abaixo foram lidos em `coralisland.wiki` e conferidos com o semente:

- Turnip: preços 40 / 46 / 52 / 60 / 80, crescimento de 4 dias, primavera, Town Rank F, 1 unidade de qualquer qualidade no Spring Sesajen
- Cauliflower: preços 175 / 201 / 228 / 263 / 350, crescimento de 10 dias, primavera, Town Rank F
- Shrimp: preços 35 / 40 / 46 / 53 / 70, peixe de qualquer estação, membro de Any fish
- Sake: preços 460 / 530 / 600 / 690 / 920
- Fish soup: preços 260 / 299 / 325 / 390 / 520, receita com Sake, Any fish e Any vegetable, utensílio Pot, rendimento 2
- Utensílios da página Cooking: Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan
- Crop: Turnip e Cauliflower batem com as fichas de plantio
- Vegetable: Turnip e Cauliflower entram no grupo Any vegetable
- Produce Quality: as cinco qualidades são Basic, Bronze, Silver, Gold e Osmium

Nenhum preço, tempo de crescimento ou ingrediente do semente divergiu de `coralisland.wiki` nesta leitura.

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
- Iron Skewer. A página Cooking de `coralisland.wiki` lista só os 9 utensílios de partida, e não existe página desse item nessa wiki.
- Os outros requisitos de Spring Sesajen: Carrot, Daisy, Wasabi e Morel. A ficha do Turnip já registra a oferta. Os demais itens entram na ampliação.
- Crop Price e Fish Price. O preço publicado é o preço base da wiki, sem o bônus de habilidade.
- Cobertura completa de itens, receitas, museu, templo e plantio. Isso é T-15.

## Divergências

- A tabela de preço do item chama a primeira qualidade de Base. A página Produce Quality, o PRD e o domínio usam Basic. O semente guarda o id `basic` e registra o rótulo Base da ficha.
- A página Cooking da Fandom inclui Iron Skewer. `coralisland.wiki` e a lista de partida do PRD têm 9 utensílios. A validação manteve os 9.

## Como validar

```bash
node --test scripts/validate-seed.test.mjs
```
