# Catálogo do MVP

Versão: `mvp-0.8.3`

A ingestão leu `coralisland.wiki` em 2026-12-26. Os tipos de item foram relidos nessa wiki em 2026-12-27. A wiki Fandom permanece como conferência. O aplicativo não consulta a wiki em tempo de uso. Ícones seguem a ordem jogo local, wiki oficial e anexo manual quando ainda pendentes. As fontes são `game-icon`, `wiki` e `manual-icon`. O arquivo publicado fica em `catalog/icons/`. Item, receita ou termo sem arquivo fica com `iconStatus` `missing`. Ilustração representativa não é usada.

Os ícones, os nomes e os demais conteúdos de Coral Island pertencem aos respectivos titulares. O catálogo registra a fonte de cada arquivo. Esta publicação é de um guia comunitário não oficial e não concede licença sobre a arte do jogo.

O jogo instalado localmente tem prioridade para nomes e ícones. A wiki oficial rege os demais fatos e a Fandom só confere divergências. Texto localizado só é comprovado por demonstração do jogo. Os nomes em pt-BR deste catálogo vêm do `Game.locres` da instalação local, nas pastas `en` e `pt-BR`, ou da [conferência na tela do jogo](#conferência-na-tela-do-jogo). O cruzamento usa o inglês do catálogo, a chave e o contexto de cada tipo de termo. Texto de outro contexto não nomeia o termo. Capitalização diferente casa com o texto do jogo. Quando a chave automática não era única, o nome publicado foi conferido na revisão. A presença no arquivo de localização não prova a exibição, e campo vazio não prova que o jogo mostra o inglês. Por isso a captura só gera sugestões para revisão. O dump da localização não entra no repositório. Sem comprovação no jogo, usar lote manual com sugestões e campo livre ou pedir imagem, nunca ilustração representativa.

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

O catálogo publicado tem 1097 itens, 14 tipos de item, 570 vínculos item–tipo pelo campo Type da ficha, 108 receitas do menu Criação e 310 receitas de processamento.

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
- receitas de Dehydrator, Slime of transmutation, Slime of replication, Solar panel e Mushroom log incluídas no catálogo, com revisão da fonte oficial pendente quando a wiki não tem página ou tabela
- Slime of replication publicado por grupo, com rendimento 2 e tempo ausente, porque a tabela da Fandom varia o tempo por item
- uso artesanal na ficha do item, agora derivado da mesma fonte das receitas de processamento
- preço de venda só quando a página do item em `coralisland.wiki` informa o valor
- 7 conchas de praia com preço de venda: Cockle, Clam shell, Flame scallop, Junonia shell, Murex, Purple cowry shell e Sunray venus shell
- o nome de Ground beetle no inventário do jogo: Carabídeo

O semente permanece: Turnip, Cauliflower, Shrimp, Sake, Fish soup e os 9 utensílios. No texto do jogo, esses nomes em pt-BR são Nabo, Couve-flor, Camarão, Saquê, Sopa de peixe, Conjunto de Temperos, Faca de Chef, Tigela de Cerâmica, Grelha, Liquidificador, Panela, Frigideira de ferro, Forno e Frigideira.

Chaves especiais do jogo: Sprinkler I e Sprinkler II usam `SprinklerI` e `SprinklerII`. Dehydrator não tem `_name` em `DT_InventoryItems`; o texto Desidratador veio de outro namespace, inclusive `CookingUtensils`. Hydro I, Hydro III e Vortexanator I, II e III também casaram pelo inglês do inventário.

## O que ficou de fora

- Nome em pt-BR de `krakatoa` e `miranjani`. Os dois ficam `unconfirmed`, porque são cadastros duplicados de King Krakatoa e Princess Miranjani. A união está na [issue #144](https://github.com/thaifurforo/coral-compass/issues/144).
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
- Ícone sem arquivo próprio na wiki. A lista atual, com o motivo de cada pendência, está em [Ícones pendentes](#ícones-pendentes).
- Preço de venda ausente na fonte. Item sem preço na página da wiki fica sem preço publicado.
- Crop Price e Fish Price. O preço publicado é o preço base da wiki, sem o bônus de habilidade.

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
| Receita | 4 | 28 | 32 |
| Tipo de item | 14 | 0 | 14 |
| Nível da cidade | 0 | 5 | 5 |
| Grupo de ingrediente | 4 | 0 | 4 |
| Grau de presente | 4 | 0 | 4 |
| NPC com título | 4 | 0 | 4 |
| Qualidade | 0 | 1 | 1 |
| Total | 30 | 72 | 102 |

Os grupos são Any gem (Qualquer gema), Any bar (Qualquer barra), Any kelp (Qualquer alga) e Any kelp essence (Qualquer essência de alga). As quatro receitas de Slime of replication que produzem esses grupos usam o mesmo nome, porque no jogo a receita e o que ela produz são a mesma coisa. Os NPCs com título são Chieftain (Chefe), King Krakatoa (Rei Krakatoa), Princess Miranjani (Princesa Miranjani) e Queen Nanda Devi (Rainha Nanda Devi).

Outros 67 NPCs têm nome próprio sem título e mantêm a grafia original, com `preserved-name`, fonte `npc-preserved-name` e a chave ou a página de referência em `ptBrReference`. Esse estado não afirma que o nome foi conferido na tela.

Com isso, o catálogo tem 1667 termos `confirmed`, 72 `game-shows-english`, 67 `preserved-name` e 9 `unconfirmed`. Os pendentes são `krakatoa` e `miranjani`, tratados na [issue #144](https://github.com/thaifurforo/coral-compass/issues/144), e os 7 [desbloqueios compartilhados](#desbloqueios-compartilhados).

Cada termo com `ptBrSourceId` tem um só rastro `namePtBr` em `fieldTraces`, com essa mesma fonte. O rastro anterior foi substituído, porque o domínio aceita um rastro por campo.

## Desbloqueios compartilhados

Receita do menu Criação cujo desbloqueio não é um nível de Domínio aponta para um termo do tipo `unlock` em `unlockTermId`. O campo é opcional. `unlockText` continua com o original da fonte, e o `nameEn` do termo precisa ser igual a ele. O nível de Domínio continua em `unlockMasteryId` e `unlockLevel`, sem esse termo.

Os 7 textos vêm da tabela Crafting de `coralisland.wiki` e nenhum foi demonstrado na tela do jogo. Todos ficam `unconfirmed`: em pt-BR, o aplicativo mostra o original e o aviso. A presença do texto no arquivo do jogo não serve de confirmação.

| Termo | Original | Receitas |
|---|---|---:|
| `unlock-started-with` | Started with | 8 |
| `unlock-lings-lab` | Lings Lab | 3 |
| `unlock-oracles-chamber` | Develop at Oracle's Chamber, after unlocking underwater farming. | 7 |
| `unlock-underwater-farm` | Unlock underwater farm | 1 |
| `unlock-harvest-bronze-kelp` | harvest a Bronze kelp | 1 |
| `unlock-mine-bronze-ore` | mine a Bronze ore | 1 |
| `unlock-song-of-the-sea` | Complete Song of the Sea quest | 1 |
| Total | | 22 |

O nome Town Rank, no rótulo e nos avisos do Calendário, também continua em inglês nos dois idiomas até a conferência na tela. Ele fica nos textos da interface e não tem termo no catálogo.

## Auditoria de traduções e ícones

Execute `npm run audit:catalog` ou `node scripts/audit-catalog.mjs`. O comando lê o catálogo e os ícones locais, imprime os totais e grava `.ingest/audit-catalog.json` com ordem estável. A auditoria funciona sem rede e o relatório fica fora do Git.

Cada lacuna identifica a entidade, o campo e o motivo. O relatório distingue tradução sem confirmação, inglês registrado para revalidação, evidência insuficiente e fonte ausente. Para ícones, distingue a ausência de imagem no catálogo de um arquivo ausente ou inválido. A verificação local dos PNGs confere a assinatura, as dimensões, a presença de dados de imagem e a integridade dos blocos. Os desbloqueios de texto livre são agrupados pelo original e trazem os IDs das receitas. Para uma receita sem ícone próprio com produto no catálogo, o relatório registra o vínculo com o produto para reaproveitar sua imagem.

Na revisão da T-43, a auditoria confirmou os totais do inventário preliminar. Havia 95 termos sem confirmação, 72 registros de inglês para revalidar, 7 textos de desbloqueio usados por 22 receitas e 83 alvos de imagem, sendo 70 itens e 13 grupos. Outras 47 receitas tinham vínculo com o produto. A auditoria recalcula os totais a cada execução. Em `mvp-0.8.3`, há 60 alvos de imagem, sendo 53 itens e 7 grupos, e 42 receitas com vínculo com o produto. Há 9 termos sem confirmação, contando os 7 de desbloqueio. Os desbloqueios continuam também agrupados pelo original, como `texto-a-localizar`. Os 72 registros de inglês continuam listados em `englishReview`, porque a auditoria conta todo `game-shows-english`, inclusive o já conferido na tela.

## Ícones recuperados

A ingestão fica em `scripts/ingest-catalog-icons.mjs` e não acessa a rede. Os candidatos ficam no próprio script, com o termo, o endereço do arquivo na wiki e a evidência do vínculo quando o título do arquivo não é o nome do termo. A imagem de cada candidato é lida de `.ingest/icons/<termo>.png`, salva antes pela sessão do Chrome em 128 × 128, ou de `catalog/icons/`, se já publicada. O comando recusa imagem ilegível, sem vínculo comprovado ou com o nome de outro termo, grava as pendências em `.ingest/icon-pending.json` e não muda versão, data nem notas. Executar de novo não altera o catálogo.

Receita e item produzido contam como um só pedido e apontam para o mesmo arquivo. A fonte de cada imagem é a página do arquivo em `coralisland.wiki`, no registro `wiki-<termo>-file`.

Em `mvp-0.8.2` havia 130 registros `missing`: os 83 alvos do inventário inicial, 70 itens e 13 grupos, e as 47 receitas que esses itens produzem. Nenhum outro tipo de termo tem registro de ícone. Entraram 23 imagens, de 17 itens e 6 grupos, e 5 receitas passaram a usar a imagem do produto. Restam 102 registros `missing`: 53 itens, 7 grupos e 42 receitas.

- Itens: Decoy, Glue trap, Shock trap, Slime trap, Spring trap, Poplar seeds, Mahogany seeds, Mushroom tree seeds, Large buffalo milk, Large ostrich mayonnaise, Large century ostrich egg, Black sea urchin, Goat yogurt, Pickled bluecole, Pickled red reefbud, Pickled spring sealeaf e Pickled twinshade sealeaf.
- Grupos: Any sea scavengeable, Any tree seed, Any flower, Any ore, Any Monster Essence e Any Dried Scavengeables. A página Lake Temple liga `Dried_scavengeable.png` ao ingrediente Any dried scavengeable. O desenho é o mesmo pote de `221Seafood_jerky.png`, que a página Artisan Equipment chama de Dried Snack; o vínculo com o grupo vem da página, não do desenho.

A instalação local do jogo só tem os pacotes fechados, sem imagem de item aberta. Nada foi extraído dela.

### Ícones pendentes

| Termos | Quantidade | Motivo | Onde procurar |
|---|---:|---|---|
| Pickled labu, Pickled marinip, Pickled pink coralcap, Pickled pumpkin, Pickled sweet potato e Pickled wasabi | 6 itens | A página Artisan product pede um arquivo que não existe. `Pink_pickles.png` não diz de qual cultura é | Item no jogo |
| Maple tree, Oak tree, Pine tree, Poplar tree e Mahogany tree | 5 itens | A wiki não tem imagem das duas primeiras e mostra a pinha ou a semente no lugar das outras três | Árvore no jogo |
| Produtos secos e chips do Dehydrator | 42 itens e 42 receitas | A página Artisan Equipment mostra `221Seafood_jerky.png` como Dried Snack e Mushroom Chips, sem ligar a imagem a cada produto | Inventário do jogo, para confirmar se todos usam o mesmo ícone |
| Any gem, Any Fossil, Any Artifact, Any bar, Any kelp, Any kelp essence e Any Organic | 7 grupos | A wiki não tem imagem do grupo. Imagem de um membro não representa o grupo | Tela da receita no jogo |

## Ingestão

A ingestão dos itens de consulta e crafting fica em `scripts/ingest-consulta-crafting.mjs`, fora da interface. A ingestão das receitas do menu Criação fica em `scripts/ingest-criacao.mjs`. A ingestão das receitas de processamento fica em `scripts/ingest-processamento.mjs`. A ingestão das conchas de praia fica em `scripts/ingest-beach-shells.mjs`. A ingestão dos tipos de item fica em `scripts/fetch-item-type-scrape.mjs` e `scripts/ingest-item-types.mjs`. O scrape da wiki oficial usa o Chrome real com sessão local e `connectOverCDP`, como está em [AGENTS.md](../AGENTS.md). A ingestão seguinte lê só `.ingest/`. O scrape grava em `.ingest/item-wiki-ficha.json` o wikitext e os campos da ficha oficial — Type, preço de venda, restore, unlock, growth time, season, How to obtain e Gifting — mesmo quando o catálogo publicado ainda não usa esses campos. A leitura local do jogo fica em `scripts/extract-game-locres.py` e grava só em `.ingest/`. `node scripts/apply-game-ptbr.mjs --catalog <cópia> --captured-at <AAAA-MM-DD>` trabalha em uma cópia existente e recusa o catálogo publicado. O comando não muda versão, data nem notas e não promove termo pendente. Ele grava em `.ingest/game-ptbr-review.json` as sugestões, os casos para revisão e os conflitos da captura. A extração pede o pak, a chave AES e a DLL Oodle da máquina; esses valores não entram no repositório.

O efeito de cada ingestão sobre os nomes em pt-BR varia:

- `scripts/ingest-criacao.mjs`, `scripts/ingest-item-types.mjs` e `scripts/ingest-npc-gifts.mjs` recriam termos e restauram a decisão de idioma já publicada quando o id, o tipo de termo e o nome em inglês são os mesmos. Termo novo entra como `unconfirmed` até a revisão. `scripts/ingest-criacao.mjs` também mantém `unlockTermId` quando a receita continua com o mesmo `unlockText`; com outro texto, a receita fica sem o termo até a revisão.
- `scripts/ingest-consulta-crafting.mjs` não recria termo existente. Termo novo entra como `unconfirmed`.
- `scripts/ingest-processamento.mjs` mantém os termos existentes. Receita ainda sem nome confirmado recebe o nome, o estado e a fonte do grupo ou do item que produz, se ele já tiver nome `confirmed` ou `game-shows-english`.
- `scripts/ingest-beach-shells.mjs` grava nas 7 conchas e em Ground beetle o nome e o estado que o mapeador encontra na captura, mesmo que já exista um nome publicado.
- `scripts/ingest-mvp-catalog.mjs` recria o catálogo inteiro, com todos os termos `unconfirmed`, e não restaura nomes.

Essas ingestões gravam direto em `catalog/catalog.json`, com a versão fixa de cada script, menor que a publicada. Antes de publicar, confira a versão, a data e as notas do manifesto e revise o diff.
