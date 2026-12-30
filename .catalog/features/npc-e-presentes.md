# NPC e presentes

**Classificação:** enhancement
**Estado:** proposta, com decisões de 28/12/2026. Os requisitos que seguem exatamente uma decisão estão marcados como decidido no texto; o restante é proposta até a usuária dar ok.
**IDs:** RF-PN.1 a RF-PN.20, CA-PN.1 a CA-PN.18 (proposta; RF-PN.7, RF-PN.20 e RF-PN.6 seguem decisões); RF-PRE, CA-PRE (novos, proposta — completude dos presentes); P-PN1, P-PN4, P-PN5, P-PN7, P-PRE1 e P-PRE2 respondidas em 28/12/2026; P-PN2, P-PN3 e P-PN6 abertas

## Objetivo e limite

A aba Presentes segue o padrão da Busca, com lista de NPCs, busca, filtro namorável e ficha do NPC. Este arquivo também acrescenta a completude dos presentes: todo item que a wiki lista para um NPC nos quatro graus existe no catálogo e aparece na aba e na ficha do item. A completude tem duas entregas: (a) publicar as preferências universais já capturadas, sem esperar nova captura; (b) completar com a captura prévia de 28/12/2026, pela ingestão.

A captura prévia dos dados da wiki que sustenta a completude fica em `../data/scrape-previo.md`. Este módulo só referencia essa captura; ela não é repetida aqui.

## Situação antes da T-52

Conferido no código e no catálogo (`catalog/catalog.json`, versão `mvp-0.8.5`):

- `src/ui/GiftsScreen.tsx`: a aba Presentes usa um `select` com os NPCs e o placeholder "Escolha um NPC". Não há busca por nome, não há filtro namorável e os NPCs não ficam listados à vista. Depois da escolha, mostra os grupos por grau, só com itens do catálogo; grupo vazio fica oculto; item em estoque aparece em cor plena e fora de estoque em cinza. Clicar no item abre a ficha do item, e voltar devolve Presentes com o NPC ainda escolhido.
- `src/ui/item-sheet.tsx`: no bloco Presentes de NPC, cada linha é só texto "nome · grau". O nome não é botão, não há tag namorável e não há ilustração do NPC.
- `src/service/gift-consult.ts`: `listGiftNpcs` devolve só id e nome já resolvido, sem busca, sem filtro, sem fato namorável e sem ilustração. `getNpcGifts` e `giftPreferencesForItem` ignoram qualquer preferência cujo item não esteja no catálogo e qualquer grau fora dos quatro nomeados.
- `src/types/catalog.ts`: `CatalogNpc` é só `{ id, termId }`. Não há campo namorável nem campo de imagem. `GiftPreferenceGrade` é `'love' | 'like' | 'dislike' | 'hate'` — quatro graus, sem neutro.
- `src/config/gift.ts`: `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` é `false`. Com o escopo "só presentes conhecidos", a tela mostra o aviso de leitura de save e nenhuma preferência.
- Catálogo: 71 NPCs e 1.645 preferências de presente — 601 ama (`love`), 191 gosta (`like`), 340 não gosta (`dislike`), 513 odeia (`hate`). Os 394 itens distintos das preferências estão todos no catálogo. As notas do catálogo registram a regra da ingestão: grau neutro não entra, e só entra presente cujo item já está no catálogo.
- Os nomes em pt-BR são 4 confirmados na tela e 67 preservados com a grafia original.
- Não há ficha do NPC aberta pela aba nem pelo bloco da ficha do item. O único destino hoje é a ficha do item.

### Completude dos presentes hoje

Causa principal encontrada na captura local: a ingestão descarta a preferência `universal`. Em `scripts/wiki-npc-gift-utils.mjs`, `SKIP_NPC_TOKENS` inclui `universal` (junto de `everyone`, `all`, `every villager`, `every character`), e `resolveNpcId` devolve nulo para esses tokens — eles nunca viram preferência no catálogo.

- Na captura de 28/12/2026 há **443 itens** com preferência geral oficial nos graus visíveis: 381 em gosta (`like`), 58 em não gosta (`dislike`) e 4 em odeia (`hate`). A ingestão atual não publica esses fatos gerais.
- Destes 443, **139 não têm nenhuma preferência no catálogo hoje**. Os demais têm só os fatos explícitos por NPC já publicados; falta a parte universal.
- A regra "só entra presente cujo item já está no catálogo" continua como causa secundária: item fora do catálogo fica invisível nas duas telas.
- Na captura antiga, 547 itens não tinham grau capturado. Na de 28/12/2026, **517 itens não têm página oficial de mesmo nome**. A [conferência de títulos e tabelas](../data/scrape-previo.md#conferência-dos-517-itens-sem-página-de-mesmo-nome) registrou quais têm evidência oficial.

Na captura de 28/12/2026, o campo `dateable` foi lido em 91 páginas de personagem. São 29 personagens publicados com `Yes`; a wiki também marca `Raina` como namorável, e ela não está no catálogo. Nenhuma página traz `No`: campo vazio é desconhecido, não "não" (RF-PN.6).

## Decidido

Em 29/12/2026, a [T-49](https://github.com/thaifurforo/coral-compass/issues/144) reuniu os cadastros de Krakatoa e Miranjani em `king-krakatoa` (12 preferências) e `princess-miranjani` (20). A ingestão equipara só esses dois pares de nomes. O Repository lê as chaves antigas de presente conhecido como chaves dos ids atuais, inclusive na importação. A [captura oficial](../data/scrape-previo.md#conferência-da-t-49-29122026) registra a evidência.

Intenção aprovada no pedido de 28/12/2026. Decisões de 28/12/2026 (a usuária respondeu as perguntas abaixo):

- P-PN1: clicar no NPC abre a ficha dele (lista e bloco de presentes).
- P-PN4: NPC sem o fato de namorável aparece só em Todos. "Sem informação" não é opção do filtro.
- P-PN5: a ficha do NPC tem ilustração, nome, tag de namorável, presentes e aniversário (estação e dia). Sem dado, "não informado". Aniversário entra no recorte; a frase que o excluía sai.
- P-PRE1: presentes próprios primeiro e os que valem para todos recolhidos; na ficha do item, "Todos gostam, exceto …".

Intenção aprovada, continua valendo:

- Lista de Presentes no padrão da Busca: todos os NPCs visíveis, busca pelo nome, filtro namorável ou não.
- Na ficha do item, tag só no NPC namorável, ao lado do nome, e link para a página do NPC.
- Ilustração representativa do NPC na aba Presentes, na ficha do NPC e dentro do bloco Presentes de NPC da ficha do item.
- Os quatro graus visíveis são ama, gosta, não gosta e odeia. A visibilidade segue o resultado da regra por par.
- Validar tudo o que está na lista de presentes dos NPCs na wiki, carregar o que falta para o catálogo e exibir. Descobrir se há categoria inteira de item que não estava sendo listada, e por quê.

### Regra por par de presente

**P-PN7, decidido em 28/12/2026 e complementado pela conferência no jogo (#194).** Para cada par personagem × item, pare no primeiro caso atendido:

- **(a) Gort:** use o grau próprio da Fandom; na falta dele, a regra geral da Fandom; na falta dos dois, sem informação.
- **Conferência no jogo por par:** use o grau registrado pela mantenedora para aquele personagem e item, inclusive neutro. Uma resposta individual não muda o alcance de um grupo.
- **(b) Grau próprio na wiki oficial:** leia a ficha do item (`{{Gifted item}}`) e a seção `Gifts` da página do personagem. Se ambas derem graus diferentes por item para o mesmo par, deixe o par sem informação publicada e inclua-o na lista de conferência no jogo. Fora desse conflito, use o grau por item quando houver. Na falta dele, vale o grau do grupo da página do personagem se o item for membro e a linha não o excluir.
- **(c) Grau próprio na Fandom:** use esse grau. É próprio se difere da regra geral da Fandom para o item ou se ela não tem regra geral.
- **(d) Regra geral no escopo oficial:** use o grau geral conferido no jogo pela mantenedora, quando houver. Nos demais casos, use a geral da wiki oficial e encaminhe divergências com a Fandom para conferência. O grau geral conferido não reclassifica fatos próprios: a comparação do passo (c) continua usando a geral da própria Fandom.
- **(e) Regra geral na Fandom:** use esse grau.
- **(f) Sem informação.**

Se o grau selecionado for neutro, ele encerra a busca e fica oculto. O modelo guarda a fonte e se o grau é próprio ou geral, mesmo quando os graus coincidem.

A fonte `gift-jogo-t52` identifica os fatos da [conferência no jogo](../data/conferencia-t52-presentes.md#conferência-no-jogo-194). Por exemplo, a geral de Barley é não gosta para Ben e vem da conferência; Gort segue com o mesmo grau pela Fandom. Eva mantém o próprio gosta de Amaranth. Archie odeia Beer e a geral de Beer é gosta. King Krakatoa gosta de Kiracha sauce; a linha `Kiracha` da wiki permanece sem vínculo.

Título diferente não é ausência. Antes de recorrer à Fandom por ausência na oficial, confira redirecionamentos, `title` do infobox, sufixos entre parênteses, overrides em `scripts/item-wiki-title-overrides.mjs`, tipo da ficha e tabelas oficiais. A [conferência dos 517](../data/scrape-previo.md#conferência-dos-517-itens-sem-página-de-mesmo-nome) registra o resultado.

A decisão de 28/12/2026 sobre o passo (b) usa os mesmos `ingredientGroups` e `ingredientGroupMembers` das receitas para linhas de grupo como `All gems`. A ingestão respeita as exceções escritas na linha. Não há segundo cadastro de grupos.

### Decisões de execução da T-52 (#149, histórico)

As decisões e exemplos abaixo registram a entrega (a), aplicando P-PN7 e P-PRE1 à captura original. Os textos novos foram aprovados em 29/12/2026; os resultados posteriores estão na [conferência no jogo](../data/conferencia-t52-presentes.md#conferência-no-jogo-194).

- A precedência por item da oficial continua valendo. Na falta de fato por item, graus contraditórios de grupos com membros confirmados bloqueiam o par e vão para conferência; não se escolhe uma categoria por prioridade. Linhas de identidade ambígua ou de alcance incerto vão para conferência sem veto aos passos (c)–(e). A linha de Kimchi de Jack não substitui as fichas oficiais que confirmam diretamente os produtos.
- O conflito interno de `Fairy rose × Princess Miranjani` na Fandom deixa o par sem informação publicada quando a precedência alcança a Fandom.
- `Artichoke × Ben` e a ficha de `Almond flour` foram retificados pela evidência das tabelas e dos membros de grupo. `Ball of goop` verifica a frase sem exceção.
- Para `Beer`, a única geral visível é a de Gort. Ela aparece em linha individual. Neutros, bloqueios e ausência ficam apenas entre as exclusões de um resumo aplicável, sem linha nem grau.
- Os textos novos de universais abaixo foram aprovados em 29/12/2026; os graus nas linhas continuam usando os nomes do jogo.

As fontes, revisões, pendências e contagens finais estão na [conferência da T-52](../data/conferencia-t52-presentes.md).

Exemplos conferidos na captura de 28/12/2026:

- **Almond flour:** as duas fontes têm geral gosta. Ben gosta pela geral oficial; Gort gosta pela geral da Fandom. Emily odeia (`All Flour`), Sunny não gosta (`Flour`) e Olan é neutro (`All Land Artisan`, pela cadeia de Almond); os três são exceções. Aaliyah e Alice têm próprio gosta (`All Artisan Goods`), no mesmo grau do resumo.
- **Ball of goop:** geral gosta para todo o elenco publicado, sem exceções.
- **Artichoke:** geral gosta nas duas. Na oficial, Jack ama; Leah, Raj e Scott não gostam; Macy e Pablo são neutros e ficam ocultos. Ben gosta pelo próprio oficial `All Vegetables`; Gort gosta pela geral da Fandom.
- **Artichoke kimchi:** a oficial não tem geral. Na oficial, Anne, Jack e Lily amam; Aaliyah odeia. Ben e Gort gostam pela geral da Fandom.
- **Barley × Ben e Gort:** geral oficial gosta e geral da Fandom não gosta. Ben gosta; o item vai para conferência. Gort não gosta.
- **Giant isopod:** aparece na lista oficial `Critter`, sem ficha própria. As tabelas oficiais de Agung e Princess Miranjani dizem que eles odeiam; a de Queen Nanda Devi diz que ela não gosta. A Fandom traz geral não gosta e confirma os graus de Agung e Miranjani. Ben e Gort não gostam pela geral da Fandom.
- **Beer × Archie:** odeia, próprio da Fandom pelo passo (c). A seção `Gifts` de Archie tem uma linha `Beer` em `Hate`, com ingrediente e máquina de Beer e ícone de `Aged Beer`. Essa identidade fica em conferência sem vetar o próprio da Fandom. A ficha oficial dá apenas a geral neutra.
- **Kiracha sauce × King Krakatoa:** odeia, próprio oficial pelo passo (b). A linha `Kiracha` tem o ícone `Kiracha_sauce.png`, a descrição de condimento picante e `Mason jar` com `Hot pepper`, como a ficha e a receita de `Kiracha sauce`.
- **Amaranth × Eva:** gosta pelo passo (c). A ficha oficial dá geral gosta e não cita Eva; a tabela de Eva não lista Amaranth, que é grão e não faz parte de `any-vegetable`. Na Fandom, `Liked gift by Eva` é próprio porque a geral é `Item universally disliked`. O próprio da Fandom prevalece sobre a geral oficial, mesmo com o mesmo grau final.
- **Pear juice × Gort:** sem informação. A Fandom não informa grau próprio nem geral.
- **Pear juice × Ben:** gosta, só pela geral oficial. Nenhuma fonte dá grau próprio; a Fandom não tem geral.

Regras que continuam valendo:

- Nome do jogo em português é o texto do jogo. Sem confirmação, a tela mostra o inglês e avisa. A UI não traduz. "Namorável" só entra como texto de jogo se a fonte for o jogo; senão, fica em inglês com aviso, ou como texto de interface se a usuária escolher que a tag é rótulo da tela.
- Persistência pelo Repository. Regra no Service. A UI não decide se o NPC é namorável, não escolhe a ilustração pelo id e não monta o destino do link pelo id.
- A ilustração representativa do NPC é asset do jogo vindo da wiki preferida na ingestão, como o ícone do jogo. A consulta não lê a wiki. Sem ilustração no catálogo, o nome continua visível e a tela avisa.
- O escopo wiki / save-known permanece. Esta melhoria não lê save.

## Grupos na captura oficial

Conferência das 74 páginas com linhas na seção `Gifts` em 28/12/2026. A conta é por página, inclusive variantes `Teen`. Lê a coluna do presente; ícone e descrição ajudam a distinguir item de grupo. Ingredientes de receita em outra coluna não contam. Uma página pode citar vários grupos.

### Grupos existentes

Os membros vêm de `ingredientGroupMembers`. Os nomes oficiais abaixo identificam a linha de presente. O total inclui as linhas com exceção.

| Linha ou variantes | Páginas | Grupo de membros |
|---|---:|---|
| `All Artifact(s)`; `All gems` / `Gems` | 4; 13 | `any-artifact`; `any-gem` |
| `All Fish` / `Fish`; `All bugs` / `All insects`; `All Clams` | 20; 4; 1 | `any-fish`; `any-insect`; `any-clam` |
| `All/Any fruits`; `All/Any vegetables`; `All flowers` / `Flowers` | 17; 19; 2 | `any-fruit`; `any-vegetable`; `any-flower` |
| `All Eggs`; `All Milk(s)`; `All mushroom(s)` | 22; 24; 17 | `any-egg`; `any-milk`; `any-mushroom` |
| `All Cheese`; `All Mayonnaise`; `All Flour` / `Flour`; `Honey` | 2; 2; 2; 3 | `any-cheese`; `any-mayonnaise`; `any-flour`; `any-honey` |
| `Metal ores` / `Raw Ores` / `Minerals` com ícone de minério; `Metal bars` | 3; 4 | `any-ore`; `any-bar` |
| `Kelps`; `All Kelp essences` / `Kelp essences` / `Bottled kelps` | 1; 8 | `any-kelp`; `any-kelp-essence` (o segundo conjunto traz ícones de essências) |
| `Oil (made from coconut/canola)` | 1 | Recorte de `any-oil`: óleo de coco e de canola. Conferir os membros antes de usar: o catálogo não tem óleo de coco. |

**Exceções escritas:** Lily e Ling excluem Coconut, Mango e Banana de frutas. Pablo exclui Coconut, Apple, Lemon e Olive de frutas, e Turnips, Rice, Cotton, Barley, Soybeans, Grass e Wheat de vegetais. Leah exclui Lettuce, Tomato e Beet de vegetais. Scott exclui Tea leaf, Amaranth, Okra e Turnip. Eva exclui os vegetais de que gosta; resolver pela lista própria dela. A exclusão retira o item daquela linha, sem atribuir um grau. Yuri exclui flores de `Universal Decent Gifts`; ver abaixo.

### Linhas sem grupo equivalente

As fontes de membros são candidatas. Onde a captura só traz tabela, rótulo ou ícone, a lista precisa de confirmação. Uma categoria parcial não autoriza completar os membros por semelhança de nome.

| Linha ou variantes | Páginas | Origem candidata dos membros |
|---|---:|---|
| `Wine` / `All wine`; `All Ocean Wine` / `Underwater Wine`; `Land Wine` | 17; 2; 1 | `Artisan products`, recorte de vinho da lista do barril. Nos recortes, conferir a origem terrestre ou oceânica do ingrediente. A captura não traz categoria própria de vinhos com membros. |
| `All jams` / `Any Jams`; `All fruit jams` / `Fruit jam` | 3; 2 | `Jams`; cruzar com `Fruits` pelo ingrediente da receita para o recorte de frutas. |
| `Juice`; `Fruit juice`; `All Mead` / `Mead`; `Kimchi`; `Pickled items` / `Pickled (item) green` | 3; 2; 3; 4; 2 | `Juices` (e `Fruits` para o recorte); `Meads`; `Kimchis`; `Pickles`. Conferir produtos omitidos nas categorias e se `green` restringe o grupo de Pablo. |
| `Any Beer`; `All alcohols`; `All coffee`; `All Yogurt` | 2; 1; 1; 4 | `Drinks`, receitas do barril e `Luwak products`; para iogurte, `Artisan products` e variantes da tabela, sem categoria própria capturada. |
| `All Cookings` / `All Dish` / `Any cooked food`; `All food`; `All Dried Snacks` | 14; 1; 1 | `Cooked dishes`; `Food` (confirmar o alcance); lista do `Dehydrator` (confirmar se cobre o recorte inteiro). |
| `All Artisan Goods`; `All Land Artisan`; `All Ocean Artisan` | 2; 1; 12 | `Artisan products`; nas duas últimas, conferir a origem dos ingredientes na receita. |
| `All Land Crops`; `All Ocean/Underwater Crops`; `All Underwater Vegetables` | 4; 10; 2 | `Crops` e `Ocean crops`; cruzar com `Vegetables` para o último. Etna cita os dois primeiros recortes, em linhas distintas. |
| `All Land Flowers`; `All Underwater Flower(s)`; `All Land Fruits`; `All fruit trees` / `All fruit tree fruits` | 3; 3; 4; 2 | `Flower` e `Fruits` com o contexto terra/oceano; `Fruit tree` e categorias `Sapling crops` e `Seedling crops` para distinguir frutos de árvores, frutos de outras plantas e as próprias árvores. |
| `Land Honey`; `Any Underwater Honey` | 1; 1 | `Honeys`, cruzando o ingrediente da receita com a origem da flor. |
| `All Seashells` / `All Shells` / `Shells`; `Beach gatherables` / `Beach scavengeables`; `All gatherable items` / `All Scavangeables` | 11; 2; 2 | `Shells`, `Beach scavengeables` e `Scavengeables`, respectivamente. Conferir os limites: Emma usa ícone de mexilhão para `All Shells`; `any-sea-scavengeable` tem alcance maior que `Shells`. |
| `All Ocean Critter`; `All Jellyfish`; `All Seahorse`; `Any water creature` | 3; 1; 1; 1 | Lista em `Critter`, com habitat e recorte de espécie. Confirmar se `Any water creature` também inclui peixes e coletáveis. |
| `Animal products`; `Truffles`; `All Grains`; `Peppers` | 1; 2; 1; 2 | `Animal products` e exemplos na linha de Gong; `Pig products`; `Grains`; `Vegetables` e exemplos da linha para pimentas. |
| `All explosives`; `Fish Bait`; `All traps`; `All seeds` / `Seeds` | 8; 12; 1; 5 | Listas de `Combat`, `Fishing` e Criação, com ícones das variantes quando há. `Seeds` só tem `Wild seeds` na captura; conferir as demais nas fichas de plantio. `any-tree-seed` cobre só sementes de árvores. |
| `All Cloth`; `All Human Clothing`; `All Scarecrow`; `Fences`; `Fertilizer`; `All Garbage` | 1; 1; 1; 2; 2; 1 | `Cloths`, lojas e tabelas de Criação, `Produce Quality` e lista do `Recycling Center`. Conferir os limites de cada linha. |
| `All geode`; `Nodes`; `Dinosaur bones`; `Minerals` sem ícone em Luke | 1; 1; 2; 1 | Listas oficiais de geodos e nódulos; conferir o escopo dos ossos em `Fossil`. Em Luke, a descrição repete `minerals`; não delimita se são minérios, gemas ou ambos. |

**Linhas gerais:** `Universal Love(d)` (66 páginas), `Universal Like(d)` (12), `Universal Decent Gifts` (52, mais Yuri com exceção explícita), `Universal Neutral Gifts` (74), `Universal Dislike(d)` (74), `Universal Bad Gifts` (62) e `Universal Hate(d)` (9). São referências à geral, sem grau próprio. `Decent gifts` de Millie também precisa ser ligado à geral, e não a um grupo de itens. Em Yuri, preserve o recorte sem flores nessa linha; a própria página tem uma linha de flores com grau próprio.

**Grafias para mapear na ingestão:** `Bok coy` → `Bok choy`; `Brussels sprouts` de Aaliyah → ficha `Brussel sprouts`; `Lion Fish` → `Lionfish`; `Sauteed chards` → `Sauteed chard`; `Chocolate chip muffin` → `Chocolate chip muffins`; `Moon Cake` → `Mooncake`; `Fried tempe` → `Fried tempeh`; `Sunny side-up` / `Sunny-side-up` → `Sunny-side-up eggs`; `Pineapple upside down-cake` → `Pineapple upside-down cake`; `Float Critter Scent` → `Floating critter scent`; `Crawling Critter Trap` → `Crawler trap` (ícone homônimo); `Compass` → `Ancient compass` (ícone da linha). Confirmar `Floating Critter Trap` × `Float trap`, `Black Honey`, `Mermoo Milk`, `Warp Sesajen`, `Black rose`, `Deepvoid Ink` e as variantes de `Pearl` antes de ligar a IDs. Usar coluna, ícone e tipo, inclusive quando rótulo e ícone divergem. Linha com divergência, como `Beer` na página de Archie, vai para conferência antes de gerar grau.

**P-PRE2, decidido em 28/12/2026:** os conjuntos sem equivalente viram grupos novos em `ingredientGroups` e `ingredientGroupMembers`, a mesma lista das receitas, com uma marca de uso só em presentes.

- O grupo com a marca não aparece no filtro Grupo da Busca e do Inventário, e seus membros continuam contando como "Sem grupo" se não tiverem outro grupo. Nenhuma receita o usa.
- Como a tela de presentes mostra os itens, o grupo marcado não precisa de nome em pt-BR nem de ícone publicados. A ausência não gera aviso na tela.
- Tirar a marca de um grupo útil no filtro, como vinho, geleia ou suco, é decisão posterior da usuária e exige nome e ícone.
- Só entra grupo com membros confirmados nas categorias ou listas oficiais. A ingestão guarda a fonte dos membros e, por linha de `Gifts`, personagem, grupo, grau, fonte e exceções.
- Linha ambígua, como `Any water creature` e `Minerals` de Luke, não gera grau e vai para uma lista a decidir com a usuária. Os demais fatos do par seguem a [regra por par](#regra-por-par-de-presente).

Na T-52, a marca é `giftOnly: true`; os novos ids começam em `gift-`. Os grupos anteriores mantêm seus ids e membros.

## Proposta

### Lista da aba Presentes

- Campo vazio lista todos os NPCs publicados no catálogo de presentes, em A a Z pelo nome já mostrado, com desempate pelo id. O `select` deixa de ser a única forma de achar o NPC.
- Cada linha mostra a ilustração representativa e o nome do NPC, no mesmo padrão da linha da Busca (ícone + nome). A ilustração não recebe a escala de cinza de estoque; a cor plena continua só nos itens, porque a linha não é item de inventário.
- Sem ilustração ingerida, a linha mostra o nome e o aviso, sem imagem quebrada.
- Busca e filtro namorável se combinam. Um controle não descarta o outro.
- O filtro escolhe um valor por vez, com Todos: Todos, namorável, não namorável. Abre em Todos. Não grava. Ao reabrir, volta a Todos.
- NPC sem o dado de namorável na fonte aparece em Todos e não entra em namorável nem em não namorável.
- Clicar no NPC da lista abre a ficha do NPC (decidido, P-PN1). Voltar devolve Presentes, com busca e filtro ainda nesta sessão, como a Busca devolve a sua lista.
- A lista vazia por busca ou filtro mostra estado vazio e não inventa NPC.

Correção da contradição do filtro: um trecho da proposta antiga dizia três opções (Todos, namorável, não namorável) e outro listava "Sem informação" como se fosse uma quarta opção. Nesta proposta, o filtro tem **três opções**. "Sem informação" não é opção do filtro: é só o estado do fato quando a fonte não informa, e esse NPC aparece apenas em Todos (decidido, P-PN4). RF-PN.3, RF-PN.6 e CA-PN.3, CA-PN.4 já dizem isso. A linha "Sem informação" foi retirada da tabela de textos.

### Ficha do NPC

- Tela nova, no mesmo espírito da ficha do item: a UI mostra o que o Service já resolveu.
- Mostra a ilustração representativa ao lado do nome, antes da tag e dos grupos de presentes.
- Conteúdo mínimo: ilustração representativa, nome do NPC, aviso de português não confirmado, tag "Namorável" somente quando o fato for verdadeiro, aniversário (estação e dia, ou "Não informado" quando a fonte não tiver dado), e os grupos de presentes que hoje aparecem depois do `select` (graus, itens, estoque, abrir a ficha do item). Com a completude, cada NPC passa a ter centenas de itens em "gosta" pelas preferências universais: dentro de cada grau, os presentes **próprios** do NPC aparecem primeiro e os que **valem para todos** aparecem depois, recolhidos (decidido, P-PRE1).
- Sem ilustração ingerida, mantém nome, tag, aniversário e grupos, com o aviso de ilustração ausente.
- Voltar da ficha do NPC aberta em Presentes devolve Presentes. Voltar da ficha do NPC aberta pelo bloco da ficha do item devolve a ficha do item.
- Aniversário do NPC aparece na ficha do NPC (P-PN5). O aniversário é o único fato de agenda que entra neste recorte. O dia do aniversário no calendário do jogo é feature própria, em `calendario-e-colheita.md` (seção "Aniversários do dia"). Não entram agenda, rotina, coração nem missão, porque o pedido não os cita.

### Bloco Presentes de NPC na ficha do item

- Cada linha mostra a ilustração representativa, o nome, a tag (quando houver) e o grau.
- Ilustração e nome juntos viram o controle que abre a ficha do NPC. A tag e o grau ficam fora do controle clicável.
- Dentro do controle, a ilustração é decorativa para o leitor de tela não repetir o nome; na lista e na ficha do NPC, a ilustração tem texto alternativo com o nome.
- A tag namorável aparece ao lado do nome **somente** quando o Service marcar o NPC como namorável. NPC não namorável não mostra tag.
- O grau permanece ao lado, como hoje.
- Sem ilustração ingerida, a linha mostra o nome e o aviso, sem imagem quebrada, e o controle continua abrindo a ficha do NPC.
- A UI não decide namorável, não escolhe ilustração pelo id e não inventa página.
- O Service resume a preferência geral no escopo de presentes como "Todos gostam, exceto …", no grau correspondente (P-PRE1). As exceções com grau visível continuam como linhas individuais. Se não houver exceção no escopo, o resumo diz só "Todos gostam" no grau correspondente.
- A UI não expande "universal" por conta própria: ela mostra o resumo e as exceções que o Service já resolveu.

### Catálogo e camadas

- Ingerir o fato namorável e a ilustração representativa na ficha do personagem da wiki preferida. A Fandom só confere divergência.
- A ilustração entra como asset versionado no catálogo, com a fonte registrada, no mesmo modelo do ícone do jogo.
- `CatalogNpc` passa a expor o fato já resolvido, a ilustração resolvida (caminho quando informada, estado ausente quando não) e o aniversário (estação e dia, ou ausente). O Service filtra a lista e devolve a marca da tag, a ilustração e o aniversário. A UI não lê a wiki, não classifica e não escolhe ilustração pelo id.
- O Runtime devolve a ilustração e o aniversário já resolvidos em `listGiftNpcs` e na consulta da ficha do NPC.
- Nome de NPC em português continua na regra vigente. Esta melhoria não traduz nome.

### Completude dos presentes (novo, proposta)

Duas entregas, nesta ordem:

**Entrega (a) — preferências universais já capturadas, sem depender de nova captura**

- Causa principal (ver Situação atual): a ingestão descarta o token `universal` em `SKIP_NPC_TOKENS`. A entrega (a) publica essas preferências a partir da captura já existente.
- Escopo conferido na captura: 443 itens nos graus visíveis (gosta 381, não gosta 58, odeia 4, ama 0); 139 deles não têm nenhuma preferência no catálogo hoje.
- A ingestão usa a [regra por par](#regra-por-par-de-presente) para os 71 personagens do escopo. O módulo oficial lista 72 nomes; Ratih e Judge Ross ficam fora do catálogo e Gort entra por decisão da usuária. Ver `scrape-previo.md`, Desvios.
- O Service expande os fatos gerais e aplica as exceções resolvidas na ingestão. O escopo wiki / save-known continua valendo sobre o resultado (RF-PN.13).

**Entrega (b) — completar com a captura prévia**

- A captura trouxe oito páginas com `{{Gifted item}}` fora do catálogo. Seis itens entram na avaliação: Feather, Gesha coffee bean, Large starlet milk, Small starlet milk, Failed dish e Wild seeds. As duas páginas `Fish Test/...` são descartadas.
- A ingestão parte da captura em `../data/scrape-previo.md`, com a fonte registrada. O que falta entrar no catálogo é carregado a partir dela.
- É gerado relatório do que falta, por tipo de item e por grau: para cada item da wiki que ainda não está no catálogo, o relatório registra o item, o tipo (quando a captura informar), o NPC, o grau e a fonte. O total fecha com catálogo mais faltantes, sem sobra.
- O relatório registra a causa de cada ausência. A causa principal já apurada é o descarte de `universal`; a regra "só entra presente cujo item já está no catálogo" é a secundária. Se a captura nova mostrar um tipo inteiro fora, o relatório o nomeia com a causa, sem concluir antes da conferência.
- Item que falta não é inventado na tela. Enquanto não entrar no catálogo, ele não aparece como presente; a ausência consta do relatório, não da interface.

**Efeito na tela (proposta, ver P-PRE1)**

- A captura oficial tem 381 fatos gerais em "gosta", 58 em "não gosta" e 4 em "odeia". O total por personagem é calculado na ingestão.
- Na ficha do NPC, dentro de cada grau: primeiro os presentes **próprios** do NPC; depois, recolhidos, os que **valem para todos**. Abrir o recolhido mostra esses itens com a mesma regra de estoque e de abertura da ficha do item.
- Na ficha do item, preferência universal vira o resumo "Todos gostam, exceto …" no grau correspondente. As exceções com grau visível têm linha própria. Se a regra por par selecionar neutro e houver um resumo geral visível que inclua o personagem no escopo, o personagem entra só na lista de exceções, sem linha de grau.
- Referência visual (preferência da usuária, 28/12/2026): o modelo da Fandom em `Template:Gift prefs`, com os itens próprios de cada grau e um bloco recolhido de presentes que valem para todos. Rótulos pt-BR aprovados como texto de interface em 29/12/2026: "Todos amam", "Todos gostam", "Todos não gostam" e "Todos odeiam", com ", exceto …" quando houver exclusões. São textos da interface, não nomes do jogo.

## Requisitos

Proposta RF-PN.1 a RF-PN.20 (decidido onde marcado):

- RF-PN.1: a aba Presentes, com o campo de busca vazio, lista todos os NPCs publicados com presentes.
- RF-PN.2: a busca filtra essa lista pelo nome do NPC a partir da primeira letra, em inglês e em português do jogo, sem diferenciar maiúsculas.
- RF-PN.3: existe filtro por namorável ou não, com a opção Todos. Um valor por vez.
- RF-PN.4: busca e filtro se combinam. A lista mostra só o NPC que os dois recortes incluírem.
- RF-PN.5: ao abrir o aplicativo, o filtro está em Todos e a busca está vazia. Filtro e busca não entram no estado pessoal nem na exportação.
- RF-PN.6 (decidido, P-PN4): o fato namorável vem da wiki preferida na ingestão. A UI não decide. Sem o fato na fonte, o NPC aparece só em Todos; não entra no recorte namorável nem no não namorável, e "Sem informação" não é opção do filtro.
- RF-PN.7 (decidido, P-PN1): escolher um NPC na lista abre a ficha do NPC.
- RF-PN.8: a ficha do NPC mostra a ilustração representativa e o nome já resolvido, a tag namorável somente quando o fato for verdadeiro, o aniversário (RF-PN.20), e os grupos de presentes já publicados para aquele NPC. Depois da entrega (a) da completude, os itens universais vêm separados dos próprios dentro de cada grau, como em RF-PRE.8.
- RF-PN.9: a ficha do NPC não existe hoje; esta melhoria a cria, com o conteúdo mínimo de RF-PN.8. Não acrescenta sistema de missões, agenda ou coração.
- RF-PN.10: na ficha do item, no bloco Presentes de NPC, o nome do NPC abre a ficha desse NPC. Nas linhas individuais (presentes próprios e exceções de uma preferência universal); o resumo universal de RF-PRE.9 não é uma linha por NPC.
- RF-PN.11: na mesma linha, a tag namorável aparece só quando o NPC for namorável. Sem o fato, não há tag.
- RF-PN.12: voltar da ficha do NPC devolve a origem: Presentes, ou a ficha do item.
- RF-PN.13: o escopo wiki / save-known, o estoque na lista de itens e o ocultar grupo vazio permanecem.
- RF-PN.14: a UI não traduz nome de NPC, não classifica namorável e não escolhe ícone nem ilustração de NPC pelo id.
- RF-PN.15: desktop e celular, português e inglês.
- RF-PN.16: a lista de Presentes mostra, por NPC, a ilustração representativa e o nome.
- RF-PN.17: a ficha do NPC mostra a ilustração representativa junto do nome.
- RF-PN.18: no bloco Presentes de NPC da ficha do item, cada linha individual mostra a ilustração do NPC junto do nome; ilustração e nome abrem a ficha do NPC; a tag e o grau continuam como em RF-PN.10 e RF-PN.11. Preferência universal publicada usa o resumo de RF-PRE.9, sem linha por NPC.
- RF-PN.19: ilustração ausente não esconde o NPC nem o nome; mostra aviso, sem imagem quebrada e sem arte substituta; a ilustração vem da wiki preferida na ingestão e a UI não a escolhe pelo id.
- RF-PN.20 (proposta, P-PN5 decidida): a ficha do NPC mostra o aniversário com estação e dia, vindo da página do NPC na wiki preferida. Sem dado na fonte, mostra "Não informado". A UI não infere dia nem estação.

Proposta nova RF-PRE (completude em duas entregas):

- RF-PRE.1: a entrega final é a completude: todo item que a wiki lista para um NPC nos quatro graus existe no catálogo publicado. A entrega (a) não depende dela e publica antes as preferências universais.
- RF-PRE.2 (entrega a): as preferências `universal` já capturadas são publicadas a partir da captura existente, sem esperar nova captura. Escopo conferido: 443 itens nos graus visíveis (gosta 381, não gosta 58, odeia 4, ama 0), sendo 139 sem nenhuma preferência no catálogo hoje.
- RF-PRE.3 (decidido, P-PN7): aplicar a [regra por par](#regra-por-par-de-presente) aos 71 personagens do escopo. O Service expande os fatos gerais; a UI recebe os resultados.
- RF-PRE.4: todo item publicado na entrega (a) ou na final aparece na aba Presentes, na ficha do NPC e na ficha do item, no grau correto, respeitando o escopo wiki / save-known vigente. Na ficha do item, a parte universal aparece como resumo (RF-PRE.9), não como uma linha por NPC.
- RF-PRE.5: a UI não mostra linha nem grau para um resultado oculto pela regra de RF-PRE.3.
- RF-PRE.6 (entrega b): avaliar os seis itens candidatos fora do catálogo, descartar as duas páginas de teste e usar a conferência dos 517 itens sem página de mesmo nome. Aplicar RF-PRE.3.
- RF-PRE.7: existe [relatório do que falta](../data/completude-presentes.md), por tipo de item e por grau, fechando a conta captura = catálogo + faltantes, com a causa de cada ausência. A captura de referência é `../data/scrape-previo.md`.
- RF-PRE.8 (efeito na tela, decidido — P-PRE1): na ficha do NPC, dentro de cada grau, os presentes próprios vêm primeiro e os que valem para todos vêm depois, recolhidos.
- RF-PRE.9 (efeito na tela, decidido — P-PRE1): na ficha do item, a preferência universal aparece como "Todos <grau no plural>, exceto …", seguida das exceções explícitas como linhas individuais. Sem exceção, fica só o resumo.
- RF-PRE.10: item ausente do catálogo não é inventado na interface. A UI não busca a wiki na consulta.

## Critérios de aceite

Proposta CA-PN.1 a CA-PN.17:

- CA-PN.1: abrir Presentes com o campo vazio mostra todos os NPCs publicados (71 no catálogo atual), sem exigir o `select` como único caminho. Se a entrega (b) publicar NPC novo, a lista o inclui — a contagem é a do catálogo publicado, não um número fixo.
- CA-PN.2: a primeira letra já filtra. Buscar "ben" e "Ben" encontra o mesmo NPC. Nome em português confirmado encontra o mesmo id que o inglês.
- CA-PN.3: o filtro Todos mostra namorável e não namorável. O recorte namorável esconde o não namorável. O recorte não namorável esconde o namorável.
- CA-PN.4 (decidido, P-PN4): NPC sem o fato na fonte aparece com Todos e não aparece nos dois recortes estreitos.
- CA-PN.5: busca e filtro juntos restringem a mesma lista. Sem resultado, estado vazio, sem NPC inventado.
- CA-PN.6: reabrir o aplicativo devolve busca vazia e filtro Todos.
- CA-PN.7: clicar em Ben na lista abre a ficha de Ben com os grupos dos presentes próprios publicados (Love e Dislike no catálogo atual), Banana em estoque em cor plena quando a quantidade for maior que zero, e grupo vazio oculto. Se a entrega (a) já estiver publicada, os itens universais aparecem separados depois dos próprios dentro de cada grau (RF-PRE.8) — inclusive centenas em "gosta" — sem misturar com os próprios nem esconder o exemplo da Banana.
- CA-PN.8: na ficha da Banana, nas linhas individuais, Ben aparece com a tag somente se Ben for namorável no catálogo; Leah aparece com tag somente se for namorável. O nome de cada um abre a ficha daquele NPC. Se a Banana tiver preferência universal publicada, o bloco usa o resumo de RF-PRE.9 e Ben e Leah só aparecem como linhas individuais se forem exceção explícita dela.
- CA-PN.9: NPC não namorável não mostra tag na ficha do item nem na ficha do NPC.
- CA-PN.10: voltar da ficha do NPC aberta em Presentes devolve Presentes. Voltar da ficha do NPC aberta na ficha do item devolve a ficha do item.
- CA-PN.11: o fato namorável confere com a wiki preferida depois da ingestão. Divergência da Fandom fica na ingestão e não troca a tag. A tela não inventa namorável.
- CA-PN.12: nome de NPC segue o idioma, com texto do jogo em português quando confirmado. Sem confirmação, inglês e aviso.
- CA-PN.13: esta melhoria não lê save e não altera museu, oferta nem quantidade.
- CA-PN.14: abrir Presentes com o campo vazio mostra cada NPC publicado (71 no catálogo atual) com ilustração e nome; NPC sem ilustração no catálogo aparece com nome e aviso, sem imagem quebrada. As preferências universais da entrega (a) não mudam esta lista: ela é de NPCs, e nenhum NPC é duplicado por ter fato universal.
- CA-PN.15: a ficha de Ben mostra a ilustração de Ben ao lado do nome; NPC sem ilustração mantém nome e grupos.
- CA-PN.16: na ficha da Banana, no bloco Presentes de NPC, nas linhas individuais, Ben e Leah aparecem com a ilustração ao lado do nome; clicar na ilustração ou no nome abre a ficha do NPC; tag e grau não mudam; o leitor de tela não repete o nome no controle. Se a Banana tiver preferência universal, o resumo "Todos …, exceto …" (RF-PRE.9) não vira controle clicável por NPC; só as exceções listadas abrem ficha.
- CA-PN.17: a ilustração confere com a wiki preferida depois da ingestão; divergência da Fandom fica na ingestão e não troca a ilustração; a tela não inventa ilustração.
- CA-PN.18 (proposta, P-PN5 decidida): a ficha de um NPC com aniversário na fonte mostra estação e dia. A ficha de um NPC sem aniversário na fonte mostra "Não informado", sem data inventada. Divergência da Fandom fica na ingestão.

Proposta nova CA-PRE:

- CA-PRE.1 (entrega a, exemplo retificado na execução): `Almond flour` aparece como “Todos gostam, exceto Emily, Olan e Sunny”; `Ball of goop` aparece como “Todos gostam”. Ambos usam a captura existente.
- CA-PRE.2 (entrega a): os 443 itens com fato geral oficial visível, incluindo os 139 sem preferência publicada hoje, são avaliados no escopo de 71 personagens. Os exemplos de Decidido conferem em grau, fonte, natureza e visibilidade. O Service expande o resultado de RF-PRE.3.
- CA-PRE.3 (entrega b): a aba Presentes e a ficha do item mostram os graus visíveis resolvidos por RF-PRE.3. O relatório cobre os seis candidatos, os dois descartes e a conferência dos 517.
- CA-PRE.4: o relatório de faltantes fecha a conta: itens da captura nos quatro graus = itens publicados no catálogo + itens listados como faltantes, por tipo e por grau, com a causa de cada ausência (a principal é o descarte de `universal`). Faltante continua fora das telas até a ingestão, sem ser inventado; sem fechar essa conta, a completude final não é declarada.
- CA-PRE.5: quando RF-PRE.3 selecionar neutro para um par, o par não aparece com grau em Presentes nem na ficha do item. Se houver resumo geral visível para o item no escopo do NPC, ele entra só entre as exceções. Confira `Artichoke × Macy` e `Almond flour × Olan` (neutros) e `Beer × Archie` (odeia pela Fandom; identidade da linha oficial em conferência).
- CA-PRE.6 (efeito na tela, decidido — P-PRE1): na ficha de um NPC, dentro do grau "gosta", os presentes próprios vêm antes dos universais, e os universais ficam recolhidos até abrir. Na ficha de um item universal, aparece uma linha-resumo "Todos gostam, exceto …" em vez de 71 linhas; as exceções continuam individuais e clicáveis.
  - A entrega (a) aplica essa ordem à aba Presentes existente. Ao voltar da ficha do item, a seção continua aberta com foco no item que a abriu e retorno à posição anterior. O destino clicável das linhas de NPC da ficha do item depende da entrega da ficha do NPC (P-PN1).

## Textos

"Namorável" no pedido da usuária ainda **não** está confirmado como texto do jogo. Enquanto isso, a proposta usa rótulo de interface e deixa a pergunta aberta. Dateable em inglês é o termo da wiki, também não confirmado como texto do jogo.

| Uso | pt-BR | English | Estado |
|---|---|---|---|
| Apoio da aba, lista | Com o campo vazio, a lista mostra todos os NPCs. Digite o nome em português ou em inglês. A busca começa na primeira letra. | With the field empty, the list shows every NPC. Type the name in Portuguese or in English. Search starts at the first letter. | rascunho |
| Rótulo da busca | Nome do NPC | NPC name | rascunho |
| Rótulo do filtro | Namorável | Dateable | rascunho; ver P-PN2 |
| Todos | Todos | All | reutiliza texto já aprovado |
| Opção namorável | Namorável | Dateable | rascunho; ver P-PN2 |
| Opção não namorável | Não namorável | Not dateable | rascunho |
| Tag na ficha | Namorável | Dateable | rascunho; só quando verdadeiro |
| Aniversário, rótulo | Aniversário | Birthday | rascunho; P-PN5 decidida |
| Aniversário, valor | Estação e dia, por exemplo: Primavera, dia 12 | Spring, day 12 | rascunho; formato a conferir com o texto do jogo |
| Aniversário sem dado | Não informado | Not informed | rascunho; P-PN5 decidida |
| Abrir a ficha do NPC | Abre a ficha do NPC | Opens the NPC sheet | rascunho; P-PN1 decidida |
| Voltar da ficha do NPC à ficha do item | Voltar à ficha | Back to item sheet | já aprovado na ficha única; reutilizar se essa feature entrar |
| Lista vazia | Nenhum NPC com esse nome e esse filtro. | No NPC with that name and that filter. | rascunho |
| Ficha do NPC sem presentes visíveis | Nenhum presente publicado para este NPC com o filtro atual. | No gift is published for this NPC with the current filter. | rascunho |
| Texto alternativo da ilustração | Ilustração do NPC: {nome} | NPC illustration: {name} | rascunho |
| Ilustração ausente | A ilustração não está no catálogo. | The illustration is not in the catalog. | rascunho; segue o padrão de "O ícone não está no catálogo." |
| Separação dos universais | Que valem para todos (N) | That apply to everyone (N) | aprovado em 29/12/2026 |
| Resumo universal na ficha do item | Todos amam / Todos gostam / Todos não gostam / Todos odeiam | Everyone loves it / Everyone likes it / Everyone dislikes it / Everyone hates it | aprovado em 29/12/2026 |
| Complemento quando houver exclusões | , exceto {nomes} | , except {names} | aprovado em 29/12/2026; lista no idioma da tela |

Permanecem os textos já aprovados de Presentes: Gifts, Configurações, os dois escopos, o pedido de leitura desta versão, Voltar aos presentes.

## Dados necessários

- Fato namorável, aniversário (estação e dia) e ilustração representativa por NPC, ingeridos da ficha do personagem na wiki preferida, com a fonte registrada; a ilustração como asset versionado no catálogo. O aniversário vem também da captura das páginas de NPC (`../data/scrape-previo.md`, RF-SCR.17).
- A lista completa de presentes por NPC e grau, a partir da captura prévia em `../data/scrape-previo.md`, com os itens que faltam no catálogo e o relatório por tipo e grau (RF-PRE.7).
- Os fatos universais já capturados (443 itens nos graus visíveis), usados pela entrega (a) sem nova captura. A ingestão os registra no catálogo para o Service expandir.
- Os 517 itens do catálogo sem página oficial de mesmo nome, para a entrega (b); os 520 e os 27 da captura antiga são situação histórica.
- Hoje `CatalogNpc` não tem nenhum dos campos novos (namorável, ilustração e aniversário), e a ingestão leu só o campo Gifting das fichas de item.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O fato namorável, a ilustração resolvida, a lista filtrada e a expansão da preferência universal com a sua precedência vêm do Service e do Runtime. A UI não expande `universal`, não separa próprio de universal por conta própria e não monta o resumo da ficha do item. Busca e filtro da aba não se gravam no estado pessoal. O escopo wiki / save-known continua no estado pessoal, como hoje.

## Dependências

- Padrão da Busca já publicado (campo vazio, primeira letra, estado vazio).
- Independente de PM-05 para listar, filtrar, taguear e ligar. O escopo save-known continua o atual até a leitura de save preencher o conjunto (ver `leitura-de-save.md`).
- Cruza com a ficha única (`receitas-e-ficha.md`): o bloco Presentes de NPC permanece na ficha do item; ilustração, link e tag entram nesse bloco.
- Cruza com o calendário: o aniversário do NPC alimenta a seção "Aniversários do dia" de `calendario-e-colheita.md`, que depende da ingestão do aniversário capturado (RF-SCR.17). Esta ficha não depende dela para mostrar o aniversário; sem dado, mostra "Não informado".
- A entrega (a) da completude publica as preferências universais a partir da captura já existente, sem depender de nova captura. A entrega (b) depende da ingestão da captura prévia (`../data/scrape-previo.md`), da ingestão dos itens faltantes e da conferência nas páginas de NPC e na seção `Gifting` antes de a completude final ser declarada entregue.
- Não mistura missões.

## Decisões de 28/12/2026

- **P-PN1 (clicar no NPC):** abre a ficha do NPC, no padrão da Busca. A página do NPC também é o destino do link da ficha do item.
- **P-PN4 (NPC sem o fato de namorável):** aparece só em Todos. O filtro tem três opções, e "Sem informação" não é opção (RF-PN.6, CA-PN.4).
- **P-PN5 (conteúdo da ficha do NPC):** ilustração, nome, tag de namorável, presentes e aniversário (estação e dia, ou "Não informado"). A frase que excluía aniversário saiu. Moradia e outros fatos continuam fora; cada um seria feature nova.
- **P-PRE1 (universais):** presentes próprios primeiro e os que valem para todos recolhidos na ficha do NPC; na ficha do item, "Todos gostam, exceto …" (RF-PRE.8, RF-PRE.9).
- **P-PN7 (fonte dos presentes, 28/12/2026, ok conforme recomendação):** a regra por par está em Decidido. Vale só para presentes.

## Perguntas abertas

**P-PN2. Qual é o texto do jogo para Dateable?**

O pedido cita Dateable / Namorável. Sem conferência no jogo, "Namorável" não entra como nome confirmado. Alternativa: tratar a tag como texto de interface, não como termo do jogo.
Recomendação: tratar como rótulo de interface até haver conferência no jogo; o inglês "Dateable" fica como termo da wiki.

**P-PN3. O filtro tem três opções (Todos, namorável, não namorável), no padrão do tipo da Busca?**

Proposta: sim, um valor por vez, com Todos.
Recomendação: sim, três opções, como em RF-PN.3.

**P-PN6. Qual imagem da ficha do personagem é a ilustração representativa do NPC?**

A ilustração representativa foi pedida em 28/12/2026 e substitui a proposta anterior de deixar o NPC só com o nome. Proposta: é a arte principal do personagem na ficha da wiki preferida, registrada na ingestão com o arquivo de origem; se a página tiver mais de uma imagem (retrato, corpo inteiro, por exemplo), a captura registra qual foi escolhida. A mesma ilustração vale para a lista de Presentes, a ficha do NPC e o bloco Presentes de NPC da ficha do item.
Recomendação: arte principal da ficha do personagem, a mesma nos três lugares, com a escolha registrada na captura.
