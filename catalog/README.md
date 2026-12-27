# Catálogo do MVP

Versão: `mvp-0.5.0`

A ingestão leu `coralisland.wiki` em 2026-12-26. A wiki Fandom permanece como conferência. O aplicativo não consulta a wiki em tempo de uso. O ícone publicado é o arquivo do jogo servido por essa wiki, gravado em `catalog/icons/`. Item, receita ou termo sem arquivo local fica com `iconStatus` `missing`.

Os nomes em pt-BR foram lidos no `Game.locres` da instalação local do jogo, nas pastas `en` e `pt-BR`. O cruzamento usa o inglês do catálogo e prefere `DT_InventoryItems` para item, receita, utensílio e máquina, e `SculptureQuality` para qualidade. Capitalização diferente da wiki casa com o texto do jogo. Quando a chave automática não era única, o nome publicado é o texto do jogo conferido na revisão. O dump da localização não entra no repositório.

## Critério de cobertura

Entram itens de consulta e crafting: recurso, minério, barra, kelp, espólio de consulta, máquina, produto de máquina e o que as receitas do menu Criação ou do processamento pedem. Artefato, fóssil, gema, peixe, inseto e criatura oceânica do museu publicados em `mvp-0.3.0` permanecem. Roupa, móvel, recado e cosmético ficam de fora, salvo quando uma receita publicada os pedir. Os produtos de decoração e armazenamento do menu Criação entram porque são produto dessa receita.

O recorte não publica os cerca de 4,7 mil nomes do inventário do jogo.

## Validação na wiki

Os fatos do semente continuam no catálogo:

- Turnip: preços 40 / 46 / 52 / 60 / 80, crescimento de 4 dias, primavera, Town Rank F
- Cauliflower: crescimento de 10 dias, primavera, Town Rank F
- Shrimp: membro de Any fish
- Fish soup: Sake, Any fish, Any vegetable, utensílio Pot, rendimento 2
- Utensílios da página Cooking: Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan
- Spring Sesajen: Turnip, Carrot, Daisy, Wasabi e Morel
- Bronze ore: preço base 5 na página do item

Nenhum desses fatos divergiu de `coralisland.wiki` nesta leitura.

## O que entrou

O catálogo publicado tem 1089 itens e 108 receitas do menu Criação.

- 886 itens já publicados em `mvp-0.3.0`
- recursos, minérios, barras, kelps e espólios que faltavam, inclusive Bronze ore, Coal, Scrap, Trash, Hardwood, Hay, Glass e Battery
- máquinas como item de inventário: as 9 artesanais já nomeadas, mais Dehydrator, Furnace, Kiln, Extractor, Recycling machine, Compost bin, Slime of replication, Slime of transmutation, Solar panel, Mushroom log, Seed maker e Yogurt machine
- produtos e ingredientes da lista Crafting de `coralisland.wiki`, inclusive cerca, baú, aspersor, fertilizante e armadilha
- produtos do Dehydrator lidos na Fandom, porque a página Artisan product e a página Dehydrator de `coralisland.wiki` não listam esses produtos
- insumos do Dehydrator que ainda não estavam no catálogo, como Bay scallop, Arame e Sea grapes
- 8 termos de Domínio: Farming, Ranching, Foraging, Mining, Diving, Catching, Fishing e Combat
- sementes de árvore que a receita Candied tree seed pede: Poplar seeds, Mahogany seeds e Mushroom tree seeds
- grupos Any flower, Any ore, Any tree seed, Any sea scavengeable e Any Dried Scavengeables
- 108 receitas do menu Criação, com rendimento, ingredientes e desbloqueio
- preço de venda só quando a página do item em `coralisland.wiki` informa o valor

O semente permanece: Turnip, Cauliflower, Shrimp, Sake, Fish soup e os 9 utensílios. No texto do jogo, esses nomes em pt-BR são Nabo, Couve-flor, Camarão, Saquê, Sopa de peixe, Conjunto de Temperos, Faca de Chef, Tigela de Cerâmica, Grelha, Liquidificador, Panela, Frigideira de ferro, Forno e Frigideira.

Chaves especiais do jogo: Sprinkler I e Sprinkler II usam `SprinklerI` e `SprinklerII`. Dehydrator não tem `_name` em `DT_InventoryItems`; o texto Desidratador veio de outro namespace, inclusive `CookingUtensils`. Hydro I, Hydro III e Vortexanator I, II e III também casaram pelo inglês do inventário.

## O que ficou de fora

- Nome em pt-BR sem tradução no `Game.locres`. Os termos publicados desta versão estão `confirmed` ou `game-shows-english`. Nenhum termo publicado permanece `unconfirmed`.
- Receitas de processamento. Esta versão publica as receitas do menu Criação; o processamento entra na task seguinte.
- Receita da Yogurt machine. A wiki preferida marca a máquina como removida; o item da máquina entra no catálogo.
- Receitas que a Fandom lista e a página Crafting de `coralisland.wiki` omite, inclusive espantalhos extras, Auto harvest, Seed maker e baús de DLC.
- Blue Point Oyster na lista de Ocean Forageable. O `Game.locres` não traz esse nome de inventário; o item não entra no grupo Any sea scavengeable.
- Produtos da Yogurt machine além de Goat yogurt. A wiki preferida marca a máquina como removida; o item da máquina entra no catálogo.
- Roupa, móvel, recado e cosmético que nenhuma receita publicada pede.
- Os demais nomes de `DT_InventoryItems` fora do recorte de consulta e crafting.
- Ícone sem arquivo próprio na wiki. Continuam `missing` os 18 ícones já ausentes em `mvp-0.3.0`, mais os produtos secos e chips do Dehydrator, Black sea urchin, Goat yogurt, Decoy, Glue trap, Shock trap, Slime trap e Spring trap. A Fandom reaproveita `Seafood_jerky.png` em vários produtos secos; esse arquivo não foi usado.
- Preço de venda ausente na fonte. Item sem preço na página da wiki fica sem preço publicado.
- Crop Price e Fish Price. O preço publicado é o preço base da wiki, sem o bônus de habilidade.

## Divergências

- A tabela de preço do item chama a primeira qualidade de Base. A página Produce Quality, o PRD e o domínio usam Basic. O catálogo guarda o id `basic` e registra o rótulo Base da ficha.
- A página Cooking da Fandom inclui Iron Skewer. `coralisland.wiki` e a lista de partida do PRD têm 9 utensílios. A validação manteve os 9.
- Kiln e Oven aparecem os dois como Forno no texto do jogo. O catálogo guarda o texto do jogo e registra a colisão; a busca precisa desempatar.
- A Fandom chama o produto do Dehydrator de Sea mushroom de Dried sea mushroom. O inventário do jogo mostra Sea mushroom chips. O catálogo publica Sea mushroom chips.
- A Fandom lista Green lipped mussel. O catálogo já tinha Green lip mussel e manteve esse nome.
- A página Crafting de `coralisland.wiki` omite Aging barrel na primeira tabela de máquinas artesanais. A página Artisan product lista Aging barrel; o item entra no catálogo.
- A página Dehydrator de `coralisland.wiki` é esboço e não lista produtos. A conferência na Fandom lista 42 produtos, inclusive Hay a partir de Fiber.
- A tabela Crafting de `coralisland.wiki` lista Bee house em Foraging level 3. A ficha do item e a Fandom listam Catching level 3. O catálogo guarda Catching level 3, o texto da ficha do item.
- A tabela Crafting omite Aging barrel. A ficha do item publica Hardwood × 25, Osmium bar × 2, Resin × 1 e Farming level 10.
- A tabela Crafting publica Scrap chest só com Stone × 30. A Fandom acrescenta Scrap × 20. O catálogo guarda a wiki preferida.
- A tabela Crafting publica Fertilizer III sem Osmium kelp. A Fandom inclui Osmium kelp × 1. O catálogo guarda a wiki preferida.
- A Fandom pede Any tree seed × 3 em Candied tree seed. A wiki preferida pede × 1.
- A tabela Crafting omite o rendimento quando ele é 1. Iscas e aromas mostram × 2. A Fandom confirma × 1 nos demais produtos da lista.
- Makeshift scarecrow na wiki preferida pede Scrap × 10 e Wood × 15 e inicia com o jogador. A Fandom pede Wood × 15 e Trash × 10 e Farming level 1.

## Como validar

```bash
node --test scripts/validate-seed.test.mjs scripts/map-game-ptbr.test.mjs
```

A ingestão dos itens de consulta e crafting fica em `scripts/ingest-consulta-crafting.mjs`, fora da interface. A ingestão das receitas do menu Criação fica em `scripts/ingest-criacao.mjs`. A leitura local do jogo fica em `scripts/extract-game-locres.py` e grava só em `.ingest/`. `scripts/apply-game-ptbr.mjs` aplica os nomes ao catálogo publicado. A extração pede o pak, a chave AES e a DLL Oodle da máquina; esses valores não entram no repositório.
