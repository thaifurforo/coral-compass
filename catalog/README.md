# Catálogo do MVP

Versão: `mvp-0.3.0`

A ingestão leu `coralisland.wiki` em 2026-12-26, no Chrome real desta sessão. A wiki Fandom permanece como conferência. O aplicativo não consulta a wiki em tempo de uso. O ícone publicado é o arquivo do jogo servido por essa wiki, gravado em `catalog/icons/`. Item, receita ou termo sem arquivo local fica com `iconStatus` `missing`.

Os nomes em pt-BR foram lidos no `Game.locres` da instalação local do jogo, nas pastas `en` e `pt-BR`. O cruzamento usa o inglês do catálogo e prefere `DT_InventoryItems` para item, receita, utensílio e máquina, e `SculptureQuality` para qualidade. Capitalização diferente da wiki casa com o texto do jogo. O dump da localização não entra no repositório.

## Validação na wiki

Os fatos do semente continuam no catálogo ampliado:

- Turnip: preços 40 / 46 / 52 / 60 / 80, crescimento de 4 dias, primavera, Town Rank F
- Cauliflower: crescimento de 10 dias, primavera, Town Rank F
- Shrimp: membro de Any fish
- Fish soup: Sake, Any fish, Any vegetable, utensílio Pot, rendimento 2
- Utensílios da página Cooking: Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan
- Spring Sesajen: Turnip, Carrot, Daisy, Wasabi e Morel

Nenhum desses fatos divergiu de `coralisland.wiki` nesta leitura.

## O que entrou

O catálogo publicado tem 886 itens, todos com pelo menos um dado de cobertura: preço de venda, uso em receita de cozinha, uso artesanal, doação de museu, oferta de templo ou plantio.

- 9 utensílios de partida, sem Iron Skewer
- 89 culturas com plantio: 55 de terra, 12 plantas frutíferas, 7 árvores frutíferas e 15 culturas oceânicas
- Plantas frutíferas: Avocado, Banana, Lychee, Plum, Rambutan, Snake fruit, Dragonfruit, Jackfruit, Papaya, Cocoa bean, Lemon e Pear
- Árvores frutíferas: Durian, Orange, Mango, Peach, Apple, Olive e Almond
- Culturas oceânicas: Bluebell blossom, Bluecole, Goldglow, Helixpur blossom, Labu, Marinethorn blossom, Marinip, Petalia, Pink coralcap, Red reefbud, Sea spud, Soka, Spring sealeaf, Sproutfruit e Twinshade sealeaf
- 340 itens doáveis no museu, lidos nas listas de Artifact, Fossil, Gem, Fish, Insect e Ocean Critters
- 106 receitas de cozinha da página Cooking, com utensílio e rendimento informado
- 19 grupos de ingrediente usados pelas receitas de cozinha, com 310 membros publicados
- 228 usos artesanais das seções Aging barrel, Bee house, Cheese press, Keg, Loom, Mason jar, Mayonnaise machine, Oil press e Tap
- 28 ofertas do Lake Temple, inclusive Master Slime, King Tan, Pandazen e Lady Lavanna, com 126 requisitos de item específico
- 1011 ícones informados com arquivo local
- Qualidades Basic, Bronze, Silver, Gold e Osmium, estações e Town Rank já usados pelas telas

O semente permanece: Turnip, Cauliflower, Shrimp, Sake, Fish soup e os 9 utensílios. No texto do jogo, esses nomes em pt-BR são Nabo, Couve-flor, Camarão, Saquê, Sopa de peixe, Conjunto de Temperos, Faca de Chef, Tigela de Cerâmica, Grelha, Liquidificador, Panela, Frigideira de ferro, Forno e Frigideira.

## O que ficou de fora

- Nome em pt-BR sem chave única no `Game.locres`. 954 termos estão `confirmed`. 69 termos estão `game-shows-english`, porque a chave em inglês existe e a chave pt-BR falta; o jogo volta ao inglês, como em Banana e Wasabi. 53 termos permanecem `unconfirmed`: Any egg, Any edible ingredient, Rainbow fish, Snakehead, Monkfish, Yellowtail, Damselfish, Mandarin, Yellowfin tuna, Giant sea bass, Great white shark, Raja Ampat shark, Little Wood Satyr Butterfly, Crowned Hairstreak Butterfly, Assam Silk Moth, Janetta Forester Butterfly, Tarantula, Spicebush Swallowtail Butterfly, Birdwing Butterfly, Magnolia Green Jumper, Banded Wollybear, Eastern Black Swallowtail, Saddleback, Striped Garden Caterpillar, Olivewing Butterfly, Bloodbelly Comb Jellyfish, Unfinished clay statue, Stingray jewel plate, Cassete player, CI JO, Seaweed, Donut, Sauteed chard, Brussel sprouts kimchi, Pickled brussel sprouts, Larkspur, Lily (flower), Large goat milk, Large llama wool, Poplar tree, Mahogany tree, Gold kelp essence, Silver kelp essence, Large ostrich mayonnaise, Green lip mussel, receita Donut, receita Sauteed chard, Ocean Scavengables, Fresh Water Fish, Salt Water Fish, Monster Drop, Master Slime offering e Pandazen offering.
- Iron Skewer. A página Cooking de `coralisland.wiki` lista só os 9 utensílios de partida.
- 105 receitas de crafting da lista Crafting. A lista informa ingredientes, mas não informa o rendimento. Sem rendimento, a receita não foi publicada.
- Produtos do Dehydrator. A página Artisan lida nesta ingestão não trouxe a seção de produtos dessa máquina.
- Produtos da Yogurt machine. A página Artisan lida nesta ingestão não trouxe essa seção.
- 13 requisitos genéricos de oferta, como Any mayonnaise, Any pickle, Any wine, Any Artifact e Any Dino Print. O contrato atual de `offeringRequirements` só guarda `item_id`. Publicar o grupo exigiria campo novo.
- 3 requisitos de Master Slime sem quantidade na fonte: Plop backpack, Hoarder ring e Sturdy computer.
- Membros de Any edible ingredient. A página do grupo em `coralisland.wiki` não lista membros. Stone soup continua no catálogo com esse grupo.
- 18 ícones sem arquivo próprio na wiki: Pickled bluecole, Pickled labu, Pickled marinip, Pickled pink coralcap, Pickled pumpkin, Pickled red reefbud, Pickled spring sealeaf, Pickled sweet potato, Pickled twinshade sealeaf, Pickled wasabi, Maple tree, Oak tree, Pine tree, Poplar tree, Mahogany tree, Large buffalo milk, Large century ostrich egg e Large ostrich mayonnaise. Esses termos estão publicados com `iconStatus` `missing`. Arquivos de semente de árvore não foram usados como ícone da árvore.
- Preço de venda ausente na fonte. 455 itens entram por outro dado de cobertura e ficam sem preço publicado. A ficha deve mostrar o dado como não informado, sem inventar valor.
- Crop Price e Fish Price. O preço publicado é o preço base da wiki, sem o bônus de habilidade.
- A marcação de museu, templo e preferência continua na interface já publicada; este catálogo só acrescenta os itens, as ofertas e os fatos.

Item sem nenhum dado de cobertura não foi publicado.

## Divergências

- A tabela de preço do item chama a primeira qualidade de Base. A página Produce Quality, o PRD e o domínio usam Basic. O catálogo guarda o id `basic` e registra o rótulo Base da ficha.
- A página Cooking da Fandom inclui Iron Skewer. `coralisland.wiki` e a lista de partida do PRD têm 9 utensílios. A validação manteve os 9.
- A página Lake Temple de `coralisland.wiki` não lista altar de Guardian. As ofertas de Master Slime, King Tan, Pandazen e Lady Lavanna foram lidas nas páginas desses personagens. A Fandom descreve as mesmas quatro ofertas no Lake Temple.
- A oferta Fruit Plant lista 8 itens possíveis e a coluna No of items diz 5. O catálogo guarda os 8 itens da lista.
- A página Fruit plant rotula Cocoa e Snakefruit. A tabela de culturas, a receita e a oferta usam Cocoa bean e Snake fruit. O catálogo guarda Cocoa bean e Snake fruit.
- Listas do museu reaproveitaram o ícone de outro artefato em Chipped helmet e Ruby hairpin. O catálogo usa o arquivo próprio de cada item, não o ícone reaproveitado da lista.

## Como validar

```bash
node --test scripts/validate-seed.test.mjs scripts/map-game-ptbr.test.mjs
```

A ingestão do conjunto ampliado fica em `scripts/ingest-mvp-catalog.mjs`, fora da interface. A leitura local do jogo fica em `scripts/extract-game-locres.py` e grava só em `.ingest/`. `scripts/apply-game-ptbr.mjs` aplica os nomes ao catálogo publicado. A extração pede o pak, a chave AES e a DLL Oodle da máquina; esses valores não entram no repositório.
