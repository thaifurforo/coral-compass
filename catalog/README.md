# Catálogo do MVP

Versão: `mvp-0.9.0`

A ingestão leu `coralisland.wiki` em 2026-12-26. Os tipos de item foram relidos nessa wiki em 2026-12-27. A wiki Fandom permanece como conferência. O aplicativo não consulta a wiki em tempo de uso. Ícones seguem a ordem jogo local, wiki oficial e anexo manual quando ainda pendentes. As fontes são `game-icon`, `wiki` e `manual-icon`. Os cinco grupos Any bar, Any gem, Any kelp, Any kelp essence e Any Organic são a única exceção `manual-icon`: a imagem agrupa ícones reais do jogo em uma só, com auxílio de IA apenas como conveniência de edição; nada foi gerado pela IA e a montagem poderia ter sido feita em editor de imagens. As imagens de conservas e dos grupos Any Artifact e Any Fossil vieram da Fandom ou do lote revisado e são registradas como extraídas do jogo (`game-icon`). O arquivo publicado fica em `catalog/icons/`. Item, receita ou termo sem arquivo fica com `iconStatus` `missing`. Ilustração representativa não é usada.

Os ícones, os nomes e os demais conteúdos de Coral Island pertencem aos respectivos titulares. O catálogo registra a fonte de cada arquivo. Esta publicação é de um guia comunitário não oficial e não concede licença sobre a arte do jogo.

O jogo instalado localmente tem prioridade para nomes e ícones. A wiki oficial rege os demais fatos e a Fandom só confere divergências, exceto nos presentes de NPC ([regra por par](../.catalog/features/npc-e-presentes.md), Decidido). Texto localizado só é comprovado por demonstração do jogo. Os nomes oficiais em pt-BR deste catálogo vêm do `Game.locres` da instalação local, nas pastas `en` e `pt-BR`, ou da [conferência na tela do jogo](#conferência-na-tela-do-jogo). O cruzamento usa o inglês do catálogo, a chave e o contexto de cada tipo de termo. Texto de outro contexto não nomeia o termo. Capitalização diferente casa com o texto do jogo. Quando a chave automática não era única, o nome publicado foi conferido na revisão. A presença no arquivo de localização não prova a exibição, e campo vazio não prova que o jogo mostra o inglês. Por isso a captura só gera sugestões para revisão. O dump da localização não entra no repositório. Sem comprovação no jogo, usar lote manual com sugestões e campo livre ou pedir imagem, nunca ilustração representativa.

`GameTerm.sourceId` registra a fonte original. `ptBrSourceId` opcional registra a fonte do nome em pt-BR. Registros oficiais antigos podem usar `sourceId` como fallback. `ptBrStatus` pode ser `confirmed`, `game-shows-english`, `editorial-approved`, `preserved-name` ou `unconfirmed`. Os estados oficiais exigem fonte `game-text`. `game-shows-english` exige o mesmo texto de `nameEn`. `editorial-approved` e `preserved-name` exigem, respectivamente, fontes `editorial` e `preserved-name` em `ptBrSourceId`, além de `ptBrReference` não vazia, registrando decisão e referência sem dados pessoais. Nome editorial precisa ser válido como nome do jogo. Nome preservado só vale para NPC inequívoco idêntico a `nameEn`. Títulos exigem revisão. `DisplayName.ptBrConfirmed` é verdadeiro somente para nomes oficiais. `ptBrResolved` inclui nomes oficiais, editoriais aprovados e preservados. Em pt-BR, nome não resolvido mostra o original e aviso. Em inglês sempre se mostra o original.

## Critério de cobertura

Entram itens de consulta e crafting: recurso, minério, barra, kelp, espólio de consulta, máquina, produto de máquina e o que as receitas do menu Criação ou do processamento pedem. Artefato, fóssil, gema, peixe, inseto e criatura oceânica do museu publicados em `mvp-0.3.0` permanecem. Roupa, móvel, recado e cosmético ficam de fora, salvo quando uma receita publicada os pedir. Os produtos de decoração e armazenamento do menu Criação entram porque são produto dessa receita.

O recorte não publica os cerca de 4,7 mil nomes do inventário do jogo.

## Validação na wiki

Os fatos do semente continuam no catálogo:

- Turnip: Type Vegetable, preços 40 / 46 / 52 / 60 / 80, crescimento de 4 dias, primavera, Town Rank F
- Fish soup: Type Consumable na ficha de `coralisland.wiki`
- Explosive I: ficha oficial sem Type; fica sem tipo publicado
- Sake: Type Artisan product na ficha de `coralisland.wiki`
- Cauliflower: crescimento de 10 dias, primavera, Town Rank F
- Shrimp: membro de Any fish
- Fish soup: Sake, Any fish, Any vegetable, utensílio Pot, rendimento 2
- Utensílios da página Cooking: Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan
- Spring Sesajen: Turnip, Carrot, Daisy, Wasabi e Morel
- Bronze ore: preço base 5 na página do item
- Furnace: Bronze bar × 1 a partir de Bronze ore × 5 e Coal × 1, em 1h
- Mason jar: Pickled turnip × 1 a partir de Turnip × 1
- Dehydrator: Arame chips × 1 a partir de Arame × 1, em 10h; Hay × 1 a partir de Fiber × 2, em 2h

Nenhum desses fatos divergiu de `coralisland.wiki` nesta leitura, salvo o Dehydrator, cuja página preferida continua esboço.

A conferência ao vivo desses fatos, quando o gate pede abrir a ficha em `coralisland.wiki`, segue [.catalog/workflow-automatico.md](../.catalog/workflow-automatico.md). Na máquina virtual, se o Cloudflare bloquear a leitura, essa etapa é pulada, o motivo fica registrado e o gate não reprova só por isso. O dado publicado continua sendo o da wiki oficial, capturado fora da VM quando o bloqueio ocorrer. A ingestão local com Chrome e sessão real continua o caminho na máquina de quem captura.

## O que entrou

O catálogo publicado tem 1.164 itens, 14 tipos de item, 573 vínculos item-tipo pelo campo Type da ficha e 516 receitas: 106 de cozinha, 108 de Criação e 302 de processamento. A [entrega de completude de presentes](../.catalog/data/completude-presentes.md) incluiu 69 itens e registra as pendências de localização, ícone e cobertura. Em 29/12/2026, a [T-61](https://github.com/thaifurforo/coral-compass/issues/171) reuniu `lily-flower` em `lily` e `brussel-sprout` em `brussel-sprouts`. O ícone do Lírio vem de `Lily (flower)` e a personagem Lily permanece em Presentes. A [T-64](https://github.com/thaifurforo/coral-compass/issues/177) publicou o preço básico de 30 da ficha `Brussel sprouts`.

Os tipos vêm do campo Type da ficha em `coralisland.wiki`. Item sem Type publicado fica sem tipo. Um item pode ter mais de um tipo quando a ficha publica mais de um valor. Os grupos de ingrediente publicados em `mvp-0.6.1` permanecem sem republicação nesta versão. Nome de tipo em pt-BR só entra confirmado quando a fonte for o texto do jogo. Os 14 tipos foram confirmados na conferência na tela.

- 886 itens já publicados em `mvp-0.3.0`
- recursos, minérios, barras, kelps e espólios que faltavam, inclusive Bronze ore, Coal, Scrap, Trash, Hardwood, Hay, Glass e Battery
- máquinas como item de inventário: as 9 artesanais já nomeadas, mais Dehydrator, Furnace, Kiln, Extractor, Recycling machine, Compost bin, Slime of replication, Slime of transmutation, Solar panel, Mushroom log, Seed maker e Yogurt machine
- Flyer, pedido pelas receitas de Compost bin e Recycling machine
- produtos e ingredientes da lista Crafting de `coralisland.wiki`, inclusive cerca, baú, aspersor, fertilizante e armadilha
- produtos do Dehydrator lidos na Fandom, porque a página Artisan product e a página Dehydrator de `coralisland.wiki` não listam esses produtos
- insumos do Dehydrator que ainda não estavam no catálogo, como Bay scallop, Arame e Sea grapes
- 8 termos de Domínio: Farming, Ranching, Foraging, Mining, Diving, Catching, Fishing e Combat
- sementes de árvore que a receita Candied tree seed pede: Poplar seeds, Mahogany seeds e Mushroom tree seeds
- grupos Any flower, Any ore, Any tree seed, Any sea scavengeable e Any Dried Scavengeables
- grupos de processamento: Any gem, Any Fossil, Any Artifact, Any bar, Any kelp, Any kelp essence, Any Monster Essence e Any Organic
- 108 receitas do menu Criação, com rendimento, ingredientes e desbloqueio
- 228 receitas artesanais convertidas a partir dos usos já publicados, com quantidade, rendimento e tempo da página Artisan product
- receitas de Furnace, Kiln, Extractor, Recycling machine e Compost bin lidas em `coralisland.wiki`
- receitas de Dehydrator, Slime of transmutation, Solar panel e Mushroom log incluídas no catálogo, com revisão da fonte oficial pendente quando a wiki não tem página ou tabela
- 649 usos artesanais na ficha do item, derivados da mesma fonte das receitas de processamento
- preço de venda informado na ficha do item ou em tabela nominal de venda em `coralisland.wiki`
- 7 conchas de praia com preço de venda: Cockle, Clam shell, Flame scallop, Junonia shell, Murex, Purple cowry shell e Sunray venus shell
- o nome de Ground beetle no inventário do jogo: Carabídeo

A [T-55](https://github.com/thaifurforo/coral-compass/issues/157) removeu as oito receitas de grupo da Gosma de Replicação e os 195 usos artesanais derivados. A máquina e sua receita de Criação permanecem, assim como os grupos de ingrediente e seus membros. A duplicação como fato da máquina fica para outra entrega.

O semente permanece: Turnip, Cauliflower, Shrimp, Sake, Fish soup e os 9 utensílios. No texto do jogo, esses nomes em pt-BR são Nabo, Couve-flor, Camarão, Saquê, Sopa de peixe, Conjunto de Temperos, Faca de Chef, Tigela de Cerâmica, Grelha, Liquidificador, Panela, Frigideira de ferro, Forno e Frigideira.

Chaves especiais do jogo: Sprinkler I e Sprinkler II usam `SprinklerI` e `SprinklerII`. Dehydrator não tem `_name` em `DT_InventoryItems`; o texto Desidratador veio de outro namespace, inclusive `CookingUtensils`. Hydro I, Hydro III e Vortexanator I, II e III também casaram pelo inglês do inventário.

## O que ficou de fora

- Receita da Yogurt machine. A wiki preferida marca a máquina como removida; o item da máquina entra no catálogo.
- Receitas da Seed maker. A Fandom marca a máquina como removida ou indisponível em 1.0.
- Receitas que a Fandom lista e a página Crafting de `coralisland.wiki` omite, inclusive espantalhos extras, Auto harvest, Seed maker e baús de DLC.
- Pegadas de dinossauro da Slime of replication. A Fandom lista o grupo Dino print; o catálogo ainda não tem esses itens de museu.
- Produtos do Mushroom log além de Black trumpet, Matsutake, Morel e Shiitake. A tabela da Fandom lista só esses quatro.
- Mill, Fish pond e Insect house. São construções, não máquinas de inventário desta cobertura.
- Blue Point Oyster na lista de Ocean Forageable. O `Game.locres` não traz esse nome de inventário; o item não entra no grupo Any sea scavengeable.
- Produtos da Yogurt machine além de Goat yogurt. A wiki preferida marca a máquina como removida; o item da máquina entra no catálogo.
- Roupa, móvel, recado e cosmético que nenhuma receita publicada pede.
- Os demais nomes de `DT_InventoryItems` fora do recorte de consulta e crafting.
- Ícone ilustrativo ou representativo fora do jogo. Não é usado; os ícones publicados têm origem registrada em [Ícones recuperados](#ícones-recuperados), inclusive o reuso das árvores.
- Preço de venda ausente na fonte. Veja [preços ainda não informados](#preços-ainda-não-informados).
- Crop Price e Fish Price. O preço publicado é o preço base da wiki, sem o bônus de habilidade.

## Preços de venda em `mvp-0.8.7`

A T-64 usou `.ingest/wiki-pages.json`, captura da wiki oficial de 28/12/2026 (29/12 em UTC). A captura antiga `.ingest/item-wiki-ficha.json` foi consultada como alternativa para títulos ausentes e não forneceu valores adicionais. Foram preservados os preços dos 469 itens já publicados. Dos 626 sem preço, 459 ganharam 1.843 valores informados; agora são 928 itens com preço. A ficha nominal prevalece quando diverge da tabela: 208 itens já publicados coincidem com a evidência principal disponível, sem divergência. O relatório registra diferenças em tabelas secundárias para 24 itens, entre eles Butter (135 na ficha, 130 em `Artisan Equipment`) e Peyek (115 na ficha, 112 em `Insect`).

| Origem do novo preço | Itens |
|---|---:|
| Ficha `Infobox item` | 265 |
| Ficha `Infobox food` | 105 |
| Ficha `Infobox scavenge` | 37 |
| `Forageable`, tabela Ocean Forageable | 27 |
| `Monster Loot`, coluna Sell Price | 14 |
| `Artisan Equipment`, preço do produto nominal | 9 |
| `Insect`, tabela de insetos | 1 |
| `Recycling Center`, coluna Sell price | 1 |

Em 432 dos 459 itens, `hasQuality` tem evidência: `diff_quality = 1`, preços explícitos por qualidade, o modelo `Infobox food` com a regra descrita em `Cooking`, ou tabela que informa as qualidades ou o preço básico do produto. Uma tabela nominal com coluna de preço básico complementa a ficha sem indicação de qualidade quando os dois valores coincidem. Só três itens passaram de preço único para básico por essa regra: Cotton cloth (210), Gourmet salt (40) e Llama yarn (1.165). Na tabela `Artisan Equipment`, `Cloth` é o produto de Cotton no Loom e usa `Cloth.png`; a ficha Cotton cloth identifica o mesmo insumo, máquina, tempo de 12 h e preço. Os 27 itens restantes mostram só o valor informado: 9 recursos, Maple syrup, Nutty sap, Resin, 14 espólios e Flyer. A tabela `Insect` identifica Cecropia caterpillar: o nome tem um `t` a mais, mas o arquivo da mesma linha traz a grafia correta. Nenhum dos 89 itens do Calendário recebeu preço novo nesta ingestão.

Nos 105 pratos novos, a ingestão reproduz os 420 preços que `Infobox food` exibe via `Template:Sell prices` (`type=Food`) quando o parâmetro da qualidade não está preenchido. O modelo capturado informa os fatores 1,15 / 1,25 / 1,50 / 2,00 e usa `round0` (metade para longe de zero). Um parâmetro explícito prevalece. São valores da exibição oficial, gravados como `informed` conforme a CA-06, com a ficha como fonte e o modelo no rastro `sellPriceFromFoodTemplate`. A tabela `Insect` confirma os cinco valores de Bug jerky e Spider tempura. Fish soup era o único prato já publicado com ficha `Infobox food`: 260 / 299 / 325 / 390 / 520, todos preservados. Nenhum prato já publicado tinha só o básico ou prata divergente.

Para os demais itens com qualidade e apenas o básico no catálogo, as fichas que exibem valores por qualidade usam o ramo padrão de `Template:Sell prices`: 1,15 / 1,30 / 1,50 / 2,00, iguais à RF-02. Foram conferidas 108 fichas `Infobox item` (68 anteriores e 40 novas) e 37 `Infobox scavenge` (todas novas), sem divergência. O catálogo mantém esses valores implícitos: o Service reproduz o que a ficha já exibe. Quando a ficha não informa uma qualidade, a ingestão aceita o valor explícito da tabela nominal, registra divergências e deixa sem valor informado a qualidade em que só as tabelas discordam. Com `diff_quality = 1` e `sell` vazio ou `?`, a qualidade é preservada; uma tabela sem indicação de qualidade não fornece preço básico.

A coluna genérica `Item Price` de `Artisan Equipment` fica como preço único sem evidência nominal de qualidade. Seis produtos mantêm o básico porque o texto do jogo tem variantes com sufixos `-a` a `-d`: Fermented buffalo cheese wheel (`item_41355`), Fermented goat cheese wheel (`item_41178`), Large century ostrich egg (`item_41359`), Large ostrich mayonnaise (`item_41337`), Syrup (`item_41028`) e Wool cloth (`item_42011`). A página oficial [Lady Lavanna](https://coralisland.wiki/wiki/Lady_Lavanna), revisão `27182` da captura, também pede Fermented buffalo cheese wheel, Large century ostrich egg e Large ostrich mayonnaise em ósmio.

### Preços ainda não informados

Os 167 itens abaixo têm `sellable: null`. A captura não confirma venda proibida para nenhum dos itens deste lote. Em particular, `sell = 999` comentado nas fichas de quatro máquinas não é preço publicado. Valores de compra, de ingrediente e fórmulas gerais de preço de grupo também não viram fatos de venda nominais. As imagens de Stone arch e Hedge fence em `Outdoor Decor` aparecem em linhas com outros nomes; sem confirmação do vínculo, os preços dessas linhas ficaram de fora.

- **5 fichas sem preço:** Ball of goop, Cheese press, Dehydrator, Mason jar e Mayonnaise machine.
- **1 ficha com valor `?`:** Keg.
- **6 páginas descritivas sem ficha de preço:** Explosive I, Explosive II, Explosive III, Vortexanator I, Vortexanator II e Vortexanator III.

<details>
<summary>155 itens sem ficha correspondente ou preço nominal nas fontes locais</summary>

Anemone auto fertilizer, Anemone auto harvest, Anemone auto seed, Anemone auto SFH, Arame chips, Auto fertilizer, Auto seed, Auto SFH, Bait meat, Black trumpet chips, Blue oyster, Candied tree seed, Coral cap chips, Crawler trap, Crawling critter scent, Decoy, Dried amber pen shell, Dried bay scallop, Dried belon oyster, Dried black sea urchin, Dried blood clam, Dried blue mussel, Dried blue oyster, Dried calico scallop, Dried cherrystone clam, Dried duck mussel, Dried eastern oyster, Dried geoduck, Dried gooseneck barnacle, Dried green lip mussel, Dried green sea urchin, Dried heart urchin, Dried horse mussel, Dried jackknife clam, Dried king scallop, Dried kumamoto oyster, Dried mediterranean scallop, Dried olympia oyster, Dried pacific oyster, Dried patagonian scallop, Dried purple urchin, Dried quahog, Dried queen scallop, Dried razor clam, Dried red sea urchin, Dried steamer clam, Dried zebra mussel.

Fertilizer I, Fertilizer II, Fertilizer III, Flash I, Flash II, Flash III, Float trap, Floating critter scent, Flower bouquet, Flying insect scent, Flying insect trap, Giant clam, Glue trap, Goat yogurt, Ground insect scent, Ground insect trap, Hay arch, Hay chest, Hay fence, Hay floor tile, Hay gate, Hay sign, Hedge fence, Hedge gate, Hydro I, Hydro II, Hydro III, Kombu chips, Large buffalo milk, Large fish bait, Lumina sprinkler II, Lumina sprinkler III, Mahogany seeds, Mahogany tree, Makeshift arch, Makeshift chest, Makeshift fence, Makeshift floor tile, Makeshift gate, Makeshift path, Makeshift scarecrow, Makeshift sign, Maple seeds, Maple tree, Matsutake chips, Medium fish bait, Morel chips, Mushroom log, Mushroom tree seeds, Oak seeds, Oak tree, Ordinary scarecrow.

Pickled bluecole, Pickled labu, Pickled marinip, Pickled pink coralcap, Pickled pumpkin, Pickled red reefbud, Pickled spring sealeaf, Pickled sweet potato, Pickled twinshade sealeaf, Pickled wasabi, Pine cone, Pine tree, Poplar seeds, Poplar tree, Rope, Sap, Scrap arch, Scrap chest, Scrap fence, Scrap floor tile, Scrap gate, Scrap sign, Scuba snack, Sea grapes chips, Sea lettuce chips, Sea mushroom chips, Seaweed chips, Seed maker, Shiitake chips, Shock trap, Slime of replication, Slime of transmutation, Slime trap, Small fish bait, Solar fragment, Solar panel, Spikes, Spring trap, Sprinkler I, Sprinkler II, Sprinkler III, Stone arch, Stone chest, Stone fence, Stone floor tile, Stone gate, Stone path, Stone sign, Wood floor tile, Wood path, Wood sign, Wooden arch, Wooden chest, Wooden fence, Wooden gate, Yogurt machine.

</details>

## Divergências

- A leitura local de `coralisland.wiki` passou pela sessão autenticada do Chrome e leu o campo Type da ficha renderizada na API `/w/api.php`. Item sem Type nessa ficha fica sem tipo, mesmo quando a Fandom informa um Type. A Fandom permanece só como conferência. As 449 divergências publicadas em `wikiDivergences` cobrem Type diferente entre as duas wikis e ficha oficial com Type sem `|type=` na Fandom. Sake publica Artisan product na wiki preferida e não publica Type na Fandom. Fish soup publica Consumable na ficha oficial. A cultura Lírio (`lily`) aponta para `Lily_(flower)` e publica Flower, não a ficha do personagem Lily. Explosive I tem página oficial sem Type. Amber não tem ficha em `coralisland.wiki`; o item fica sem tipo.
- A tabela de preço do item chama a primeira qualidade de Base. A página Produce Quality, o PRD e o domínio usam Basic. O catálogo guarda o id `basic` e registra o rótulo Base da ficha.
- A página Cooking da Fandom inclui Iron Skewer. `coralisland.wiki` e a lista de partida do PRD têm 9 utensílios. A validação manteve os 9.
- Kiln e Oven aparecem os dois como Forno no texto do jogo. O catálogo guarda o texto do jogo e registra a colisão; a busca precisa desempatar.
- A Fandom chama o produto do Dehydrator de Sea mushroom de Dried sea mushroom. O inventário do jogo mostra Sea mushroom chips. O catálogo publica Sea mushroom chips.
- A Fandom lista Green lipped mussel. O catálogo já tinha Green lip mussel e manteve esse nome.
- A página Crafting de `coralisland.wiki` omite Aging barrel na primeira tabela de máquinas artesanais. A página Artisan product lista Aging barrel; o item entra no catálogo.
- A página Dehydrator de `coralisland.wiki` é esboço e não lista produtos. A conferência na Fandom lista 42 produtos secos e chips, mais Hay a partir de Fiber × 2.
- A página Hay da Fandom informa Fiber × 2 e 2h, sem × N no produto. O catálogo publica rendimento 1.
- Compost bin e Recycling machine aceitam Trash × 2 ou Flyer × 2. Compost bin também aceita Any Organic × 1 para Compost × 5. Os membros de Any Organic são os itens já publicados que cabem nas categorias da Fandom.
- A tabela Crafting de `coralisland.wiki` lista Bee house em Foraging level 3. A ficha do item e a Fandom listam Catching level 3. O catálogo guarda Catching level 3, o texto da ficha do item.
- A tabela Crafting omite Aging barrel. A ficha do item publica Hardwood × 25, Osmium bar × 2, Resin × 1 e Farming level 10.
- A tabela Crafting publica Scrap chest só com Stone × 30. A Fandom acrescenta Scrap × 20. O catálogo guarda a wiki preferida.
- A tabela Crafting publica Fertilizer III sem Osmium kelp. A Fandom inclui Osmium kelp × 1. O catálogo guarda a wiki preferida.
- A Fandom pede Any tree seed × 3 em Candied tree seed. A wiki preferida pede × 1.
- A tabela Crafting omite o rendimento quando ele é 1. Iscas e aromas mostram × 2. A Fandom confirma × 1 nos demais produtos da lista.
- Makeshift scarecrow na wiki preferida pede Scrap × 10 e Wood × 15 e inicia com o jogador. A Fandom pede Wood × 15 e Trash × 10 e Farming level 1.
- Bee house publica Petalia honey em 2d; a tabela escreve `2d 00:00h`.
- C.I. Jo na lista de artefatos da Fandom casa com o item CI JO já publicado.
- Cockle na Fandom informa prata 52. `coralisland.wiki` informa 46. O catálogo guarda a wiki preferida.
- Purple cowry shell na Fandom informa ouro 51. `coralisland.wiki` informa 45. O catálogo guarda a wiki preferida.
- Ground beetle no inventário do jogo é Carabídeo. Outro namespace do `Game.locres` ainda traz Besouro-do-solo. O catálogo publica o texto de `DT_InventoryItems`.
- Murex não tem `_name` em `DT_InventoryItems`. O catálogo publica Múrex, o texto do jogo em outro namespace.
- Flame scallop e Junonia shell têm outro texto fora de `DT_InventoryItems`. O catálogo publica Vieira de fogo e Concha de Junonia, o texto do inventário.

## Como validar

```bash
node --test scripts/validate-seed.test.mjs scripts/map-game-ptbr.test.mjs
```

Esses testes leem o catálogo publicado e não abrem a wiki. A conferência ao vivo de um fato na ficha de `coralisland.wiki` segue a regra da VM em [.catalog/workflow-automatico.md](../.catalog/workflow-automatico.md).

## Conferência na tela do jogo

A conferência foi feita em 2026-12-28, na versão 1.4-1252 do jogo, com o idioma em português do Brasil. A fonte é `game-screen-1-4-1252-2026-12-28`, do tipo `game-text`. Ela fica em `ptBrSourceId`, e `sourceId` continua com a fonte original do termo.

| Categoria | Nome em pt-BR (`confirmed`) | Jogo mostra o inglês (`game-shows-english`) | Total |
|---|---:|---:|---:|
| Item | 0 | 38 | 38 |
| Receita | 0 | 28 | 28 |
| Tipo de item | 14 | 0 | 14 |
| Nível da cidade | 0 | 5 | 5 |
| Grupo de ingrediente | 4 | 0 | 4 |
| Grau de presente | 4 | 0 | 4 |
| NPC com título | 4 | 0 | 4 |
| Qualidade | 0 | 1 | 1 |
| Total | 26 | 72 | 98 |

Os grupos são Any gem (Qualquer gema), Any bar (Qualquer barra), Any kelp (Qualquer alga) e Any kelp essence (Qualquer essência de alga). Os NPCs com título são Chieftain (Chefe), King Krakatoa (Rei Krakatoa), Princess Miranjani (Princesa Miranjani) e Queen Nanda Devi (Rainha Nanda Devi).

Outros 67 NPCs têm nome próprio sem título e mantêm a grafia original, com `preserved-name`, fonte `npc-preserved-name` e a chave ou a página de referência em `ptBrReference`. Esse estado não afirma que o nome foi conferido na tela.

O catálogo tem 1.657 termos `confirmed`, 72 `game-shows-english`, 67 `preserved-name`, 7 `editorial-approved` e nenhum `unconfirmed`. Com a conferência no jogo da T-52, há **55.948 pares de presente visíveis para 71 NPCs**, entre próprios e gerais. A fonte `gift-jogo-t52` registra a conferência pela mantenedora. O delta e as pendências constam na [conferência da T-52](../.catalog/data/conferencia-t52-presentes.md#conferência-no-jogo-194).

Em 29/12/2026, a [T-49](https://github.com/thaifurforo/coral-compass/issues/144) reuniu os cadastros duplicados de Rei Krakatoa e Princesa Miranjani. O catálogo daquela entrega ficou com 71 NPCs e 1.645 preferências de presente. Veja a [conferência na wiki oficial](../.catalog/data/scrape-previo.md#conferência-da-t-49-29122026).

Cada termo com `ptBrSourceId` tem um só rastro `namePtBr` em `fieldTraces`, com essa mesma fonte. O rastro anterior foi substituído, porque o domínio aceita um rastro por campo.

## Desbloqueios compartilhados

Receita do menu Criação cujo desbloqueio não é um nível de Domínio aponta para um termo do tipo `unlock` em `unlockTermId`. O campo é opcional. `unlockText` continua com o original da fonte, e o `nameEn` do termo precisa ser igual a ele. O nível de Domínio continua em `unlockMasteryId` e `unlockLevel`, sem esse termo.

Os 7 textos vêm da tabela Crafting de `coralisland.wiki`. A mantenedora aprovou as traduções em 28/12/2026 na [issue #161](https://github.com/thaifurforo/coral-compass/issues/161). Só os nomes do jogo citados nas frases foram conferidos no texto do jogo. As frases usam `editorial-approved`, com fonte `editorial-t57-2026-12-28`. Em pt-BR, a lista e a ficha mostram a tradução sem aviso; em inglês, mostram o original.

| Termo | Original | pt-BR | Receitas |
|---|---|---|---:|
| `unlock-started-with` | Started with | Disponível desde o início | 8 |
| `unlock-lings-lab` | Lings Lab | Laboratório da Ling | 3 |
| `unlock-oracles-chamber` | Develop at Oracle's Chamber, after unlocking underwater farming. | Desenvolva na Câmara do Oráculo, depois de desbloquear a fazenda subaquática. | 7 |
| `unlock-underwater-farm` | Unlock underwater farm | Desbloqueie a fazenda subaquática | 1 |
| `unlock-harvest-bronze-kelp` | harvest a Bronze kelp | Colete uma Alga de bronze | 1 |
| `unlock-mine-bronze-ore` | mine a Bronze ore | Minere um Minério de bronze | 1 |
| `unlock-song-of-the-sea` | Complete Song of the Sea quest | Complete a missão "Canção do Mar" | 1 |
| Total | | | 22 |

O Calendário usa “Classificação da Cidade” e “Fazenda subaquática liberada” em pt-BR. Os rótulos “Town Rank” e “Ocean farm unlocked” continuam em inglês. São textos da interface, sem termos correspondentes no catálogo.

## Auditoria de traduções e ícones

Execute `npm run audit:catalog` ou `node scripts/audit-catalog.mjs`. O comando lê o catálogo e os ícones locais, imprime os totais e grava `.ingest/audit-catalog.json` (relatório técnico) e `.ingest/review-batch.md` (lote para responder). Os dois arquivos têm ordem estável e ficam fora do Git. A auditoria funciona sem rede e não depende da extração local do jogo.

Cada lacuna identifica a entidade, o campo e o motivo e separa as fontes cadastradas das tentativas e resultados registrados. O relatório distingue tradução sem confirmação, inglês comprovado, evidência insuficiente e fonte ausente. Para ícones, distingue a ausência de imagem no catálogo de um arquivo ausente ou inválido e identifica cabeçalho PNG truncado. Antes de descomprimir, a verificação local confere a assinatura, as dimensões e a combinação de tipo de cor e profundidade do PNG. O teto é de 1.024 pixels por lado, o dobro dos 512 pixels do maior PNG publicado em `mvp-0.8.7`. A verificação também confere a integridade dos blocos e se os dados de imagem descomprimem no tamanho que o cabeçalho declara. Os desbloqueios pendentes são agrupados pelo original e trazem os vínculos e os candidatos divergentes. Se uma receita não tiver PNG utilizável e o produto já tiver, o lote registra um ajuste interno de vínculo. Se os dois não tiverem PNG utilizável, o lote pede um só anexo para o produto.

Na revisão da T-43, a auditoria confirmou os totais do inventário preliminar. Havia 95 termos sem confirmação, 72 registros de inglês para revalidar, 7 textos de desbloqueio usados por 22 receitas e 83 alvos de imagem, sendo 70 itens e 13 grupos. Outras 47 receitas tinham vínculo com o produto. A auditoria recalcula os totais a cada execução. Antes da #196, não havia alvo de imagem pendente, receita sem ícone ou tradução pendente. Os 69 itens de presentes entram com nome localizado e ícone por conferir. `englishReview` conta todo `game-shows-english`: os 72 atuais foram comprovados na tela em pt-BR e não requerem tradução nem decisão da mantenedora.

### Como responder ao lote local

1. Abra `.ingest/review-batch.md`. Salve uma cópia em `.ingest/review-batch-respondido.md`, pois o comando sobrescreve o modelo a cada execução.
2. Em cada tradução, marque uma opção ou escreva no campo livre. Para um texto oficial, informe a tela do jogo em pt-BR e anexe a captura em `.ingest/review-attachments/`. Se for uma proposta editorial, identifique-a como sugestão. Nomes preservados e aprovações válidas ficam fora do lote.
3. Na seção de ícones para anexar, salve o PNG da imagem do próprio jogo ou da wiki oficial com o nome indicado, em `.ingest/review-attachments/`. Preencha a origem com a tela do jogo ou o endereço da página do arquivo. Para grupos, envie a imagem específica do grupo; se não houver, deixe em branco. Ajustes internos não pedem resposta nem anexo.
4. Compartilhe a cópia e os anexos em privado com quem fará a próxima revisão. O lote respondido e os anexos ficam fora do Git. A auditoria não aplica as respostas ao catálogo.

## Ícones recuperados

A ingestão fica em `scripts/ingest-catalog-icons.mjs` e não acessa a rede. Os candidatos ficam no próprio script, com o termo, a origem, a referência e a evidência do vínculo. A origem `wiki` aponta para o endereço do arquivo em `coralisland.wiki`; `game` registra imagem extraída do jogo, sem URL; `manual` registra a composição manual restrita aos cinco grupos aprovados; `reuse` reaproveita arquivo e fonte de um ícone já publicado. A imagem de cada candidato é lida de `.ingest/icons/<imagem>.png`, em que `<imagem>` é o termo ou o nome do desenho dividido por vários termos, salva antes pela sessão do Chrome em 128 × 128, ou de `catalog/icons/`, se já publicada. O comando recusa imagem ilegível, referência malformada, vínculo sem comprovação, composição manual fora dos cinco grupos e arquivo com o nome de outro termo, grava as pendências em `.ingest/icon-pending.json` e não muda versão, data nem notas. Executar de novo não altera o catálogo.

Receita e item produzido contam como um só pedido e apontam para o mesmo arquivo. A fonte de cada imagem `wiki` é a página do arquivo em `coralisland.wiki`, no registro `wiki-<imagem>-file`. Imagem `game` usa `game-icon-<imagem>`, extraída do jogo e sem URL; imagem `manual` usa `manual-icon-<imagem>`, com a exceção registrada. Quando a referência do candidato muda, a fonte muda junto. Reuso não cria arquivo nem fonte: copia `assetPath` e `sourceId` do ícone já publicado. Na validação, receita e produto precisam ambos ter ícone de mesmo conteúdo ou ambos estar sem ícone. Grupos podem ser ingredientes, sem virar nome ou resultado de receita. Um grupo não pode usar a imagem de um item.

Em `mvp-0.8.2` havia 130 registros `missing`: os 83 alvos do inventário inicial, 70 itens e 13 grupos, e as 47 receitas que esses itens produzem. Nenhum outro tipo de termo tem registro de ícone. Entraram 24 imagens, para 59 itens e 6 grupos, e as 47 receitas passaram a usar a imagem do produto. Os 18 registros `missing` que restavam antes da #196 foram incorporados pelo lote revisado em 2026-12-29.

- Itens: Decoy, Glue trap, Shock trap, Slime trap, Spring trap, Poplar seeds, Mahogany seeds, Mushroom tree seeds, Large buffalo milk, Large ostrich mayonnaise, Large century ostrich egg, Black sea urchin, Goat yogurt, Pickled bluecole, Pickled red reefbud, Pickled spring sealeaf, Pickled twinshade sealeaf e os 42 [produtos do Dehydrator](#produtos-do-dehydrator).
- Grupos: Any sea scavengeable, Any tree seed, Any flower, Any ore, Any Monster Essence e Any Dried Scavengeables. A página Lake Temple liga `Dried_scavengeable.png` ao ingrediente Any dried scavengeable. O desenho é o mesmo pote de `221Seafood_jerky.png`, que a página Artisan Equipment chama de Dried Snack; o vínculo com o grupo vem da página, não do desenho.
- Ressalva: a página Artisan Equipment também usa `Bluecole_pickles.png` como Ocean Pickled Vegetable e `Twinshade_sealeaf_pickles.png` como Any Ocean pickles, ilustrações genéricas. O vínculo com Pickled bluecole e Pickled twinshade sealeaf vem do nome do arquivo, que traz a cultura.

A instalação local do jogo só tem os pacotes fechados, sem imagem de item aberta. Nada foi extraído dela.

### Produtos do Dehydrator

Os 42 produtos secos e chips e as 42 receitas deles dividem `catalog/icons/seafood-jerky.png`, com uma só fonte, `wiki-seafood-jerky-file`. O arquivo de origem é `221Seafood_jerky.png`, em `coralisland.wiki`. Hay mantém o ícone próprio. A evidência não é a mesma para todos:

| Produtos | Quantidade | Evidência |
|---|---:|---|
| Itens do mar secos, de Dried amber pen shell a Dried zebra mussel | 31 | A mantenedora viu na tela do jogo, em 2026-12-28, o mesmo pote de vidro com tampa de cortiça entre os produtos. A página Artisan Equipment usa o arquivo como Dried Snack |
| Black trumpet, Matsutake, Morel, Sea mushroom e Shiitake chips | 5 | A página Artisan Equipment usa o arquivo como Mushroom Chips. Não foram vistos na tela |
| Arame, Kombu, Sea grapes, Sea lettuce, Seaweed e Coral cap chips | 6 | Só a Fandom confirma. Não foram vistos na tela, e a wiki oficial não os nomeia |

Na Fandom, os arquivos dos 42 produtos redirecionam para `Seafood jerky.png`. Ela serve de conferência; a imagem publicada é a da wiki oficial.

### Ícones pendentes

Nenhum. O lote revisado em 2026-12-29 fechou os 18 alvos que restavam.

- Conservas: Pickled labu, Pickled marinip, Pickled pink coralcap, Pickled pumpkin, Pickled sweet potato e Pickled wasabi têm PNG próprio em 128 × 128 e fonte `game-icon`, extraída do jogo. Pickled marinip e Pickled pink coralcap têm a mesma ilustração; Pickled pumpkin e Pickled sweet potato também, mas cada item mantém o próprio arquivo e a própria fonte.
- Grupos extraídos do jogo: Any Artifact e Any Fossil usam `game-icon`.
- Grupos com composição manual: Any bar, Any gem, Any kelp, Any kelp essence e Any Organic usam `manual-icon`. É a exceção aprovada pela mantenedora: a imagem é um agrupamento de ícones reais do jogo em um só, feito com auxílio de IA apenas como conveniência de edição, poderia ter sido montado em editor de imagens e não tem arte gerada pela IA. Os anexos em 2048 × 2048 foram convertidos para PNG 128 × 128 em `catalog/icons/`.
- Árvores: Mahogany tree, Maple tree, Oak tree, Pine tree e Poplar tree não têm ícone próprio no jogo nem na wiki. Reutilizam o arquivo e a fonte já publicados de Mahogany seeds, Maple seeds, Oak seeds, Pine cone e Poplar seeds, sem novo arquivo de imagem.

## Ingestão

A ingestão de preços roda sem rede e exige uma cópia existente do catálogo. O relatório separa valores acrescentados, divergências com preços publicados, divergências de tabelas secundárias e lacunas por motivo. A reexecução sobre a cópia já atualizada preserva o catálogo.

```bash
node scripts/ingest-item-prices.mjs --catalog <cópia.json> --pages .ingest/wiki-pages.json --older .ingest/item-wiki-ficha.json --report .ingest/item-prices-report.json
```

A ingestão dos itens de consulta e crafting fica em `scripts/ingest-consulta-crafting.mjs`, fora da interface. A ingestão das receitas do menu Criação fica em `scripts/ingest-criacao.mjs`. A ingestão das receitas de processamento fica em `scripts/ingest-processamento.mjs`. A ingestão das conchas de praia fica em `scripts/ingest-beach-shells.mjs`. A ingestão dos tipos de item fica em `scripts/fetch-item-type-scrape.mjs` e `scripts/ingest-item-types.mjs`. O scrape da wiki oficial usa o Chrome real com sessão local e `connectOverCDP`, como está em [AGENTS.md](../AGENTS.md). A ingestão seguinte lê só `.ingest/`. O scrape grava em `.ingest/item-wiki-ficha.json` o wikitext e os campos da ficha oficial — Type, preço de venda, restore, unlock, growth time, season, How to obtain e Gifting — mesmo quando o catálogo publicado ainda não usa esses campos. A leitura local do jogo fica em `scripts/extract-game-locres.py` e grava só em `.ingest/`. `node scripts/apply-game-ptbr.mjs --catalog <cópia> --captured-at <AAAA-MM-DD>` trabalha em uma cópia existente e recusa o catálogo publicado. O comando não muda versão, data nem notas e não promove termo pendente. Ele grava em `.ingest/game-ptbr-review.json` as sugestões, os casos para revisão e os conflitos da captura. A extração pede o pak, a chave AES e a DLL Oodle da máquina; esses valores não entram no repositório.

O efeito de cada ingestão sobre os nomes em pt-BR varia:

- `scripts/ingest-criacao.mjs` e `scripts/ingest-item-types.mjs` recriam termos e restauram a decisão de idioma já publicada quando o id, o tipo de termo e o nome em inglês são os mesmos. Termo novo entra como `unconfirmed` até a revisão. `scripts/ingest-criacao.mjs` também mantém `unlockTermId` quando a receita continua com o mesmo `unlockText`; com outro texto, a receita fica sem o termo até a revisão. `scripts/ingest-npc-gifts.mjs` preserva diretamente os termos e usa as [capturas locais da T-52](../.catalog/data/conferencia-t52-presentes.md#reprodução-offline).
- `scripts/ingest-consulta-crafting.mjs` não recria termo existente. Termo novo entra como `unconfirmed`.
- `scripts/ingest-processamento.mjs` mantém o manifesto e os termos existentes. Só receita com nome `unconfirmed` pode receber o nome, o estado e a fonte do item que produz, se ele já tiver nome `confirmed` ou `game-shows-english`.
- `scripts/ingest-beach-shells.mjs` grava nas 7 conchas e em Ground beetle o nome e o estado que o mapeador encontra na captura, mesmo que já exista um nome publicado.
- `scripts/ingest-mvp-catalog.mjs` recria o catálogo inteiro, com todos os termos `unconfirmed`, e não restaura nomes nem recria os termos `unlock`.

Essas ingestões gravam direto em `catalog/catalog.json`. Algumas usam uma versão fixa. Antes de publicar, confira a versão, a data e as notas do manifesto e revise o diff.
