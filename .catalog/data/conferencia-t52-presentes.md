# T-52 — Conferência dos presentes

[Issue #149](https://github.com/thaifurforo/coral-compass/issues/149) · catálogo `mvp-0.8.9` · [regra por par](../features/npc-e-presentes.md#regra-por-par-de-presente)

## Conferência no jogo (#194)

A [issue #194](https://github.com/thaifurforo/coral-compass/issues/194) complementa a entrega (a). A fonte `gift-jogo-t52` registra a conferência da mantenedora no jogo; os graus estão em [`scripts/t52-gift-confirmations.mjs`](../../scripts/t52-gift-confirmations.mjs). As seções abaixo de **Resultado da ingestão** preservam o levantamento original da #149.

- **Conflitos anteriores:** Denali é neutra aos quatro méis oceânicos e Semeru às quatro flores da tabela histórica. Macy não gosta de Coconut e Mangosteen; Raj gosta de Tomato; Noah odeia Yogurt; Princess Miranjani gosta de Fairy rose.
- **Gerais:** os 16 graus confirmados no jogo coincidem com a coluna Fandom da tabela histórica. Passam a valer no passo (d), com fonte da conferência. Os fatos próprios continuam com suas fontes e precedência, e Gort segue apenas com a Fandom. Uma categoria nominal da Fandom no mesmo grau da geral da própria Fandom continua representando a geral.
- **Identidades:** Archie odeia Beer e é neutro a Coconut. A resposta que distingue os dois cocos identifica a linha neutra como Coconut. Outra resposta confirma Coral tall coconut, mas não há uma segunda linha na captura nem um grau nominal informado para esse par. Coral tall coconut mantém gosta pela geral oficial; fica pendente esclarecer a qual linha a segunda confirmação se refere. Archie gosta de Aged Beer pela geral, mas o item não está no catálogo. A linha de Jack em `Love` com a descrição de Black truffle oil confirma ama para o óleo; o vínculo e os graus de outros itens não mudam. King Krakatoa gosta de Kiracha sauce; a linha `Kiracha` foi rejeitada para esse item e segue sem vínculo com outro.
- **Pares consultados a partir de rótulos de grupos:** Emma ama Clam shell e Flame scallop e gosta de Wool cloth; Ben não gosta de Goat yogurt; Oliver odeia Bell pepper e Hot pepper; Luke gosta de Bronze ore e Ruby. São fatos individuais, sem novos grupos nem expansão dos existentes.
- **Ressalva de Macy:** Coconut de mer, Coral tall coconut e Macapuno coconut são neutros; o vínculo é confirmado pelas fichas dos frutos e por `Coconut (group)` (rev. 22077, categoria `Coconuts`). Também são neutros os produtos diretos de um único ingrediente: Kaya jam (rev. 29254), Coral tall kaya jam (29256), Macapuno kaya jam (29258), De mer kaya jam (29260) e Whole coconut drink (21889). As fichas registram a variante correspondente, ou `Any coconut` na bebida, como único insumo. Coconut oil não tem item publicado; fica para conferência de identidade e publicação. Segue em aberto se pratos com outros ingredientes, como Cenil, Es cendol, Es doger, Green curry, Klepon, Kue lapis, Lodeh, Red curry e Serabi, contam como produtos de coco para Macy.

Comparação offline com `origin/main`: 77.745 pares avaliados, 976 alterados (33 confirmações próprias e 943 aplicações da geral). Em 964 mudou o grau ou deixou de haver bloqueio; em 12 mudou só a fonte ou natureza. São 361 pares que passaram a ser visíveis e 335 que deixaram de ser visíveis, totalizando **55.948 pares visíveis**. Os 13 bloqueios anteriores foram resolvidos. Nenhum par de Gort, grupo, item ou receita mudou. A investigação dos itens faltantes e os demais alcances da tabela histórica continuam na entrega (b) ou em conferência posterior.

## Resultado da ingestão

Foram avaliados 1.095 itens e 71 personagens. A captura oficial contém 553 fichas de itens do catálogo com `Gifted item` e 1.339 linhas de `Gifts` em 74 páginas. As tabelas de Raina e de Archie, Oliver, Valentina e Zoe nas variantes `Teen` ficaram fora do elenco; os 70 personagens do módulo oficial presentes no catálogo mantiveram seus IDs, e Gort usa só a Fandom. A captura da Fandom associa categorias de presentes a 947 itens do catálogo. Os 443 gerais oficiais visíveis são 381 gosta, 58 não gosta e 4 odeia; 139 desses itens não tinham preferência publicada. A oficial também tem 71 gerais neutras.

| Passo | Pares | Visíveis | Neutros | Sem informação |
|---|---:|---:|---:|---:|
| (a) Gort | 1.095 | 772 | 172 | 151 |
| (b) Próprio oficial | 8.929 | 7.695 | 1.222 | 12 |
| (c) Próprio Fandom | 232 | 103 | 128 | 1 |
| (d) Geral oficial | 29.161 | 25.256 | 3.905 | 0 |
| (e) Geral Fandom | 29.585 | 22.096 | 7.489 | 0 |
| (f) Sem evidência | 8.743 | 0 | 0 | 8.743 |
| **Total** | **77.745** | **55.922** | **12.916** | **8.907** |

Entre os visíveis, 7.838 são próprios e 48.084, gerais. Por grau: 1.833 ama, 32.951 gosta, 11.605 não gosta e 9.533 odeia. Frente ao catálogo anterior, 1.643 pares mantiveram grau e fonte lógica; Gort × `Arapaima` e `Archer` mantiveram gosta e passaram da oficial para a Fandom. Entraram 54.277 pares visíveis, sem remoção nem mudança de grau dos 1.645 anteriores.

O seed guarda 1.458 registros gerais e 9.201 registros por par, dos quais 13 são bloqueios por conflito entre fatos confirmados. São 37 grupos novos com membros confirmados e 287 linhas de grupo reconhecidas. Em bytes UTF-8, o catálogo passou de 2.629.218 para 4.001.323 no JSON compacto, de 3.650.958 para 5.626.170 no JSON identado e de 230.742 para 325.711 no gzip do compacto (Node).

No Chromium a 360 px, a abertura dos 490 gerais no grau gosta de Antonio foi medida em 76 ms entre o acionamento e o segundo quadro de renderização: 163 nós com as listas fechadas, 3.104 após abrir. Esse é um ensaio local, não uma meta de tempo. A lista é montada ao abrir, com imagens sob demanda, sem corte de itens. O maior total visível é de Princess Miranjani (889).

## Divergências nas regras gerais de duas fontes

A coluna oficial identifica a revisão de `Gifted item`; a Fandom é a categoria `Item universally …` capturada em 28/12/2026. A divergência não é sinônimo de ausência em uma das wikis e não troca a precedência por par.

| Ficha oficial (revisão) | Oficial | Fandom |
|---|---|---|
| [Amaranth](https://coralisland.wiki/wiki/Amaranth?oldid=15092) | gosta | [não gosta](https://coralisland.fandom.com/wiki/Amaranth) |
| [Barley](https://coralisland.wiki/wiki/Barley?oldid=15094) | gosta | [não gosta](https://coralisland.fandom.com/wiki/Barley) |
| [Barley beer](https://coralisland.wiki/wiki/Barley_beer?oldid=25447) | neutro | [gosta](https://coralisland.fandom.com/wiki/Barley_beer) |
| [Beer](https://coralisland.wiki/wiki/Beer?oldid=25444) | neutro | [gosta](https://coralisland.fandom.com/wiki/Beer) |
| [Coffee](https://coralisland.wiki/wiki/Coffee?oldid=25461) | neutro | [gosta](https://coralisland.fandom.com/wiki/Coffee) |
| [Daffodil](https://coralisland.wiki/wiki/Daffodil?oldid=29515) | neutro | [gosta](https://coralisland.fandom.com/wiki/Daffodil) |
| [Green tea](https://coralisland.wiki/wiki/Green_tea?oldid=25441) | neutro | [gosta](https://coralisland.fandom.com/wiki/Green_tea) |
| [Helixpur blossom honey](https://coralisland.wiki/wiki/Helixpur_blossom_honey?oldid=29331) | gosta | [neutro](https://coralisland.fandom.com/wiki/Helixpur_blossom_honey) |
| [Large gesha coffee](https://coralisland.wiki/wiki/Large_gesha_coffee?oldid=25446) | neutro | [gosta](https://coralisland.fandom.com/wiki/Large_gesha_coffee) |
| [Mango](https://coralisland.wiki/wiki/Mango?oldid=22748) | gosta | [neutro](https://coralisland.fandom.com/wiki/Mango) |
| [Marinethorn blossom honey](https://coralisland.wiki/wiki/Marinethorn_blossom_honey?oldid=29330) | gosta | [neutro](https://coralisland.fandom.com/wiki/Marinethorn_blossom_honey) |
| [Papaya juice](https://coralisland.wiki/wiki/Papaya_juice?oldid=29879) | gosta | [neutro](https://coralisland.fandom.com/wiki/Papaya_juice) |
| [Petalia honey](https://coralisland.wiki/wiki/Petalia_honey?oldid=25058) | gosta | [neutro](https://coralisland.fandom.com/wiki/Petalia_honey) |
| [Pickled eggplant](https://coralisland.wiki/wiki/Pickled_eggplant?oldid=23142) | gosta | [neutro](https://coralisland.fandom.com/wiki/Pickled_eggplant) |
| [Soybean](https://coralisland.wiki/wiki/Soybean?oldid=22982) | gosta | [não gosta](https://coralisland.fandom.com/wiki/Soybean) |
| [Wheat](https://coralisland.wiki/wiki/Wheat?oldid=15095) | gosta | [não gosta](https://coralisland.fandom.com/wiki/Wheat) |

## Pares sem grau publicado por conflito

| Personagem × itens | Evidência para conferência |
|---|---|
| Denali × Bluebell blossom honey, Helixpur blossom honey, Marinethorn blossom honey e Petalia honey | [Denali § Gifts, rev. 26960](https://coralisland.wiki/wiki/Denali?oldid=26960#Gifts): `Any Underwater Honey` ama e `All Ocean Artisan` gosta. As fichas e receitas ligam os méis às flores oceânicas. |
| Semeru × Bluebell blossom, Helixpur blossom, Marinethorn blossom e Petalia | [Semeru § Gifts, rev. 26963](https://coralisland.wiki/wiki/Semeru?oldid=26963#Gifts): `All Underwater Flower` gosta e `All Underwater Crops` é neutro; os itens têm evidência de ambas as categorias. |
| Macy × Coconut e Mangosteen | [Macy § Gifts, rev. 26941](https://coralisland.wiki/wiki/Macy?oldid=26941#Gifts): `All gatherable items` neutro e `All fruits` não gosta. |
| Raj × Tomato | [Raj § Gifts, rev. 15502](https://coralisland.wiki/wiki/Raj?oldid=15502#Gifts): `All fruits` gosta e `All vegetables` não gosta; os dois grupos de ingrediente contêm Tomato. |
| Noah × Yogurt | [Yogurt, rev. 21891](https://coralisland.wiki/wiki/Yogurt?oldid=21891) dá neutro; [Noah § Gifts, rev. 19880](https://coralisland.wiki/wiki/Noah?oldid=19880#Gifts) dá odeia. |
| Princess Miranjani × Fairy rose | [Fairy rose na Fandom](https://coralisland.fandom.com/wiki/Fairy_rose), categorias nominais `Liked gift by Miranjani` e `Loved gift by Miranjani`. |

## Identidades em conferência com resultado pelas outras evidências

| Linha oficial em conferência | Resultado por par |
|---|---|
| [Archie § Gifts, rev. 19877](https://coralisland.wiki/wiki/Archie?oldid=19877#Gifts): `Beer` em ódio, com trigo e barril, mas ícone de `Aged Beer`, fora do catálogo. | Archie × Beer: odeia, próprio da [Fandom](https://coralisland.fandom.com/wiki/Beer), passo (c). |
| [Archie § Gifts, rev. 19877](https://coralisland.wiki/wiki/Archie?oldid=19877#Gifts): linha neutra `Coconut` com ícone de `Coral Tall Coconut`. | Archie × [Coconut, rev. 29513](https://coralisland.wiki/wiki/Coconut?oldid=29513): neutro; Archie × [Coral tall coconut, rev. 29532](https://coralisland.wiki/wiki/Coral_tall_coconut?oldid=29532): gosta. Ambos pela geral oficial, passo (d). |
| [Jack § Gifts, rev. 26211](https://coralisland.wiki/wiki/Jack?oldid=26211#Gifts): nome e ícone `Kimchi`, mas descrição de Black truffle oil. | Jack × [Black truffle oil, rev. 22059](https://coralisland.wiki/wiki/Black_truffle_oil?oldid=22059): gosta pela geral oficial, passo (d). Nos kimchis com fato oficial por item para Jack, esse fato mantém a precedência. |

## Alcances e vínculos a decidir

A tabela reúne as dúvidas de alcance da conferência. As páginas citadas são as seções `Gifts` da captura oficial, salvo quando outra página é indicada na coluna de evidência.

| Linha | Evidência e lacuna |
|---|---|
| `All Shells` / `All Seashells` / `Shells` | `Shells` prova seis membros; `Beach scavengeables` prova sete e inclui Flame scallop. Emma usa ícone de mexilhão para `All Shells`; a linha dela ficou de fora. |
| `All Cloth` | Emma mostra Cotton cloth e o ícone de Wool Cloth. Só Cotton cloth está confirmado na categoria `Cloths`. |
| `Wine`, `All wine`, `All Ocean Wine`, `Underwater Wine`, `Land Wine` | As linhas de Archie, King Krakatoa, Semeru e outros NPCs não geram grupos vazios. A tabela do barril não trouxe membros de vinho já publicados. |
| `Pickled (item) green` | Pablo tem essa redação; a categoria `Pickles` não explica o recorte `green`. |
| `All alcohols` | Chieftain cita álcool; `Drinks` também contém bebidas sem álcool. Falta definir o recorte, inclusive envelhecidos. |
| `All Yogurt` | Ben, Erika, Frank e Joko citam o grupo. A ficha de Yogurt não delimita o conjunto completo, inclusive Goat yogurt. |
| `All food` | Grog cita comida; `Food` e `Cooked dishes` não demonstram a abrangência dessa linha. |
| `All Dried Snacks` | Tahat cita o grupo; a página `Dehydrator` distingue chips de petiscos marinhos e a captura da categoria da máquina só registra Hay. |
| `All fruit trees` | Scott não distingue frutos, árvores e mudas. A linha de Leah diz `All fruit tree fruits` e usa os frutos confirmados por `Fruit tree` e `Sapling crops`. |
| `Any water creature` | Gong não delimita se a linha inclui peixes e coletáveis ou só os animais de `Critter`. |
| `Peppers` | Oliver cita pimentas, sem recorte próprio da categoria `Vegetables` que comprove todos os membros. |
| `All traps` | Chieftain não delimita as armadilhas de captura e de combate que aparecem separadas em `Crafting`. |
| `All seeds`, `Seeds`, `All Human Clothing` | Linhas de Chieftain, Giu, Grog, Groo, Gong e Agung. A captura não comprova membros publicados para essas linhas. |
| `All Garbage` | Betty cita lixo. `Recycling Center` distingue entradas e prêmios e não prova o conjunto citado. |
| `All geode`, `Nodes` | Linhas de Grog e Scott. Os ícones e a lista `Fossil § Fossil Node` não dão membro publicado. |
| `Dinosaur bones` | A linha de Archie não delimita os ossos; a lista `Fossil` também cobre outros animais. |
| `Minerals` | Luke não traz ícone nem delimita minérios e gemas. O mapeamento a minério vale só para a linha que mostra `Any ore`. |

Uma grafia foi confirmada na revisão das linhas sem vínculo: `Kiracha` de [King Krakatoa § Gifts, rev. 26964](https://coralisland.wiki/wiki/King_Krakatoa?oldid=26964#Gifts) coincide com [Kiracha sauce, rev. 22912](https://coralisland.wiki/wiki/Kiracha_sauce?oldid=22912) pelo ícone `Kiracha_sauce.png`, pela descrição “A spicy condiment.” e pela receita de Hot pepper no Mason jar. O resultado é próprio oficial em odeia, passo (b).

As **84 linhas sem vínculo restantes** não trouxeram outra grafia com evidência equivalente. `Gesha coffee` usa o ícone e o grão do café comum; o item disponível é `Large gesha coffee`, cuja ficha pede `Large gesha coffee bean`. `Floating Critter Trap` de [Slamet, rev. 26971](https://coralisland.wiki/wiki/Slamet?oldid=26971#Gifts) não tem ícone, descrição ou receita para confirmar o vínculo com `Float trap` de [Crafting, rev. 29510](https://coralisland.wiki/wiki/Crafting?oldid=29510). `Black Honey` de [Cho Oyu, rev. 26966](https://coralisland.wiki/wiki/Cho_Oyu?oldid=26966#Gifts) tem ícone genérico e não identifica nenhum dos méis publicados de Rafflesia e Titan arum. `Kombucha`, `Rice Vinegar`, os corantes e `Gesha coffee bean` não têm item correspondente publicado. Também ficam na fila `Mermoo Milk`, `Warp Sesajen`, `Black rose`, `Deepvoid Ink` e as variantes de `Pearl`, sem vínculo comprovado. O caso `Grass`, exceção da linha de vegetais de Pablo, não tem ID no catálogo. `Universal Decent Gifts, except Flowers` de Yuri referencia a geral e tem uma linha própria de flores na mesma tabela.

**Decisão da usuária (29/12/2026):** a redação pt-BR/EN e o contador das gerais foram aprovados. **Para a usuária:** nas fontes ambíguas, qual é o alcance dos grupos no jogo e qual o item ou grau efetivo dos pares da conferência? Os itens ausentes do catálogo e a conta de completude de RF-PRE.6/7 ficam para a entrega (b).

## Reprodução offline

`node scripts/ingest-npc-gifts.mjs --capture <pasta-da-captura> --report <pasta-do-relatório> --baseline <seed-anterior>` lê `wiki-pages.json`, `fandom-gift-categories.json` e as confirmações versionadas no script, sem rede. `--catalog` permite apontar para uma cópia do seed. A captura é só leitura. O catálogo versionado é a saída; `resumo.json`, `por-personagem.json`, `conferencia.json`, `grupos-e-membros.json`, `deltas.json` e `pares.json` ficam na pasta de relatório. As linhas brutas guardam página, revisão, grau e exclusões; o relatório pode conservar divergências de origem ainda que o resultado publicado já tenha confirmação no jogo. O relatório de membros associa cada item à evidência de categoria, lista ou receita. Para comparar duas saídas atuais, cruze `pares.json` por `npcId` e `itemId`; `deltas.json` compara contra o seed legado sem gerais. A captura original e suas limitações estão em [Captura prévia](scrape-previo.md).
