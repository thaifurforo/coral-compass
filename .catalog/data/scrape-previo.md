# Captura prévia de dados e assets da wiki

**Classificação:** data
**Estado:** captura de texto e de ilustrações de personagem executada em 28/12/2026 pelos scripts do commit 98e1fd3, registrada em `.ingest/` (fora do Git). A conferência na Fandom está nesta página. A ingestão no catálogo segue pendente. Nenhum dado novo publicado.
**IDs:** RF-SCR.1 a RF-SCR.18, CA-SCR.1 a CA-SCR.19, P-SCR1 (aberta; a captura integral do texto é desvio da execução, não decisão da usuária) e P-SCR2 (decidida em 28/12/2026, em Decidido). Preserva os IDs PM, RF e CA existentes.

## Objetivo e limite

Definir a captura prévia de dados e assets da wiki oficial em `.ingest/` antes da ingestão, sem alterar o catálogo publicado, rodar no aplicativo ou consultar a wiki em uso. Cobre presentes nos quatro graus (inclusive fora do catálogo e universais), namorável, aniversário e ilustração de NPC, membros dos grupos "Qualquer…" e grupos aceitos pela Gosma de Replicação, semente (vínculo, custo, loja, rank), rendimento, crescimento, rebrota, estações, preços por qualidade, museu, templo (quantidade e qualidade), assets e a explicação de por que itens ou categorias ficaram de fora.

Fora: publicar dados, traduzir nomes, escolher ícone na UI, ler save/exportação pessoal, baixar a wiki inteira sem relação com as features e contornar o Cloudflare. A wiki oficial rege os fatos; a Fandom confere divergência, exceto nos presentes de NPC, que seguem a regra por par em `../features/npc-e-presentes.md` (Decidido); pt-BR só com texto do jogo; `.ingest/` fica fora do Git.

## Situação na captura

Conferido no código e em `catalog/catalog.json` (`mvp-0.8.0`) em 28/12/2026:

- Catálogo: 1.097 itens, 14 tipos, 570 vínculos item-tipo, 73 NPCs e 1.645 preferências (601 ama, 191 gosta, 340 não gosta, 513 odeia), 394 itens distintos, sem par duplicado nem grau neutro. Termos de 73 NPCs e 4 graus com `ptBrStatus: 'unconfirmed'` e `namePtBr` nulo; `CatalogNpc` é `{ id, termId }`. `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED = false`; leitura de save é de outra frente de trabalho. `catalog/README.md` exclui roupa, móvel, recado e cosmético, salvo receita publicada; tradução e ícones são das issues 132 e 135–138 (outra frente).
- Captura antiga (`item-wiki-ficha.json`, situação histórica): 1.097 páginas, 577 capturadas e 520 ausentes; das capturadas, 550 têm algum grau de presente, 5 têm o bloco `Gifting` vazio e 22 não têm o bloco; 570 tipos, 569 preços de venda, 545 `How to obtain`. O final guarda wikitext e `ficha` (tipos, infobox, preços, `unlockRequirements`, `growthTime`, `season`, `howToObtain`, `gifting`). A captura antiga guardava o HTML renderizado só no parcial `officialHtml`, e apagá-lo perdia prosa e lojas. A captura de texto de 28/12/2026 não guarda HTML (RF-SCR.3, ver Desvios). Os 89 itens de plantio têm `seed`, `seed_price` e `growth`; 46 têm `regrowth`. O HTML traz prosa e loja (Banana: rendimento de duas frutas, Sam's General Store no rank E), mas `extractOfficialFicha` não promove rendimento, loja, vínculo de semente nem tipo de página. A captura antiga usava `connectOverCDP` em `http://127.0.0.1:9222` e `/w/api.php` (sem `launch()`), partia de `catalog.items` e não tinha páginas de NPC, `Gifting`, namoráveis nem ilustração. Na VM em 28/12/2026, `coralisland.wiki/wiki/Villagers` deu HTTP 403 do Cloudflare e a Fandom `Villagers` deu 404; nada de namorável foi afirmado a partir dessa tentativa. Colisão: `Lily` lida como personagem e `Lily_(flower)` como item; o catálogo usa o override `Lily_(flower)` e a ingestão precisa validar o tipo de página.

## Conferência da T-49 (29/12/2026)

A captura oficial em `wiki-pages.json` contém [King Krakatoa](https://coralisland.wiki/wiki/King_Krakatoa) (página 2738, revisão 26964) e [Princess Miranjani](https://coralisland.wiki/wiki/Princess_Miranjani) (página 2737, revisão 26962). Os títulos `Krakatoa` e `Miranjani` não aparecem como páginas próprias nem como redirecionamentos no arquivo. `Module:Gifted item/data` (revisão 29242) só lista as grafias com título. Na ficha da princesa, `Heart Events` usa `Miranjani` e diz que ela se apresenta como princesa; na ficha do rei, `Gifts` lista `All Seashells` em `Love`, como nas sete fichas de concha que usam `Krakatoa` sem título. As sete fichas também usam `Miranjani` sem título, em linha com `All Seashells` em `Love` na página da princesa. A evidência da captura e a conferência na tela do jogo da [issue #144](https://github.com/thaifurforo/coral-compass/issues/144) sustentam os dois vínculos.

Conferência individual: nas 32 preferências abaixo, o grau nominal coincide entre `item-wiki-ficha.json` (27/12/2026) e `{{Gifted item}}` em `wiki-pages.json` (29/12/2026). Cada preferência conservou a fonte e o rastro da ficha do item. A linha geral `All Ocean Artisan` em `Like` na página da princesa não especifica graus para geleias individuais; as fichas explicitam `Love` para as nove geleias publicadas.

- **Rei Krakatoa, 12:** ama Clam shell, Cockle, Flame scallop, Junonia shell, Murex, Purple cowry shell e Sunray venus shell; gosta de Goldglow jam, Sea spud jam, Soka jam, Solar core e Sproutfruit jam.
- **Princesa Miranjani, 20:** ama Black beauty eggplant, Clam shell, Cockle, Coral tall kaya jam, De mer kaya jam, Flame scallop, Goldglow jam, Junonia shell, Kaya jam, Macapuno kaya jam, Murex, Olive jam, Purple cowry shell, Sea spud jam, Soka jam, Sproutfruit jam e Sunray venus shell; gosta de Arapaima, Archer e Solar core.

Os **15** presentes próprios de Miranjani na comparação histórica são os pares nominais oficiais entre os **525** itens encontrados nas duas fontes: 12 `love` e 3 `like`. O catálogo reúne **20** pares oficiais, acrescentando os cinco `love` fora da interseção: Coral tall kaya jam, De mer kaya jam, Kaya jam, Macapuno kaya jam e Olive jam. No catálogo anterior, os mesmos 20 pares estavam divididos entre 9 de `miranjani` e 11 de `princess-miranjani`. A união preserva os 1.645 pares publicados e deixa 71 NPCs em `mvp-0.8.5`.

## Medição dos presentes universais

Recontado com o mesmo método sobre duas capturas: a de 28/12/2026 (`.ingest/wiki-pages.json`, sem as páginas `Fish Test/...`) e a antiga (`.ingest/item-wiki-ficha.json`, só itens capturados). **Os números vigentes são os da captura nova.**

Captura nova (vigente):

- 443 itens do catálogo com universal visível: gosta 381, não gosta 58, odeia 4, ama 0. Desses, 139 não têm nenhuma preferência no catálogo.
- Universal neutro na ficha oficial: 71 itens do catálogo. O total de 73 páginas inclui Feather e Gesha coffee bean, que não são itens do catálogo. A visibilidade depende do grau selecionado pela regra por par.
- Linhas nominais nesses itens: 1.155, das quais 1.149 são de personagens do escopo (ver abaixo).
- Exceções neutras nomeadas: 333. Itens de gosta com alguma exceção, contando o neutro: 261. Itens de não gosta com exceção: 45 de 58; de odeia: 1 de 4.
- Fora do catálogo, com universal visível, e por isso não contados: Failed dish, Large starlet milk, Small starlet milk e Wild seeds.

Captura antiga (441):

- 441 itens: gosta 381, não gosta 57, odeia 3. 137 sem preferência. 329 exceções neutras. 1.155 linhas nominais. 71 universais neutros. 261 de gosta com exceção; 44 de não gosta com exceção.

Diferença, item por item (captura antiga para a nova):

- **Entram dois itens.** Ambos não estavam capturados na captura antiga (`officialCaptured: false`, sem `gifting`):
  - `polyphemus-moth` (Polyphemus moth): universal odeia; neutro Archie e Grog; gosta Eleanor. Sem preferência no catálogo.
  - `silver-arowana` (Silver arowana): universal não gosta; neutro Theo e Jim; gosta Bree e Eleanor; odeia Alice, Chaem, Leah, Millie, Paul, Randy e Suki. Sem preferência no catálogo.
- **Efeitos:** 441 + 2 = 443 itens; não gosta 57 + 1 = 58; odeia 3 + 1 = 4; sem preferência 137 + 2 = 139; exceções neutras 329 + 4 = 333 (Archie, Grog, Theo e Jim). As linhas nominais (1.155) não mudam, porque os dois itens não têm linha no catálogo.
- **Nada sai e nenhum grau muda** entre as duas capturas.
- Na contagem desta captura, a ficha `Lily (flower)` entrou entre os 443 pelo id `lily-flower`. Desde a T-61, a ingestão usa `lily` para a mesma ficha.
- Universal neutro: 71 nos itens do catálogo, nas duas capturas. A diferença de 73 para 71 é só o total de páginas (Feather e Gesha coffee bean, fora do catálogo).
- `Fish Test/Red snapper` e `Fish Test/Snakehead` são páginas de teste e ficam fora dos números.

### Escopo do universal e cálculo derivado

- **Escopo: 71 personagens distintos.** `Module:Gifted item/data` lista 72 nomes. Ratih e Judge Ross não estão no catálogo e ficam fora. Os 70 restantes estão no catálogo. Gort entra por decisão da usuária (ver Decidido), e o total é 71.
- **Entradas duplicadas:** a medição histórica excluiu `krakatoa` e `miranjani` como cadastros separados. Esses dois ids tinham 16 linhas nominais próprias, das quais 6 em itens universais visíveis. A [T-49](#conferência-da-t-49-29122026) reuniu os cadastros em 29/12/2026.
- **Pares:** os pares resolvidos pelo universal não são somados nesta página. A regra por par está em `../features/npc-e-presentes.md` (Decidido), e o cálculo dos pares é da ingestão (T-52, issue 149). Contagens de fonte: 443 itens com universal visível, 139 sem preferência, 333 neutros, 1.149 linhas nominais do escopo.
- Exemplos com a regra por par (Almond flour, Artichoke, kimchi, cevada e gigante): em `../features/npc-e-presentes.md`, Decidido.

### Por que os presentes ficam de fora hoje

1. **Causa principal comprovada — universal descartado.** `scripts/wiki-npc-gift-utils.mjs` tem `SKIP_NPC_TOKENS = ['universal', 'everyone', 'all', 'every villager', 'every character']`; `resolveNpcId` devolve nulo para eles, descartando a preferência universal dos 443 itens visíveis (441 na captura antiga) e deixando 139 sem preferência. `collectGiftPreferencesFromGifting` devolve `[]` sem `gifting` ou quando `!itemIds.has(itemId)`.
2. **Neutro descartado.** `parseGifting` lê `neutral`, mas `GIFT_GRADES = ['love', 'like', 'dislike', 'hate']` só aceita os quatro graus nomeados.
3. **Recorte de catálogo.** `fetch-item-type-scrape.mjs` e `ingest-npc-gifts.mjs` percorrem só `catalog.items`; item fora do catálogo não é capturado nem ingerido.
4. **Páginas de NPC fora da ingestão atual.** A ingestão lê só a seção `Gifting` dos itens e grava `{ id, termId }` para NPC, sem namorável nem ilustração. O que só aparece nas páginas de NPC fica de fora.
5. **Validação e consulta.** `validate-seed.mjs`, `catalog-load.ts` e `gift-consult.ts` exigem item conhecido, grau em um dos quatro nomes e par `npcId:itemId` único; conflito de par falha na ingestão.
6. **Categorias fora do recorte.** Roupa, móvel, recado, cosmético e outros não estão em `catalog.items`; presentes desses tipos são invisíveis nas duas pontas. A captura precisa medir a categoria, não supor.

Outros limites: 527 itens sem tipo (520 páginas ausentes na captura antiga + 7 capturadas sem `Type`); `ingest-mvp-catalog.mjs` fixa planta frutífera em 10 dias e 4 de rebrota e árvore frutífera em 28 dias e 4 de rebrota, com 89 fatos de `growthDays`, 46 `regrows` verdadeiros e 15 sem `townRankRequired`; `PlantingFact` não tem rendimento, custo da semente, loja nem vínculo de semente, e `seasons` é texto com vírgulas.

## Fatos conferidos em 28/12/2026

Conferidos com `node` sobre `.ingest/wiki-pages.json` (captura de texto, 28/12/2026), `.ingest/assets/manifest.json` e `catalog/catalog.json` de `main`, sem nova ida à wiki. Onde o valor não bate com o texto anterior, o valor certo está aqui e o desvio está em "Desvios".

| Fato | Origem (página, módulo ou arquivo) | Valor conferido |
|---|---|---|
| Data da captura de texto | `wiki-pages.json`, campo `capturedAt` | Execução em 28/12/2026, no horário local. O campo grava `2026-12-29` em UTC |
| Execução dos scripts | commit 98e1fd3; `wiki-pages.json` e `assets/manifest.json`, campo `fechamento` | Texto: 3.541 planejadas e capturadas, sem ausente nem bloqueado. Imagens: 263 planejadas, 259 capturadas e 4 ausentes; `fecha: true` nos dois. Uma tentativa anterior parou com HTTP 403, como previsto (relato da execução; não há registro guardado em `.ingest/`). |
| Arquivos iguais no worktree e no CAP | SHA-256 de `wiki-pages.json` e de `assets/manifest.json` | iguais nos dois locais |
| Páginas de artigo | namespace 0 | 1.237; 121 são redirecionamentos e 1.116 não |
| Predefinições | namespace 10 | 310 |
| Categorias | namespace 14 | 1.910 |
| Módulos | namespace 828 | 84, incluindo `Module:Gifted item` e `Module:Gifted item/data` |
| Wiki inteira em texto | soma dos quatro namespaces | 3.541 páginas; 5 com texto vazio, todas capturadas (linha abaixo) |
| Páginas com texto vazio | campo `wikitext` igual a "" | 5: `Game Map` (0), `Salmet` (0), `Template:Caught by category table` (10), `Category:Locations` (14) e `Module:Calendar crops/doc` (828). Existem na fonte, vazias, e ficam capturadas. O arquivo atual traz `semTexto: 0`, da versão anterior do script; a conta certa é 5. |
| HTML renderizado | campos de conteúdo da captura | nenhum; texto bruto, categorias e metadados (`pageid`, `revid` e `timestamp`) (desvio de RF-SCR.3, ver Desvios) |
| Páginas de personagem | `{{Infobox character` fora de comentário | 91; com o texto bruto seriam 92, porque `Dateable Character's Recommend` tem o infobox só dentro de `<!-- -->` |
| Personagens do catálogo com página | 73 entradas de `catalog.npcs` | 71 páginas distintas: `King Krakatoa` serve a `Krakatoa` e `Princess Miranjani` serve a `Miranjani`; essas duas entradas não têm página própria |
| Ilustrações de personagem | `assets/manifest.json` e extração do infobox | 263 pares personagem e arquivo, 263 chaves distintas; 259 arquivos capturados e 4 sem arquivo na resposta da API: `Etna full portrait.png`, `Lele icon.png`, `Raina icon.png` e `Tahat full portrait.png` |
| Aniversário sem data no catálogo | campo `birthday` em branco nas páginas de personagem | 9 de 73: Chieftain, Giu, Gong, Gort, Grog, Groo, Jack, Kira e Takeba |
| Jack e Kira | perfil do jogo (`{{Quote}}`) e texto da página | Jack: "He doesn't celebrate birthdays"; "do not celebrate birthdays for personal reasons". Kira: "they don't celebrate birthdays, or any other festivities"; "She doesn't celebrate birthdays" |
| Namoráveis do catálogo | campo `dateable` | 30 entradas, 29 pessoas distintas (Miranjani e Princess Miranjani são a mesma página); 43 entradas sem o campo |
| Namorável fora do catálogo | `Raina` | `dateable = Yes`; `Raina` não está em `catalog.npcs` |
| Valores de `dateable` | 91 páginas de personagem | só `Yes` ou campo ausente (61 páginas); nenhuma traz `No` |
| Comportamento do módulo oficial | `Module:Gifted item`, função `parseCharacters` | o módulo aplica seu geral aos personagens sem grau explícito. A união com a Fandom segue a [regra por par](../features/npc-e-presentes.md#regra-por-par-de-presente) |
| Almond flour | `{{Gifted item}}` em `Almond flour` | `like = universal`, sem outro grau; zero linhas em `giftPreferences` |
| Artichoke | `{{Gifted item}}` em `Artichoke` | `love = Jack`; `like = universal`; `neutral = Macy; Pablo`; `dislike = Leah; Raj; Scott`; as quatro linhas com NPC estão no catálogo |
| Página `Gifting` | título de página | não existe. `==Gifting==` é seção de 566 páginas; `{{Gifted item}}` está em 561, das quais 559 sem contar `Fish Test`. Os módulos capturados não citam `Gifting` |
| Presentes fora do catálogo | páginas com `{{Gifted item}}` cujo nome não é item do catálogo | 8: Feather, Gesha coffee bean, Large starlet milk e Small starlet milk (`Animal product`); Failed dish (`food`); Wild seeds (`Seed`); Fish Test/Red snapper e Fish Test/Snakehead (páginas de teste, descartadas) |
| Categoria inteira fora | tipos dos 6 itens válidos | `Animal product` já tem 24 itens no catálogo; `Seed` não é tipo do catálogo (sementes não viram itens, P-REF2); `food` não é tipo do catálogo |
| Itens do catálogo sem página de mesmo nome | título normalizado | 517 de 1.097; ver a conferência abaixo |
| Lily | `Lily` (infobox `character`) e `Lily (flower)` (infobox `item`, `\|title = Lily`) | a página do item é `Lily (flower)`; semente `Lily seeds`, `seed_price = 60`, rank D |
| Lírio no catálogo antes da T-61 | `catalog.json` | `lily`: plantio, grupos `any-flower` e `any-organic`, venda e qualidade. `lily-flower`: preferências de Charles e Yuri (odeia), uso artesanal (abelheira, mel de lírio), ícone e tipo. As duas entradas representam a mesma flor; o ícone antigo de `lily` vinha da página da personagem. |
| Gosma de Replicação | `Cultivation artisan`, seção "Slime of Replication" | aceita gemas (`gem`), artefatos (`artifact`), fósseis (`fossils`), minérios (`ore`), metais (`metals`), alga (`kelp`) e essência de alga (`Kelp Essences`); o tempo depende do preço do item e o mais raro demora mais; não há tabela |
| Grupos aceitos pela Gosma (seção 7) | comparação com os 8 candidatos | 7 aceitos: seis por correspondência direta de nome (`any-gem`, `any-fossil`, `any-artifact`, `any-ore`, `any-kelp` e `any-kelp-essence`) e `any-bar` por inferência a partir de "metals", a confirmar. `any-monster-essence` não aparece na página |
| `any-edible-ingredient` | categoria `Edible ingredients` | 368 páginas; 366 estão no catálogo; fora: Large starlet milk e Small starlet milk. Todas têm `health` na ficha. A categoria vem da predefinição de infobox (`Infobox item` e `Infobox crop`: `{{#if:{{{health\|}}}\|...Edible ingredients}}`) |
| Plantio: semente, custo e loja | ficha das 89 páginas de produto | 89 com `seed`, 89 com `seed_price` numérico e 89 com `{{Shop availability}}` |
| Plantio: crescimento e rebrota | `growth` e `regrowth` da ficha, comparados com `plantingFacts` | 89 de 89 batem em crescimento; 46 têm `regrowth`, igual aos 46 fatos com rebrota |
| Rendimento na prosa | frase com `yield` nas 89 páginas | 19 frutíferas: 12 dizem "two fruits" e 7 dizem "3 fruits"; todas são `fruit-plant` (12) ou `fruit-tree` (7). As outras 70 não têm rendimento na prosa e ficam `missing` |
| Banana | página `Banana` | `seed` = Banana seedling; `seed_price` = 800; `{{Shop availability}}`; Sam's General Store na prosa; `rank = E`; `growth` 10; `regrowth` 4; duas frutas por colheita |
| Grupos "Qualquer…" (categorias) | categorias da wiki comparadas com o catálogo | diferenças em "Grupos" abaixo |
| Conferência na Fandom | `fandom-gift-categories.json` e `compare-fandom-gifts.mjs` | 525 itens em comum; 71 personagens; ver "Conferência na Fandom" |

### Grupos: diferenças por categoria

A comparação usa a categoria da wiki com o nome do grupo (o script `analyze-wiki-pages-3.mjs` faz isso para 15 grupos). Ela é só referência. A categoria cobre parte dos membros e não prova a lista oficial. Nenhum membro deve sair por falta de página.

- `any-fish`: 69 no catálogo; categoria `Fishes` com 29 páginas, sendo 2 de teste. Só 27 batem. 42 membros do catálogo não estão na categoria.
- `any-mussel`: 5 no catálogo; categoria com 1 página. Faltam na categoria `zebra-mussel`, `green-lip-mussel`, `horse-mussel` e `duck-mussel`.
- `any-milk`: 6 no catálogo; categoria com 8, sendo 2 fora do catálogo (Large e Small starlet milk). Os 6 batem.
- `any-vegetable`: 42 no catálogo; categoria com 43. Falta `black-beauty-eggplant` no catálogo.
- `any-clam`: 10 no catálogo; categoria com 9. Só no catálogo: `giant-clam`.
- `any-mushroom`: 7 no catálogo; categoria com 6. Só no catálogo: `sea-mushroom`.
- `any-flower`: 31 em cada lado. A diferença `lily-flower` e `lily` é efeito de nome: as duas entradas reúnem a mesma página.
- `any-fruit`, `any-honey`, `any-egg`, `any-coconut`, `any-flour`, `any-cheese`, `any-oil` e `any-mayonnaise`: batem.
- Os demais grupos (`any-insect`, `any-sea-scavengeable`, `any-organic` e outros) não têm categoria mapeada no script e ficaram sem comparação.

### Conferência dos 517 itens sem página de mesmo nome

A [entrega (b) de completude dos presentes](completude-presentes.md#itens-já-publicados-e-linhas-de-gifts) atualiza a situação dos 517 IDs após a T-61 e a #194; o levantamento abaixo é histórico.

Conferência local em Node.js sobre `wiki-pages.json` e os 1.097 itens do catálogo. A fila tem 517 IDs sem título igual após normalizar caixa, espaços e sublinhados. Para ficha alternativa, conferimos redirecionamentos, título do infobox, sufixos, overrides e grafias, exigindo identidade compatível com o tipo e o contexto. Para tabela, conferimos nomes de células e links e aceitamos variantes quando o ícone e a linha identificam o item. Comentários ficam de fora. A [evidência por ID](scrape-previo-itens.csv) registra o tipo e os grupos publicados, a página oficial e a linha encontrada.

- **0 fichas sob outro título confirmadas** para os 517 IDs.
- **379 itens com evidência em tabela:** 374 por célula ou link compatível e 5 identificados pelos ícones nas linhas de `Slamet`, `King Krakatoa` e `Tahat` (armadilha rasteira, aroma de animais aquáticos flutuantes e três tamanhos de isca). Entre os 374 estão `Gold fish` na lista de artefatos, `Giant clam` na tabela `Types` de `Clam (group)` e `Sprinkler I` por link em `Quest`.
- **138 sem ficha ou tabela confirmada**, incluindo `brussel-sprout`, que tem uso em receita confirmado. A contagem cobre as evidências examinadas no texto capturado. Não comprova ausência de menção em prosa ou de linhas geradas por predefinições.

| ID do catálogo | Evidência |
|---|---|
| `gold-fish` | `Gold fish` (Peixe de ouro): `any-artifact`, doável, preço único 97. A tabela `Artifact` traz `Gold fish`, o ícone `A Gold Fish.png` e 97. |
| `goldfish` | `Goldfish` (Peixinho-dourado): tipo `fish`, `any-fish`, preço básico 70 e qualidades. Tem ficha oficial própria de peixe; já estava fora da fila. |
| `brussel-sprout` | `Brussel sprout` (Couve-de-bruxelas): ingrediente e uso artesanal no Pote de Conserva para `pickled-brussel-sprouts`, com ícone próprio. Não tem tipo, grupo, oferta nem grau de presente publicado. A receita na página `Pickled brussel sprouts` usa `items = Brussel sprout`. |
| `brussel-sprouts` | `Brussel sprouts` (Couve-de-bruxelas): tipo `scavengeable`, grupos `any-vegetable` e `any-organic`, oferta `winter-sesajen`, uso na composteira e cinco preferências publicadas. A ficha oficial é a do plural. Aaliyah usa a grafia `Brussels sprouts` na sua tabela. |
| `lily` e `lily-flower` | Ambos se referem à ficha `Lily (flower)` e estão fora da fila. `lily` guarda plantio, grupos, venda e qualidade; `lily-flower` guarda presentes, uso artesanal, ícone e tipo. `Lily` sem sufixo é personagem. |

**Decidido em 29/12/2026 — [T-61](https://github.com/thaifurforo/coral-compass/issues/171):** a Couve-de-bruxelas tem uma ficha oficial (`Brussel sprouts`) e um item de inventário no texto do jogo (`54102`). Fica `brussel-sprouts`, com o ícone e os fatos da ficha e o uso em conserva do id antigo. O id da receita permanece. O Lírio fica em `lily`, com a imagem de `Lily (flower)` e os fatos dos dois cadastros. Charles e Yuri odeiam a flor. A personagem Lily permanece em Presentes. Os ids antigos continuam aceitos na leitura e na importação do estado pessoal.

Há dados de presentes nas tabelas oficiais. Pelo menos 41 itens da fila aparecem pelo nome em seções `Gifts` de personagens. Por exemplo, Agung e Princess Miranjani odeiam `Giant isopod`. `Universal Gifts` traz regras gerais por grupo; `Gem`, `Artifact`, `Fossil` e `Fish` também trazem regras ou exceções na prosa. A ingestão precisa conferir a aplicabilidade desses dados por par. A revisão de 2023 de `Universal Gifts`, por exemplo, diverge da ficha oficial de `Barley`. Os 415 itens da fila com dado na Fandom não são 415 ausências oficiais. Vale a [regra por par](../features/npc-e-presentes.md#regra-por-par-de-presente).

Na captura, 74 páginas de personagem têm linhas na seção `Gifts`, inclusive as de gigantes como Giu, Etna, Olan e Queen Nanda Devi. A de Takeba não lista itens. Gort não tem seção `Gifts` ativa: ela só existe dentro de comentário. O [levantamento de grupos](../features/npc-e-presentes.md#grupos-na-captura-oficial) cobre essas 74 páginas. A comparação com a Fandom abaixo leu só as fichas de item; os totais de divergência podem mudar na ingestão.

### Conferência na Fandom (28/12/2026)

Pedida pela usuária. O script `compare-fandom-gifts.mjs` (protótipo em `.ingest/`, fora do repositório) lê o cache local `.ingest/fandom-gift-categories.json`, sem rede, e a captura oficial `wiki-pages.json`. Compara com `catalog/catalog.json` do worktree (já com a issue 144) e grava `.ingest/fandom-gift-diff.json`. As categorias da Fandom são "Loved / Liked / Neutral / Disliked / Hated gift by <personagem>" e "Item universally <grau>".

Números:

- **Itens:** 559 itens oficiais com `{{Gifted item}}` (sem redirecionamento e sem `Fish Test`); 1.104 itens com categoria de presente na Fandom; **525 em comum**.
- **Personagens:** 71 no escopo. **Takeba** não tem categoria de presente na Fandom: as três páginas que citam o nome são a própria página e subpáginas. Fica sem dado próprio na comparação. **Raina** aparece só na Fandom e não está no catálogo.
- **Pares iguais:** 32.686 de 36.750 (70 personagens × 525 itens), **88,94%**. O total de 36.750 exclui Takeba, que não tem dado na Fandom, e inclui o Gort. Correspondência parcial de `fairy rose` (Miranjani, gosta e ama) conta como igual, porque um dos dois graus coincide com a regra geral.
- **Pares diferentes:** 4.064, incluídos os 83 do Gort. Desses, 733 vêm da regra do personagem e 3.331 da regra geral dos 48 itens abaixo, na comparação dos 70 personagens.
- **Presentes próprios na wiki oficial:** Nanda Devi 6, Olan 5, Etna 12, Slamet 5, Tahat 12, Giu 2, Gort 2 (explícitos) e Miranjani 15. Nesses personagens, a diferença concentra-se no que a Fandom lista como próprio. A Fandom lista para cada personagem quase todo item comum (522 de 525) como presente explícito, por isso essa coluna sozinha não diz nada.
- **Miranjani:** a Fandom traz **51** itens que ela ama (categoria "Loved gift by Miranjani"). A wiki oficial tem 15 presentes próprios dela nesse recorte comum às duas fontes; veja a [conferência da T-49](#conferência-da-t-49-29122026) para os 20 publicados.
- **Conflito interno da Fandom:** `fairy rose` tem gosta e ama para Miranjani nas categorias. Ver a proposta em [Decidido](../features/npc-e-presentes.md#decidido).
- **Gort na Fandom:** 54 ama, 522 gosta, 215 neutro, 186 não gosta, 124 odeia (contagem de categorias de itens, sem a regra geral). A decisão da usuária está em Decidido.

Regra geral diferente em 48 itens: 16 com graus discordantes, 29 com regra só na Fandom e 3 com regra só na oficial. São números da comparação entre `{{Gifted item}}` e as categorias da Fandom. A publicação segue a [regra por par](../features/npc-e-presentes.md#decidido).

| Item | Regra geral oficial | Regra geral na Fandom |
|---|---|---|
| amaranth | like | dislike |
| artichoke kimchi | sem regra | like |
| bamboo shoot kimchi | sem regra | like |
| barley | like | dislike |
| barley beer | neutral | like |
| beer | neutral | like |
| beet kimchi | sem regra | like |
| bell pepper kimchi | sem regra | like |
| black beauty eggplant kimchi | sem regra | like |
| bluecole kimchi | sem regra | neutral |
| bok choy kimchi | sem regra | like |
| brussel sprouts kimchi | sem regra | like |
| carrot kimchi | sem regra | like |
| cauliflower kimchi | sem regra | like |
| celery kimchi | sem regra | like |
| chard kimchi | sem regra | like |
| coffee | neutral | like |
| corn kimchi | sem regra | like |
| cucumber kimchi | sem regra | like |
| daffodil | neutral | like |
| eggplant kimchi | sem regra | like |
| garlic kimchi | sem regra | like |
| ginger kimchi | sem regra | like |
| ginseng kimchi | sem regra | like |
| green tea | neutral | like |
| helixpur blossom honey | like | neutral |
| kale kimchi | sem regra | like |
| large gesha coffee | neutral | like |
| lettuce kimchi | sem regra | like |
| mango | like | neutral |
| marinethorn blossom honey | like | neutral |
| nutty sap | sem regra | like |
| okra kimchi | sem regra | like |
| papaya juice | like | neutral |
| pear juice | like | sem regra |
| petalia honey | like | neutral |
| pickled eggplant | like | neutral |
| plum jam | like | sem regra |
| potato kimchi | sem regra | like |
| radish kimchi | sem regra | like |
| red cabbage kimchi | sem regra | like |
| red reefbud kimchi | sem regra | neutral |
| sea spud jam | neutral | sem regra |
| shallot kimchi | sem regra | like |
| soybean | like | dislike |
| turnip kimchi | sem regra | like |
| watercress kimchi | sem regra | like |
| wheat | like | dislike |

Diferenças por personagem (ordenadas pelo total de diferenças; "na regra do personagem" é a parte que não vem da regra geral):

| Personagem | Próprios no oficial | Iguais (de 525) | Diferentes | Diferentes na regra do personagem |
|---|---:|---:|---:|---:|
| Nanda Devi | 6 | 424 | 101 | 53 |
| Olan | 5 | 426 | 99 | 51 |
| Etna | 12 | 427 | 98 | 50 |
| Slamet | 5 | 428 | 97 | 49 |
| Tahat | 12 | 430 | 95 | 47 |
| Giu | 2 | 440 | 85 | 37 |
| Gort | 2 | 442 | 83 | 35 |
| Miranjani | 15 | 445 | 80 | 32 |
| Scott | 77 | 447 | 78 | 32 |
| Denali | 15 | 456 | 69 | 21 |
| Theo | 49 | 457 | 68 | 20 |
| Raj | 49 | 458 | 67 | 19 |
| Sam | 28 | 459 | 66 | 19 |
| Agung | 14 | 460 | 65 | 17 |
| Eva | 49 | 460 | 65 | 18 |
| Krakatoa | 12 | 460 | 65 | 17 |
| Aaliyah | 52 | 463 | 62 | 15 |
| Leah | 102 | 464 | 61 | 14 |
| Ben | 26 | 465 | 60 | 12 |
| Alice | 39 | 466 | 59 | 11 |
| Walter | 28 | 466 | 59 | 11 |
| Cho Oyu | 15 | 468 | 57 | 9 |
| Semeru | 5 | 469 | 56 | 8 |
| Yuri | 41 | 469 | 56 | 9 |
| Zarah | 12 | 470 | 55 | 7 |
| Erika | 44 | 471 | 54 | 6 |
| Pablo | 96 | 471 | 54 | 8 |
| Rysy | 12 | 471 | 54 | 6 |
| Bree | 48 | 472 | 53 | 5 |
| Connor | 8 | 472 | 53 | 6 |
| Macy | 93 | 472 | 53 | 7 |
| Noah | 15 | 472 | 53 | 5 |
| Dinda | 9 | 473 | 52 | 4 |
| Dippa | 44 | 473 | 52 | 5 |
| Gong | 15 | 473 | 52 | 4 |
| Jim | 36 | 473 | 52 | 4 |
| Paul | 63 | 473 | 52 | 4 |
| Rafael | 13 | 473 | 52 | 4 |
| Suki | 36 | 473 | 52 | 4 |
| Charles | 38 | 474 | 51 | 5 |
| Chieftain | 3 | 474 | 51 | 3 |
| Emily | 10 | 475 | 50 | 3 |
| Groo | 2 | 475 | 50 | 2 |
| Joko | 20 | 475 | 50 | 2 |
| Kenny | 27 | 475 | 50 | 3 |
| Ling | 6 | 475 | 50 | 2 |
| Oliver | 17 | 475 | 50 | 2 |
| Sunny | 57 | 475 | 50 | 3 |
| Archie | 18 | 476 | 49 | 1 |
| Betty | 20 | 476 | 49 | 2 |
| Eleanor | 29 | 476 | 49 | 1 |
| Frank | 13 | 476 | 49 | 1 |
| Grog | 4 | 476 | 49 | 1 |
| Jack | 36 | 476 | 49 | 3 |
| Kira | 5 | 476 | 49 | 1 |
| Lily | 77 | 476 | 49 | 4 |
| Luke | 8 | 476 | 49 | 1 |
| Mark | 7 | 476 | 49 | 1 |
| Millie | 33 | 476 | 49 | 1 |
| Randy | 33 | 476 | 49 | 2 |
| Surya | 8 | 476 | 49 | 1 |
| Valentina | 12 | 476 | 49 | 1 |
| Wataru | 12 | 476 | 49 | 1 |
| Anne | 32 | 477 | 48 | 1 |
| Antonio | 1 | 477 | 48 | 0 |
| Chaem | 32 | 477 | 48 | 0 |
| Emma | 12 | 477 | 48 | 0 |
| Zoe | 16 | 477 | 48 | 0 |
| Wakuu | 8 | 478 | 47 | 0 |
| Nina | 22 | 479 | 46 | 0 |

Takeba fica fora da tabela e da soma: não tem categoria nominal de presente na Fandom.

### Desvios

- **RF-SCR.3 (HTML renderizado):** não foi guardado na captura de 28/12/2026. As páginas têm só wikitext e metadados. Módulos e predefinições foram guardados como wikitext. O requisito pede HTML; é desvio dele.
- **P-SCR1 (escopo da captura de texto):** a captura de texto cobriu a wiki inteira (3.541 páginas). Foi escolha de execução, feita depois da autorização do scrape e contra a recomendação de capturar só a união necessária. Não é decisão da usuária. As ilustrações ficaram só em personagens. O custo da captura de texto frente à união de alvos não ficou gravado; a comparação não é verificável no `.ingest/`.
- **Página de personagem:** 92 no texto bruto e 91 fora de comentário. O manifesto de imagens tinha 272 entradas por causa da página `Dateable Character's Recommend`, que repetia cinco arquivos e tinha o infobox só em comentário. Sem ela, são 263 pares.
- **Imagens ausentes:** o manifesto antigo marcou 8 entradas como ausentes. Duas (`Denali portrait.png` e `Princess Miranjani portrait.png`) existem sob a grafia com sublinhado (`Denali_portrait.png` e `Princess_Miranjani_portrait.png`), que a mesma execução capturou. O protótipo indexava a resposta pela grafia normalizada; quando as duas grafias estavam no mesmo lote, a chave com espaço se perdia. A captura nova normaliza as chaves antes de consultar. Ficam 4 sem arquivo na API.
- **Lista de personagens (RF-SCR.4, CA-SCR.16):** `Module:Gifted item/data` lista 72 nomes. `Ratih` e `Judge Ross` estão na lista e fora do catálogo; `Ratih` tem página com a frase "does not have gifting preferences" e `Judge Ross` não tem infobox. `Gort` está no catálogo e fora da lista. Ele não tem seção `Gifts` ativa: ela só existe dentro de comentário. Ele entra por decisão da usuária. Escopo: 71 personagens.
- **`Krakatoa` e `Miranjani`:** a captura contou 71 páginas de personagens do catálogo, pois os dois cadastros sem título não tinham página própria. A [T-49](#conferência-da-t-49-29122026) resolveu as duplicatas em 29/12/2026.
- **Página `Gifting`:** não existe. As menções nos documentos do repositório foram corrigidas para a seção `==Gifting==` e para `{{Gifted item}}`.
- **Rendimento:** 12 frutíferas com dois e 7 com três (19 no total). O número anterior, 13 e 6, estava errado.
- **Texto igual ao do protótipo (relato da execução):** não verificado de forma independente. O worktree e o CAP têm o mesmo `wiki-pages.json` (SHA-256); a saída do protótipo não foi guardada separadamente, então essa comparação não foi feita.
- **Resumo `semTexto`:** o arquivo atual traz `semTexto: 0`, gerado pela primeira versão do script, que fixava o número. A versão atual conta e lista os títulos (5 nesta captura).
- **Enumeração e 403 (correção de código):** a versão anterior congelava a lista de títulos depois da primeira conclusão, e por isso não via página nova ou removida. A versão atual refaz a enumeração a cada execução; o cursor só retoma enumeração interrompida; página removida sai do cache e do resultado. Em 403 no texto, grava os títulos pendentes como `blocked` e os namespaces ainda não enumerados como incompletos, na lista do parcial. O arquivo atual foi gerado antes dessa correção; a próxima execução o substitui.

### Proposta a partir dos fatos (não decidida)

- **Aniversário de Jack e Kira:** `birthday` fica `missing` nas duas fichas, como a wiki diz. Texto proposto para a ficha: "Não comemora aniversários." Não é decisão da usuária: a regra vale só para esses dois, com o motivo da própria página.
- **Lírio:** em 29/12/2026, a T-61 reuniu `lily-flower` em `lily`. O vínculo de tipo e o uso na abelheira foram deduplicados; a flor recebeu seu ícone e os presentes publicados para Charles e Yuri.
- **Gosma:** com os 7 grupos aceitos (seis por nome e `any-bar` por inferência), os candidatos sem uso passam de 176 para 173. A diferença são 3 itens cuja única ligação com a Gosma era o grupo `any-monster-essence`, que a página da Gosma não cita. O número depende de `any-bar` ser confirmado.

## Decidido

Decisões de 28/12/2026 que afetam a captura:

- Captura prévia antes da refatoração; refatoração só no recorte que fizer sentido.
- Presentes: validar os quatro graus, carregar o que falta e apontar ausências com evidência. O escopo tem 71 personagens (70 do módulo presentes no catálogo, mais Gort) e segue a [regra por par](../features/npc-e-presentes.md#decidido). Aba Presentes no padrão da Busca, com filtro namorável, ficha do NPC e ilustração; RF-PN e CA-PN proposta.
- Calendário e colheita: lucro mínimo = valor base × rendimento, inclusive rebrota, menos custo da semente; árvore frutífera em uma estação de fruta inteira (P-CAL.1). Rendimento sem fonte conta como 1, com indicação na tela (P-SCR2). A PM-04 foi incorporada e substitui a CA-74. A ficha de colheita mostra estações de plantio e produção, tempo até a primeira e a próxima colheita e tipo.
- Wiki oficial rege os fatos; a Fandom confere divergência, exceto presentes de NPC (regra por par em `../features/npc-e-presentes.md`, Decidido); pt-BR só com texto do jogo; UI não calcula, classifica, traduz nem escolhe ícone pelo id; dado não é inventado e `.ingest/` não entra no Git.
- Aniversário de NPC: entra na captura das páginas de NPC, com estação, dia, status e fonte. Sem dado, "não informado".
- Grupos "Qualquer…": conferir a lista de membros de cada grupo na wiki, com prioridade para `any-edible-ingredient` (0 membros hoje). Membro sem fonte não é inventado. A lista de grupos aceitos pela Gosma e o tempo também são conferidos na wiki.
- Sementes não viram itens agora (P-REF2). O vínculo, o custo, a loja e o rank ficam no fato de plantio.
- Rendimento sem fonte: o catálogo guarda o dado como ausente (`missing`). O Service conta 1 unidade no lucro mínimo, com indicação na tela. Pendência: validar com a usuária os rendimentos reais e depois atualizar os dados. Custo da semente ausente continua sem lucro calculado.

## Proposta

Os 443 itens universais visíveis saem da extração local da captura de 28/12/2026 e da captura antiga, sem captura nova. A captura de texto de 28/12/2026 cobriu a wiki inteira em wikitext (ver Desvios, P-SCR1): inclui `Module:Gifted item` e `Module:Gifted item/data`, as páginas de personagem, os itens com `{{Gifted item}}` e as páginas de plantio e de grupo.

- `Gifting`: não é página. É a seção `==Gifting==` das páginas de item, com `{{Gifted item}}` (561 páginas).
- NPCs: 91 páginas de personagem, com nome em inglês, namorável, aniversário (estação e dia), imagem e wikitext (sem HTML, ver "Desvios").
- Itens: todos os citados nos quatro graus, inclusive fora do catálogo; páginas faltantes ou com campo ausente; sementes dos 89 fatos e itens do relatório; wikitext (HTML só se a extração precisar, registrado como desvio).
- Plantio: tabelas de cultura, planta e árvore frutíferas e páginas de produto e semente; por produto, semente, custo, lojas e requisito, rank, rendimento, crescimento, rebrota e estações (plantio e produção separadas quando publicadas).
- Grupos "Qualquer…" e Gosma: lista de membros de cada grupo, com prioridade para `any-edible-ingredient`; grupos aceitos pela Gosma e o tempo, conferidos na wiki.
- Assets: ilustração de cada NPC e imagens de itens, sementes e ilustrações novos; não baixar a wiki inteira nem refazer ícone existente (issues 135–138).

### Arquivos em `.ingest/`

Fora do Git; a captura não altera `catalog/catalog.json`, `catalog/icons/` nem arquivo versionado.

| Arquivo | Conteúdo |
|---|---|
| `wiki-pages.json` / `wiki-pages.partial.json` | Captura de texto de `scripts/fetch-wiki-pages.mjs`: artigo, predefinição, categoria e módulo, com wikitext, categorias, revisão e redirecionamento. O parcial é gravado a cada lote, e a retomada não refaz página válida. O fechamento fica em `fechamento`. Depois de um 403, o parcial traz `bloqueio`, com os títulos pendentes como `blocked` e os namespaces incompletos. |
| `assets/npc/` e `assets/manifest.json` | Ilustrações de personagem de `scripts/fetch-npc-assets.mjs` e manifesto por imagem: personagem, arquivo, status, URL, dimensões, tipo, SHA-1, SHA-256 e data. |
| `item-wiki-ficha.json` e `item-type-wiki.json` | Captura antiga dos itens do catálogo (`fetch-item-type-scrape.mjs`). Fica como está. |
| `coverage-manifest.json`, `wiki-gifting.json`, `wiki-planting.json`, `missing-items-report.json` e `scrape-report.json` | Previstos nesta proposta, ainda não gerados. Os fatos já conferidos estão em "Fatos conferidos em 28/12/2026". |

### Manifesto, lotes, Cloudflare e Chrome real

O manifesto nasce antes da primeira requisição com catálogo, presentes nas seções `Gifting` dos itens e `Gifts` dos NPCs, personagens, 89 produtos com sementes e assets. Cada alvo tem origem, título resolvido com redirecionamento, tipo esperado, status (`planned`, `captured`, `missing-page`, `mismatch`, `blocked`, `skipped`), campos, URL, data e erro. Fecha em `planejados = capturados + ausentes + bloqueados + ignorados`, com motivo explícito.

Lotes usam `connectOverCDP` e `/w/api.php` (`action=query`, `prop=revisions`, `action=parse`, `prop=text`), sem `launch()` nem HTTP direto à wiki: 40 títulos e pausa de 700 ms, configuráveis; erro transitório tem tentativa limitada crescente. Parcial atômico após cada lote; a retomada valida o esquema por página e usa o título canônico; mudar a data não apaga página válida e só se refaz o que falta, falhou ou está velho. A enumeração de títulos é refeita a cada execução; o cursor só retoma enumeração interrompida, e página que sumiu da wiki sai do cache e do resultado. Título ausente vira `missing-page` com motivo; redirecionamento é resolvido e registrado. Tipo é validado por infobox e tipo declarado; colisão usa o override e, se persistir, vira `mismatch`. HTTP 403 do Cloudflare interrompe lote e execução: preserva o parcial, marca os títulos pendentes como `blocked` (com HTTP 403, página e horário) e os namespaces não enumerados como incompletos, e mostra mensagem em português pedindo verificação no Chrome; sem retentativa agressiva nem contorno; na VM, registra o motivo e pula a captura ao vivo.

Implementação: `scripts/wiki-capture-utils.mjs` tem as partes puras (continuação, retomada, extração do infobox, status `informed`/`missing`, nome de arquivo, fechamento, reação a 403, registro de bloqueio, poda do cache e resumo de texto vazio), testadas em `scripts/wiki-capture-utils.test.mjs`. `scripts/wiki-capture-io.mjs` faz a chamada à API e a gravação atômica, com testes sem rede em `scripts/wiki-capture-io.test.mjs`. `scripts/wiki-capture-texto.mjs` é a orquestração da captura de texto, com a API e a raiz injetadas; `scripts/wiki-capture-texto.test.mjs` testa, em diretório temporário, a retomada, o fechamento, a gravação em disco, o 403 e a execução entre duas capturas. `scripts/fetch-wiki-pages.mjs` e `scripts/fetch-npc-assets.mjs` são os dois roteiros e reusam `connectOfficialWiki`. Os protótipos de análise ficaram em `.ingest/`, fora do repositório.

A usuária abre o Chrome real com `--remote-debugging-port=9222` e perfil dedicado, fora do repositório e do dia a dia; abre `https://coralisland.wiki`, passa pelo Cloudflare e confirma; mantém a janela e repete a verificação se o desafio voltar; se confirmar pt-BR, fornece pak, chave AES e DLL Oodle por variável de ambiente ou argumento local, nunca no repositório. O agente roda scripts, conecta ao Chrome, lê `/w/api.php`, controla lotes, pausas, retomada e parciais; monta manifesto, extrai campos do bruto, baixa e valida assets, confere contagens e gera relatórios; confere a Fandom quando responder, sem bloquear a wiki oficial; para e pede ajuda no bloqueio, sem passar pelo Cloudflare por conta própria.

### Relatórios, assets e extração local

O relatório de faltantes cruza a união dos presentes e universais com o catálogo e fecha itens distintos e pares (conflito de grau é listado, não sobrescrito), agrupando por tipo, grau e lacuna de campo; categoria inteira fora só com evidência. Entram os 443 universais da captura nova (441 na antiga), com 139 sem preferência e 261 com exceção no gosta. Assets vão em `.ingest/assets/<tipo>/<slug>.<ext>`, com URL, página, campo, data, tipo, dimensões e hash; validar imagem real, não apontar para a wiki e levar na ingestão ao catálogo versionado com fonte; ausente não é substituída. A extração gera campos normalizados e status (`informed`/`missing`) do bruto salvo, sem nova ida à wiki; plantio confere os 89 fatos contra ficha e tabelas, inclusive os valores fixos; sem página de NPC, namorável fica desconhecido; pt-BR depende do `Game.locres`, sem tradução na UI.

## Requisitos

Proposta RF-SCR.1 a RF-SCR.18:

- RF-SCR.1: montar antes da primeira requisição o manifesto com catálogo, seções de presentes de itens e NPCs, itens dos quatro graus (inclusive fora do catálogo), plantio e sementes dos 89 fatos, páginas faltantes e assets.
- RF-SCR.2: ler a wiki oficial pelo Chrome real com sessão aberta, via `connectOverCDP` e `/w/api.php`; sem `launch()`, HTTP direto à wiki nem contorno do Cloudflare; Fandom só por requisição comum.
- RF-SCR.3: guardar wikitext, URL, data e tipo de página em `.ingest/`, fora do Git; não alterar arquivo versionado do catálogo. O HTML renderizado foi pedido aqui e não foi guardado em 28/12/2026 (desvio, ver Desvios).
- RF-SCR.4: ler as seções `Gifting` dos itens e `Gifts` das páginas de NPC e conferir os itens das listas, inclusive fora do catálogo. O bruto preserva todos os graus e fatos gerais. A publicação segue a [regra por par](../features/npc-e-presentes.md#decidido).
- RF-SCR.5: validar tipo de página; colisão de título, redirecionamento e tipo divergente viram `mismatch` no manifesto, sem personagem ingerido como item nem o contrário.
- RF-SCR.6: lotes configuráveis (padrão 40 e 700 ms), parcial atômico por lote e retomada sem refazer página válida; a enumeração é refeita a cada execução e página removida sai do resultado; mudar a data não apaga cache válido; ausência, falha e bloqueio têm motivo.
- RF-SCR.7: HTTP 403 do Cloudflare interrompe, preserva o parcial, marca os títulos pendentes como `blocked` (com HTTP, página e horário) e os namespaces não enumerados como incompletos, e mostra mensagem em português; na VM, registra o bloqueio e pula a captura ao vivo.
- RF-SCR.8: a usuária abre o Chrome real, passa pelo Cloudflare e mantém a janela; o agente roda scripts, lê a API, salva, valida, gera relatórios e para no bloqueio.
- RF-SCR.9: o manifesto tem status e campos por alvo e fecha em `planejados = capturados + ausentes + bloqueados + ignorados`; nenhum alvo some sem motivo.
- RF-SCR.10: relatório de faltantes por tipo e grau, com NPC, fonte, motivo e fechamento; categoria inteira fora só com evidência; inclui a conferência universal dos 443 itens da captura nova (441 na antiga).
- RF-SCR.11: assets em `.ingest/assets/` com manifesto (origem, data, tipo, dimensões, hash), imagem validada, sem baixar a wiki inteira, usar hotlink ou inventar ilustração.
- RF-SCR.12: todo campo extraído tem valor e status `informed`/`missing`, com fonte e data; rendimento, loja, custo, namorável, aniversário e ilustração não são inferidos. Sem dado, ficam `missing`, sem padrão no catálogo. O 1 do lucro mínimo é regra do Service, com indicação (P-SCR2).
- RF-SCR.13: guardar só o inglês; pt-BR depende do `Game.locres` e da regra vigente; a captura não traduz, não cria nome editorial e não altera as issues de tradução.
- RF-SCR.14: aplicativo e ingestão publicada não consultam a wiki em uso; a captura não lê save, exportação, inventário pessoal nem dado pessoal.
- RF-SCR.15: registrar divergência da Fandom quando disponível; 404, bloqueio ou falha não impedem a captura oficial, que prevalece. Exceção: presentes de NPC, pela regra por par em `../features/npc-e-presentes.md` (Decidido).
- RF-SCR.16: `.ingest/` e relatórios não contêm cookie, token, chave AES, DLL Oodle, caminho local, nome de usuário nem dado pessoal; o `.gitignore` cobre `.ingest/`.
- RF-SCR.17 (decidido): ler o aniversário de cada NPC nas páginas de NPC, com estação e dia, status e fonte. Sem dado, fica `missing` e o aplicativo mostra "não informado". Nenhum dia é inferido.
- RF-SCR.18 (decidido): conferir na wiki a lista de membros de cada grupo "Qualquer…", com prioridade para `any-edible-ingredient`, e a lista de grupos aceitos pela Gosma de Replicação, com o tempo. Membro sem fonte não entra.

## Critérios de aceite

Proposta CA-SCR.1 a CA-SCR.19:

- CA-SCR.1: o manifesto fecha sem alvo órfão. Cada alvo tem origem e tipo, inclusive itens fora do catálogo citados nas seções de presentes.
- CA-SCR.2: a captura preserva as seções `Gifting` dos itens e `Gifts` dos NPCs, todos os graus e fatos gerais. A saída segue RF-SCR.4.
- CA-SCR.3: por NPC, o relatório mostra namorável e ilustração encontrados, ausentes ou bloqueados; sem página capturada, o campo fica desconhecido e nenhuma lista de namoráveis é afirmada com a wiki bloqueada.
- CA-SCR.4: itens de presente fora do catálogo aparecem no relatório com tipo ou `sem tipo`, grau, NPCs, título e motivo; categoria inteira fora é nomeada com a causa apurada.
- CA-SCR.5: a conferência de 28/12/2026 classifica os 517 itens sem página de mesmo nome. Captura inválida não vira ficha vazia nem ausência confirmada.
- CA-SCR.6: retomar no meio de um lote não refaz páginas salvas nem corrompe o parcial; mudar a data não descarta cache válido; só falta, falha ou desatualizado é buscado.
- CA-SCR.7: teste com HTTP 403 interrompe, mantém o parcial, grava os títulos pendentes como `blocked` e os namespaces incompletos (em lista), mostra mensagem em português, sem contorno nem retentativa agressiva.
- CA-SCR.8: o caso `Lily` resolve `Lily_(flower)` como item e a página de personagem como NPC; tipo divergente vira `mismatch` no manifesto.
- CA-SCR.9: para os 89 produtos, registra semente, custo, loja, rank, crescimento, rebrota, estações e rendimento com status. Banana resolve `Banana seedling`, 800, Sam's General Store, rank E e rendimento 2; rendimento não informado fica `missing` no catálogo e não vira 1 como fato. O lucro mínimo usa 1 com indicação (P-SCR2).
- CA-SCR.10: cada asset baixado existe em `.ingest/assets/`, é imagem válida e tem manifesto com origem, data, tipo, dimensões e hash; asset ausente fica ausente, sem substituto inventado.
- CA-SCR.11: a captura não altera `catalog/catalog.json`; NPCs, preferências e nomes em pt-BR permanecem iguais aos da versão usada na captura; `.gitignore` impede `.ingest/` no diff.
- CA-SCR.12: na VM com Cloudflare, o relatório registra HTTP 403, motivo e captura pulada; a captura real só ocorre na máquina da usuária após abrir o Chrome e passar pela verificação.
- CA-SCR.13: relatórios separam bruto de campo normalizado e não contêm cookie, token, chave, DLL, caminho local, nome de usuário ou dado pessoal.
- CA-SCR.14: a conferência da Fandom, quando responder, registra divergência sem trocar o valor oficial, salvo nos presentes de NPC, pela regra por par em `../features/npc-e-presentes.md` (Decidido); 404 ou falha não interrompe a captura oficial.
- CA-SCR.15: toda linha da matriz tem veredito conferido contra catálogo e captura local (existe no catálogo, já capturado, só bruto ou ausente); campo só em prosa/wikitext não é declarado capturado.
- CA-SCR.16: os exemplos e o registro de divergências da [regra por par](../features/npc-e-presentes.md#decidido) conferem na ingestão.
- CA-SCR.17 (decidido): para cada NPC capturado, o aniversário fica informado (estação e dia, com fonte) ou `missing`. NPC sem fonte não recebe data, e a ficha mostra "não informado".
- CA-SCR.18 (decidido): a lista de membros de `any-edible-ingredient` é conferida na wiki. Se a fonte não confirmar membro, o grupo segue sem membro, e nenhum item entra sem fonte.
- CA-SCR.19: duas execuções seguidas: a segunda refaz a enumeração; página nova entra, página removida sai, e página com cache válido não é buscada de novo. Coberto por `scripts/wiki-capture-texto.test.mjs`.

## Dados necessários

As contagens da coluna de dados publicados nesta matriz descrevem `mvp-0.8.0`, antes da [T-49](#conferência-da-t-49-29122026) e da revisão de idioma.

"Existe no catálogo?" olha o modelo e o JSON de `mvp-0.8.0`; "Já capturado?" olha a captura local e os scripts atuais.

| Feature/uso | Campo | Existe no catálogo? | Já capturado? | Fonte e observação |
|---|---|---|---|---|
| Presentes explícitos: ama, gosta, não gosta, odeia | par `npcId` + `itemId` + grau | Sim: 1.645 pares únicos, 73 NPCs, 394 itens; sem neutro | Sim: 561 páginas com `Gifted item` (captura de 28/12/2026); a captura antiga tinha 550 das 577 com algum grau, só do catálogo | Seções `Gifting` dos itens e `Gifts` dos NPCs, pela regra por par |
| Preferência universal visível | fato por item e grau (novo) | Não existe | Sim: 443 itens da captura nova (381 gosta, 58 não gosta, 4 odeia); 139 sem preferência | Captura de 28/12/2026, sem captura nova; precedência conferida em `Module:Gifted item` |
| Exceções de item universal | `giftPreferences` e exceção neutra (proposta) | Não há universal nem exceção neutra | Sim: 261 no gosta com exceção, contando o neutro; 333 exceções neutras nomeadas | Aplicar a regra por par antes de montar o resumo e as exceções |
| Itens fora do catálogo como presente | item, termo e tipo | Não existem em `items` | Oito páginas: seis itens candidatos e duas páginas de teste descartadas | Seções `Gifting` e `Gifts`; relatório de faltantes |
| Lista completa de NPCs | `npcs`, termos `npc` | Sim: 73 entradas, 71 personagens distintos, pt-BR não confirmado | Sim: 91 páginas de personagem; 73 entradas do catálogo em 71 páginas | Páginas de personagem e `Module:Gifted item/data`; NPC novo no manifesto |
| Grau neutro e universal neutro | sem grau visível quando selecionado | Não hoje | Bruto: `parseGifting` lê `neutral`; 71 universais neutros de itens do catálogo (73 páginas com Feather e Gesha coffee bean) | Preservar no bruto e aplicar a regra por par antes de decidir a visibilidade |
| Filtro e tag de namorável | `dateable` | Não; `CatalogNpc` só tem `id` e `termId` | Sim: `dateable` em 91 páginas (30 com `Yes`, nenhum com `No`) | Infobox do NPC; sem fato, desconhecido, fora dos recortes |
| Ilustração do NPC | asset, caminho, status, fonte | Não; só ícone do jogo | Sim: 263 pares personagem e arquivo; 259 arquivos capturados e 4 sem arquivo na API | Imagem da página do NPC; validar e ingerir com fonte |
| Aniversário do NPC | estação e dia, status e fonte (novo) | Não existe em `CatalogNpc` | Sim: `birthday` em 91 páginas; 9 de 73 sem data | Página do NPC; sem dado, `missing` e "não informado" na ficha |
| Membros de grupo "Qualquer…" e grupos aceitos pela Gosma | `ingredientGroupMembers` e fato de máquina (novo) | 32 grupos; `any-edible-ingredient` com 0 membros; Gosma sem fato | Sim: `Edible ingredients` com 368 páginas (366 no catálogo); lista da Gosma em `Cultivation artisan` | Wiki, com prioridade para `any-edible-ingredient`; sem fonte não entra |
| Nome do NPC em pt-BR | `terms.namePtBr`, `ptBrStatus` | Campo existe; 73 NPCs e 4 graus `unconfirmed` | Só inglês; sem confirmação | `Game.locres`, fora da wiki; não traduzir |
| Tipo do item | `itemTypes`, `itemTypeMembers` | Sim: 14 tipos, 570 vínculos; 527 sem tipo | Sim para 570 itens; limitado às 577 fichas e 520 faltantes (captura antiga) | Campo `Type`; também item novo fora do catálogo |
| Estações de plantio e produção | `plantingFacts.seasons` | Texto: 89 fatos, 10 combinações, nenhum nulo; não separa produção | Parcial: tabelas e `season` das 89 fichas | Ficha e tabelas; produção só se publicada; não inferir |
| Tempo até a primeira colheita | `growthDays` | Sim: 89 de 89 informados | Sim: `growth` nas 89 páginas, igual aos 89 fatos; conferir por colheita | Ficha (`growth`) e tabelas; conferir os 89 |
| Rebrota e intervalo | `regrows`, `regrowIntervalDays` | Sim: 46 verdadeiros com intervalo, 43 falsos | Sim: `regrowth` em 46 páginas, igual aos 46 fatos | Ficha (`regrowth`), prosa, tabelas; conferir por colheita |
| Rendimento por colheita | `yieldPerHarvest` (novo) | Não existe em `PlantingFact` | Prosa da wiki em 19 frutíferas (12 com 2 e 7 com 3); 70 sem rendimento na prosa | Item e cultura; valor e status; sem fonte, `missing` no catálogo, e o Service usa 1 com indicação (P-SCR2) |
| Custo da semente | `seedCost` (novo) | Não existe | Sim: `seed_price` nas 89 páginas (Banana: 800) | Ficha (`seed_price`) e página da semente; status e fonte |
| Onde comprar a semente | `whereToBuy` ou lojas (novo) | Não existe | Sim: `{{Shop availability}}` nas 89 páginas; a loja em prosa (Banana: Sam's General Store) não tem campo próprio | `Shop availability` e prosa (Sam's General Store, rank E); ausência `missing` |
| Rank exigido para a semente | `plantingFacts.townRankRequired` | Sim: F=16, E=20, D=18, C=19, B=1, ausente=15 | Parcial: tabela e `unlockRequirements.townRank`; 15 sem rank | Ficha e página da semente; não supor |
| Semente ligada ao produto | vínculo explícito (novo) | Não: `PlantingFact.itemId` é o produto; 9 itens têm `seed` no id e nenhum tipo semente | Sim: `seed` nas 89 páginas (Banana → Banana seedling) | Ficha (`seed`) e página da semente; id explícito, nunca nome no Service/UI |
| Preços por qualidade e base | `itemPrices` (basic, bronze, silver, gold, osmium, single) | Sim: 1.529 linhas: 1.257 informadas, 272 ausentes; 265 com qualidade, 68 só basic; 204 single | Sim: ficha (`sellPrices`) e dumps; sem Crop Price | Ficha e dumps; reconferir só item novo/faltante; não inventar qualidade; multiplicador no Service (RF-02) |
| Museu: pode doar | `items.museumDonatable` | Sim: 340 verdadeiros | Sim: `Museum_Donation` na ingestão | Sem campo novo; pendentes cruzam fato e marca pessoal, fora da wiki |
| Templo: oferta, item, quantidade e qualidade | `templeOfferings`, `offeringRequirements` | Sim: 28 ofertas, 126 requisitos; quantidade 1, 3, 4, 5, 8 ou 10; 27 com qualidade (bronze 3, silver 11, osmium 13), 99 sem | Sim: `offerings.clean.json`, `offering-altars.json`, `groups-and-guardians.json`; genéricos `Any ...`/`File:` pulados | Lake Temple e altares; campos existem; reconferir só lacuna; genérico não vira item |
| Inventário, busca, preferência vender/manter/nenhuma, filtros, pendentes, PM-07 e botões | estado pessoal e dados publicados | Sim no modelo atual (PM-07 proposta) | Não exige captura | Estado no navegador; PM-05/PM-14 com outra frente; PM-07 depende de acordo com PM-05 |
| Ícones de item existentes | `icons`, `catalog/icons/` | Sim: 1.662 registros, 1.532 informados, 130 ausentes (70 itens, 13 grupos, 47 receitas) | Parcial pelo pipeline das issues 132 e 135–138, em andamento | Não duplicar tradução/ícones; asset novo em `.ingest/assets/`, coordena na ingestão |

Não pedem captura nova: preços, museu, templo (quantidade e qualidade já existem), inventário/busca/filtros/pendentes/PM-07, estado pessoal e os 443 universais da captura de 28/12/2026. A captura de 28/12/2026 cobre: páginas de NPC, namorável, ilustração, `Gifting`, itens fora do catálogo, itens sem página de mesmo nome, 527 sem tipo, rendimento/custo/loja/vínculo de semente, conferência dos 89 fatos, regra universal e assets novos.

## Camadas e estado pessoal

- A captura é externa ao aplicativo, em scripts locais, e grava só `.ingest/`. A ingestão posterior popula Types, Config, Repository, Service e o JSON; o Service valida e resolve; o Runtime repassa; a UI só mostra, sem calcular rendimento nem lucro, classificar namorável, escolher ícone/ilustração pelo id, traduzir ou ler a wiki.
- Nome do jogo em pt-BR vem do `Game.locres` quando confirmado; sem confirmação, a tela mostra o inglês com aviso, para NPC, grau, semente, loja e qualquer termo do jogo.
- Estado pessoal não muda: inventário, preferências, doações, ofertas concluídas, escopo `wiki`/`save-known` e `knownGiftFacts` continuam no navegador e na exportação local. A leitura de save é de outra frente de trabalho; PM-05, PM-14 e o módulo de save não são alterados. A captura não lê save, exportação, inventário do jogador nem dado pessoal.

## Dependências

- Depende da usuária abrir o Chrome real, passar pelo Cloudflare e manter a sessão; sem isso a captura oficial fica bloqueada e a VM só registra o bloqueio. Depende da wiki oficial disponível e da conta de alvos fechar. A Fandom é conferência; a falha dela não bloqueia a captura oficial. Nos presentes, o Gort depende da Fandom pela regra por par (`../features/npc-e-presentes.md`, Decidido).
- Alimenta a refatoração mínima em [`refatoracao-catalogo.md`](./refatoracao-catalogo.md) e as features de NPC, calendário, ficha e inventário. [`npc-e-presentes.md`](../features/npc-e-presentes.md) já referencia esta captura para completar os presentes.
- Issues 132 e 135–138, de traduções e ícones, estão em andamento por outra frente de trabalho; risco de conflito em `catalog/catalog.json`, `catalog/icons/`, termos/pt-BR e pipeline de ícones. Esta captura não edita esses arquivos nem duplica a auditoria; assets novos ficam em `.ingest/assets/` até a ingestão coordenada.
- PM-05 e PM-14, de leitura de save, ficam com outra frente de trabalho; `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` continua falso e `save-known` sem fatos. Produção e preview seguem `.catalog/cicd.md`; esta captura não publica nem altera catálogo ou release.
- Nome em pt-BR de NPC, semente, loja ou item novo depende do jogo, não da wiki; o acesso à instalação é da usuária; caminhos, chave e DLL não entram no repositório.
- A captura de 28/12/2026 está feita; a próxima etapa é a ingestão, com aprovação do relatório. A ingestão não altera o catálogo nesta entrega.

## Perguntas abertas

**P-SCR1. A captura de texto deve cobrir só a união necessária, ou a wiki inteira?**

Recomendação da execução: só a união necessária às features (itens das listas fora do catálogo, páginas ausentes, NPCs, plantio, páginas faltantes e assets), sem espelhar a wiki. Se surgir categoria inteira relevante, o alvo pode ser ampliado com medida.

Estado: a captura de texto cobriu a wiki inteira (3.541 páginas). Isso é desvio dessa recomendação, escolhido durante a execução, depois da autorização do scrape. Não é decisão da usuária. Ela ainda precisa confirmar se mantém o escopo amplo; o custo dessa escolha não foi medido.
