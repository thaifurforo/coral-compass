# Coral Compass — Domínio

O modelo abaixo é lógico. O catálogo é JSON versionado. O estado pessoal é um documento JSON no navegador. Não há banco no servidor.

## Catálogo

```sql
CREATE TABLE catalog_manifest (
  catalog_version TEXT PRIMARY KEY,
  generated_at TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE knowledge_source (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL, -- wiki | game-text | editorial | preserved-name | game-icon | manual-icon
  url TEXT,
  captured_at TEXT NOT NULL
);

CREATE TABLE game_term (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL, -- item | recipe | utensil | offering | altar | ingredient-group | item-type | quality | season | town-rank | machine | mastery | place | npc | gift-grade | unlock
  name_en TEXT NOT NULL,
  name_pt_br TEXT,
  pt_br_status TEXT NOT NULL, -- confirmed | game-shows-english | editorial-approved | preserved-name | unconfirmed
  source_id TEXT NOT NULL,
  pt_br_source_id TEXT,
  pt_br_reference TEXT,
  FOREIGN KEY (source_id) REFERENCES knowledge_source(id),
  FOREIGN KEY (pt_br_source_id) REFERENCES knowledge_source(id)
);

CREATE TABLE item (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  sellable INTEGER, -- true: preço informado; false: fonte confirma que não vende; null: não informado
  has_quality INTEGER NOT NULL,
  museum_donatable INTEGER NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE item_price (
  item_id TEXT NOT NULL,
  quality TEXT NOT NULL, -- basic | bronze | silver | gold | osmium | single
  amount INTEGER,
  amount_status TEXT NOT NULL, -- informed | calculated | missing | not-sellable
  source_id TEXT,
  PRIMARY KEY (item_id, quality),
  FOREIGN KEY (item_id) REFERENCES item(id)
);

CREATE TABLE utensil (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE ingredient_group (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE ingredient_group_member (
  group_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  PRIMARY KEY (group_id, item_id)
);

CREATE TABLE item_type (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE item_type_member (
  item_id TEXT NOT NULL,
  type_id TEXT NOT NULL,
  PRIMARY KEY (item_id, type_id)
);

CREATE TABLE npc (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

-- Escopo geral: nenhum seletor cobre o elenco todo; quando houver,
-- a lista inclui ou exclui NPCs. Os escopos do mesmo item não se sobrepõem.
CREATE TABLE gift_universal_preference (
  item_id TEXT NOT NULL,
  grade TEXT NOT NULL, -- love | like | dislike | hate | neutral
  source_id TEXT NOT NULL,
  npc_ids TEXT, -- lista de inclusão
  excluded_npc_ids TEXT, -- lista de exclusão
  CHECK (npc_ids IS NULL OR excluded_npc_ids IS NULL),
  FOREIGN KEY (item_id) REFERENCES item(id)
);

CREATE TABLE gift_preference (
  npc_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  grade TEXT, -- love | like | dislike | hate | neutral; ausente no bloqueio
  source_id TEXT,
  kind TEXT, -- own | general
  reason TEXT, -- só em bloqueio
  PRIMARY KEY (npc_id, item_id),
  CHECK (
    (grade IS NOT NULL AND source_id IS NOT NULL AND kind IS NOT NULL AND reason IS NULL)
    OR (grade IS NULL AND source_id IS NULL AND kind IS NULL AND reason IS NOT NULL)
  ),
  FOREIGN KEY (npc_id) REFERENCES npc(id),
  FOREIGN KEY (item_id) REFERENCES item(id)
);

CREATE TABLE machine (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE mastery (
  id TEXT PRIMARY KEY, -- farming | ranching | foraging | mining | diving | catching | fishing | combat
  term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE recipe (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  kind TEXT NOT NULL, -- cooking | crafting | processing
  utensil_id TEXT,
  machine_id TEXT,
  unlock_kind TEXT, -- mastery | initially | lab | oracle | quest | harvest | mine | ocean-farm | other
  unlock_mastery_id TEXT,
  unlock_level INTEGER,
  unlock_text TEXT, -- original da fonte
  unlock_term_id TEXT, -- termo unlock do desbloqueio compartilhado; ausente em Domínio
  processing_time TEXT,
  processing_time_status TEXT, -- informed | missing
  output_item_id TEXT NOT NULL,
  output_quantity INTEGER NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id),
  FOREIGN KEY (unlock_term_id) REFERENCES game_term(id)
);

CREATE TABLE recipe_ingredient (
  recipe_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  item_id TEXT,
  group_id TEXT,
  alternative_key TEXT,
  PRIMARY KEY (recipe_id, position)
);

CREATE TABLE artisan_use (
  item_id TEXT NOT NULL,
  machine_term_id TEXT NOT NULL,
  product_item_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  PRIMARY KEY (item_id, machine_term_id, product_item_id)
);

CREATE TABLE temple_offering (
  id TEXT PRIMARY KEY,
  term_id TEXT NOT NULL,
  altar_term_id TEXT NOT NULL,
  FOREIGN KEY (term_id) REFERENCES game_term(id)
);

CREATE TABLE offering_requirement (
  offering_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  required_quality TEXT,
  PRIMARY KEY (offering_id, item_id)
);

CREATE TABLE planting_fact (
  item_id TEXT PRIMARY KEY,
  crop_kind TEXT NOT NULL, -- land | fruit-plant | fruit-tree | ocean
  growth_days INTEGER,
  growth_days_status TEXT NOT NULL, -- informed | missing
  regrows INTEGER,
  regrow_interval_days INTEGER,
  seasons TEXT,
  town_rank_required TEXT,
  source_id TEXT NOT NULL
);

CREATE TABLE game_icon (
  term_id TEXT PRIMARY KEY,
  asset_path TEXT,
  icon_status TEXT NOT NULL, -- informed | missing
  source_id TEXT,
  FOREIGN KEY (term_id) REFERENCES game_term(id),
  FOREIGN KEY (source_id) REFERENCES knowledge_source(id)
);

CREATE TABLE field_trace (
  entity_kind TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  field_name TEXT NOT NULL,
  source_id TEXT NOT NULL,
  PRIMARY KEY (entity_kind, entity_id, field_name)
);
```

## Estado pessoal

```sql
CREATE TABLE player_state (
  schema_version INTEGER PRIMARY KEY,
  language TEXT NOT NULL, -- pt-BR | en
  day INTEGER,
  season TEXT,
  year INTEGER,
  town_rank TEXT,
  greenhouse_unlocked INTEGER NOT NULL,
  ocean_farm_unlocked INTEGER NOT NULL
);

CREATE TABLE inventory_quantity (
  item_id TEXT PRIMARY KEY,
  quantity INTEGER NOT NULL
);

CREATE TABLE owned_utensil (
  utensil_id TEXT PRIMARY KEY
);

CREATE TABLE owned_machine (
  machine_id TEXT PRIMARY KEY
);

CREATE TABLE mastery_level (
  mastery_id TEXT PRIMARY KEY,
  level INTEGER -- 0 a 10; ausência significa não informado
);

CREATE TABLE museum_mark (
  item_id TEXT PRIMARY KEY,
  donated INTEGER NOT NULL
);

CREATE TABLE offering_mark (
  offering_id TEXT PRIMARY KEY,
  completed INTEGER NOT NULL
);

CREATE TABLE item_preference (
  item_id TEXT PRIMARY KEY,
  preference TEXT NOT NULL -- sell | keep
);

CREATE TABLE player_gift_scope (
  scope TEXT NOT NULL -- wiki | save-known
);

CREATE TABLE known_gift_fact (
  fact_key TEXT PRIMARY KEY -- npcId:itemId:grade
);
```

Preferência ausente significa “sem preferência”. Quantidade ausente significa zero.

`player_gift_scope` e `known_gift_fact` fazem parte do documento JSON do estado pessoal (`schemaVersion` 2), junto com inventário e demais marcações. O escopo padrão é `wiki` (todos os presentes publicados na wiki). `known_gift_fact` guarda o que o save já registrou como conhecido; nesta release permanece vazio até existir leitura de save. Limpar o estado pessoal devolve o escopo `wiki` e esvazia `known_gift_fact`.

## Agregados

### Catálogo
- `CatalogManifest`, `KnowledgeSource`, `GameTerm`, `GameIcon`, `FieldTrace`
- Responsabilidade: versionar fatos do jogo, o ícone do jogo e a fonte de cada campo.

### Item
- `Item`, `ItemPrice`, `ItemType`, `ArtisanUse`, `PlantingFact`
- Responsabilidade: ficha de consulta, preço, tipo pelo campo Type, museu, uso artesanal e plantio.

### Receita
- `Recipe`, `RecipeIngredient`, `IngredientGroup`, `Utensil`, `Machine`, `Mastery`
- Responsabilidade: ingredientes, grupo genérico, alternativa, utensílio de cozinha, máquina de processamento, rendimento, tempo e requisito de desbloqueio do menu Criação.

### Templo
- `TempleOffering`, `OfferingRequirement`
- Responsabilidade: altar, itens, quantidade e qualidade pedida.

### Presente de NPC
- `Npc`, `GiftUniversalPreference` e `GiftPreference` no catálogo; `player_gift_scope` e `known_gift_fact` no estado pessoal
- Responsabilidade: quais NPCs existem na fonte com lista de presentes; para cada par NPC e item publicado no catálogo, o grau ama, gosta, não gosta ou odeia; o que a tela mostra conforme o escopo escolhido pela jogadora. Não inventa NPC, grau nem item fora do catálogo.

### Progresso
- `PlayerState` e as marcações pessoais
- Responsabilidade: o que a jogadora já fez, tem ou prefere. Não altera o catálogo.

## Objetos de valor

- `Locale`: `pt-BR` ou `en`
- `DisplayName`: texto mostrado, idioma pedido e se o pt-BR está confirmado
- `GameIcon`: caminho do arquivo ingerido, ou status `missing` quando a ingestão não tiver o ícone
- `Quality`
- `Season`
- `TownRank`
- `SellKeepPreference`
- `GiftPreferenceGrade`: `love`, `like`, `dislike`, `hate`
- `GiftScope`: `wiki` ou `save-known`
- `GiftStockAppearance`: `in-stock` ou `out-of-stock`, para a lista da aba Presentes
- `RecipeReadiness`: `ready`, `almost`, `blocked`
- `PlantingVerdict`: viável ou inviável, com motivo
- `MissingFact`: campo sem dado na fonte

## Relacionamentos

- Um `GameTerm` nomeia um item, receita, utensílio, oferta, altar, grupo de ingrediente, tipo de item, qualidade, estação, rank, máquina, Domínio, local, NPC, grau de presente ou desbloqueio compartilhado.
- Um `Npc` tem termo próprio. `gift_universal_preference` liga item, grau, fonte e escopo; `gift_preference` liga NPC e item e substitui o resultado geral quando há registro por par. O JSON grava bloqueio com `npcId`, `itemId` e `reason`, sem `grade`. Neutro conserva fonte e natureza. Só entram itens do catálogo, e neutros e bloqueios ficam ocultos na consulta.
- Um `GameIcon` pertence ao termo de item, receita, grupo de ingrediente, utensílio ou máquina. O caminho só existe quando `icon_status` for `informed`.
- Um item pode ter preços por qualidade, usos artesanais, fato de plantio, marca de museu e preferência.
- `sellable: true` exige ao menos um preço informado em `itemPrices`. `sellable: false` exige evidência na fonte de que o item não pode ser vendido e não tem preço. `sellable: null` significa que não há preço nem confirmação de venda proibida; a ficha devolve `missing`. O cálculo de preços ausentes pela RF-02 fica no Service.
- Uma receita tem ingredientes. O ingrediente aponta para um item ou para um grupo. Alternativas compartilham `alternative_key`.
- Receita de cozinha aponta para um utensílio. Receita do menu Criação não aponta para utensílio nem para máquina, e guarda o requisito de desbloqueio. Receita de processamento aponta para uma máquina.
- Um grupo tem muitos itens.
- Um tipo de item nomeia um termo `item-type`. Um item pode ter vários tipos quando a wiki publica mais de um valor no campo Type.
- Uma oferta tem altar e vários requisitos.
- O estado pessoal referencia ids do catálogo e não copia nome, preço nem regra.

## Regras de domínio

- Busca compara o texto digitado com `name_en` e com `name_pt_br` resolvido conforme `ptBrStatus`, sem diferenciar maiúsculas nem acentos. O idioma da tela não restringe a busca.
- Tipo de item vem do campo Type da ficha na wiki oficial, ingerido em `item_type` e `item_type_member`. O nome do tipo segue o idioma da tela pelo `game_term` do tipo, com a mesma regra de nome exibido dos demais termos.
- Filtro por grupo de ingrediente usa `ingredient_group` e `ingredient_group_member` já publicados no catálogo. Esse filtro não exige ingestão nova; só expõe na consulta o que receitas e grupos genéricos já carregaram.
- Nas listas da Busca e do Inventário, o filtro de tipo aceita `all` (sem restrição), o id de um tipo publicado (só itens membros; item com dois tipos entra em cada filtro correspondente) ou `no-type` (só itens sem Type publicado). O filtro de grupo aceita `all`, o id de um grupo publicado ou `no-group` (só itens que não são membro de grupo publicado). Desde a T-52, grupo marcado `giftOnly` ([P-PRE2](features/npc-e-presentes.md#linhas-sem-grupo-equivalente)) não é opção do filtro nem conta como grupo publicado em `no-group`.
- Busca, tipo, grupo e ordenação combinam na mesma lista. Com filtros ativos e lista vazia, a causa é o filtro e não apenas o nome digitado.
- Ordenação alfabética usa o nome de exibição já resolvido no idioma da tela, comparado sem diferenciar maiúsculas nem acentos; em empate, compara o texto literal e depois o id do item. A ordem alfabética das opções nos selects de tipo e de grupo segue a mesma regra no idioma pedido. Ordenação por quantidade usa o estoque gravado. Ordenação por valor de venda usa o preço basic quando o item tem qualidade, ou single quando não tem; item não vendável ou sem preço informado fica por último nesse critério. Empate nos critérios numéricos cai para a mesma ordem alfabética.
- Controles de tipo, grupo e ordenação ficam na sessão do Runtime, compartilhados entre Busca e Inventário. Não entram no estado pessoal nem no arquivo de exportação. Ao reabrir o aplicativo, voltam a `all`, `all` e ordem alfabética crescente.
- `GameTerm.sourceId` registra a fonte original do termo. `ptBrSourceId` é opcional e registra a fonte específica do nome em pt-BR. Registros oficiais antigos podem usar `sourceId` como fallback.
- Nome exibido: em `en`, sempre `name_en`. Em `pt-BR`, `DisplayName.ptBrResolved` é verdadeiro para os estados oficiais `confirmed` e `game-shows-english`, além de `editorial-approved` e `preserved-name`. Nesses casos usa `name_pt_br`. Nos demais casos usa `name_en` e `DisplayName.ptBrConfirmed` é falso, com aviso na interface.
- `ptBrStatus` aceita `confirmed`, `game-shows-english`, `editorial-approved`, `preserved-name` e `unconfirmed`. `confirmed` exige fonte `game-text`. `game-shows-english` também exige fonte oficial `game-text` e nome pt-BR idêntico a `name_en`. `editorial-approved` exige `ptBrSourceId` de tipo `editorial`. `preserved-name` exige `ptBrSourceId` de tipo `preserved-name`. Ambos exigem `ptBrReference` não vazia, que registra a decisão e sua referência sem dados pessoais.
- Nome editorial aprovado precisa ser válido como nome do jogo. Nome preservado só é válido para NPC inequívoco e deve ser idêntico a `name_en`. Títulos precisam de revisão editorial. Estado `unconfirmed` não contém tradução resolvida.
- Preço calculado: Bronze `basic * 1.15`, Silver `basic * 1.30`, Gold `basic * 1.50`, Osmium `basic * 2`. Arredonda para o inteiro mais próximo. Metade arredonda para cima. Preço próprio da fonte vence o multiplicador. A ficha e o Calendário usam o mesmo resolvedor no Service. Sem preço informado para a qualidade e sem `basic`, o preço fica ausente.
- Para `Infobox food` com preço básico numérico, cada qualidade usa o parâmetro explícito da ficha ou, na ausência dele, o valor que a wiki exibe pelo `Template:Sell prices` com `type=Food`. A ingestão lê os fatores da captura (bronze 1,15; prata 1,25; ouro 1,50; ósmio 2,00) e reproduz o `round0` do MediaWiki, com metade para longe de zero. São valores exibidos pela fonte e entram como `informed`, com a ficha como fonte e `sellPriceFromFoodTemplate` como rastro adicional do modelo. O cálculo da RF-02 continua no Service para preços que a fonte não informa.
- Crop Price não entra no preço.
- Grupo genérico é cumprido por qualquer membro em estoque, somando quantidades até a pedida.
- Alternativa explícita aceita qualquer um dos itens da alternativa.
- Receita pronta: ingredientes nas quantidades; se for cozinha, utensílio possuído; se for processamento, máquina possuída; se for do menu Criação, craft liberado.
- Quase pronta: faltam no máximo 2 ingredientes distintos, ou falta só o utensílio, a máquina ou o Domínio. Faltar um desses requisitos e 1 ou 2 ingredientes continua quase pronta. Faltar 3 ou mais ingredientes distintos é bloqueada.
- Falta de quantidade conta como falta daquele ingrediente.
- Receita do menu Criação e receita de processamento não exigem utensílio de cozinha.
- Desbloqueio compartilhado de receita do menu Criação aponta para um termo `unlock` em `unlockTermId`, opcional. O `nameEn` do termo é igual ao `unlockText`, que continua guardando o original da fonte. O Service resolve o nome uma vez, com a regra de nome exibido, e devolve o mesmo `unlockName` na lista e na ficha. Domínio não usa esse termo: o nome é composto pelo Domínio e pelo nível. Sem termo, vale o original como não confirmado. O termo só nomeia o desbloqueio; quem libera o craft é `unlockKind`.
- Craft do menu Criação com requisito de Domínio só libera quando o nível informado for maior ou igual ao pedido. Nível não informado não libera.
- Texto de desbloqueio que vem da wiki pode receber tradução `editorial-approved` com fonte e referência à aprovação. Conferir no jogo os nomes citados na frase não torna a frase oficial.
- Craft com desbloqueio inicial conta como liberado. Fazenda subaquática já registrada no MVP cobre o requisito de fazenda subaquática. Laboratório, missão, DLC e amizade aparecem na ficha e não entram como prontos enquanto o MVP não registrar esse desbloqueio.
- Sem rendimento informado na fonte, a receita não entra no catálogo.
- Dia de colheita: plantio no dia `D` com `N` dias de crescimento cai no dia `D+N`, contando a partir do início da estação de plantio, com 28 dias por estação. Passando de 28, cai na estação seguinte, no dia `D+N−28`. Cultura de uma estação é viável quando `D+N <= 28`.
- Cultura de duas estações segue viável na segunda estação, desde que a colheita caiba nas duas. Estufa impede tratar cultura de terra como morta na virada. Árvore frutífera amadurece em 28 dias, não morre fora de estação e só frutifica na estação dela. Cultura oceânica só entra com a fazenda subaquática liberada.
- Se o nível da Classificação da Cidade for menor que o exigido, a semente fica marcada como bloqueada e permanece na lista.
- O calendário não calcula lucro.
- Importação inválida não altera o estado atual.
- Limpar estado pessoal não apaga o catálogo.
- A consulta devolve o ícone ingerido do termo. A UI não escolhe ícone pelo id e não busca a wiki.
- Ícone com status `missing` não esconde o nome. A tela mostra o nome e o aviso de ícone ausente.
- O ícone publicado segue a ordem jogo local, wiki oficial e anexo manual quando ainda pendente. As fontes usam `game-icon`, `wiki` e `manual-icon`. A Fandom só confere divergências. Nunca usar ilustração representativa como ícone de item. A ilustração representativa do NPC é outro asset, com fonte própria (ver `features/npc-e-presentes.md`).
- Exceção de `manual-icon` aprovada em 2026-12-29: restrita aos cinco grupos Any bar, Any gem, Any kelp, Any kelp essence e Any Organic. A imagem é um agrupamento de ícones reais do jogo em uma só, feito com auxílio de IA apenas como conveniência de edição; poderia ter sido montada em editor de imagens e nada foi gerado pela IA. Imagens de conservas e dos grupos Any Artifact e Any Fossil podem vir da Fandom e ser registradas como extraídas do jogo (`game-icon`). Árvore sem ícone próprio no jogo nem na wiki reutiliza arquivo e fonte do ícone da semente já publicado.
- A ingestão escolhe a fonte de presentes pela [regra por par](features/npc-e-presentes.md#regra-por-par-de-presente), no escopo de personagens definido na feature. A consulta não lê a wiki durante o uso.
- Graus visíveis são `love`, `like`, `dislike` e `hate`. Se a regra por par selecionar neutro ou resultar em sem informação, a ficha e a aba Presentes não exibem grau para o par.
- Com escopo `wiki`, a ficha e a aba mostram todo fato publicado no catálogo. Com escopo `save-known`, só aparece fato cuja chave `npcId:itemId:grade` estiver em `known_gift_fact`.
- Nesta release não há leitura de save. Se a jogadora escolher `save-known` sem fatos conhecidos, a consulta não inventa conhecimento: devolve listas vazias de presente e o aviso aprovado de que a leitura de save ainda não está nesta versão. A leitura completa de save, com interruptor no mesmo painel, é release posterior; quando existir, o save poderá preencher `known_gift_fact` sem preencher museu, oferta nem o restante do inventário.
- Na aba Presentes, item com quantidade maior que zero no inventário resolve para aparência em estoque; quantidade zero ou ausente resolve para fora de estoque. A UI não calcula estoque; o Service devolve a marca.
- Grupo de presentes de um NPC sem item publicado no catálogo não aparece na aba.

## Fontes de verdade

### Catálogo
- Fatos de preço, receita, museu, templo e plantio: wiki oficial registrada na ingestão, com divergência anotada.
- Tipo de item (campo Type da ficha): wiki oficial registrada na ingestão, com conferência na Fandom quando aplicável.
- Grupo de ingrediente para filtro: catálogo já publicado com receitas e membros de grupo; o filtro só consulta esse vínculo.
- Ícone de item, receita, grupo de ingrediente e utensílio: procurar primeiro no jogo local e depois na wiki oficial. Se continuar pendente, anexar imagem manualmente, com fonte `manual-icon`, respeitada a exceção restrita aos cinco grupos do lote revisado. Usar tipos `game-icon`, `wiki` e `manual-icon` conforme a origem; reuso de ícone já publicado mantém o arquivo e a fonte do termo de origem. Nunca usar ilustração representativa como ícone. A Fandom só confere divergências, exceto imagem de conserva ou grupo registrada como extraída do jogo conforme a exceção aprovada.
- Nome em pt-BR e ícone do jogo: a instalação local tem prioridade. Só demonstração do jogo comprova texto localizado. Se indisponível, usar lote manual com sugestões e campo livre ou pedir imagem, nunca ilustração representativa. A wiki oficial rege os demais fatos e a Fandom serve só para conferir divergências, exceto nos presentes de NPC (regra por par em `features/npc-e-presentes.md`, Decidido).
- Nome em pt-BR aprovado editorialmente ou preservado exige fonte e referência conforme o contrato de `GameTerm`. Guia ou tradução literal não confirmam texto do jogo.
- Presente de NPC: regra por par personagem × item em `features/npc-e-presentes.md` (Decidido), com fonte por fato. Nome de NPC: wiki preferida `coralisland.wiki`, com divergência anotada e Fandom só para conferência. Nome de NPC e de grau em pt-BR segue o texto do jogo quando confirmado.

### Consulta complementar: Coral Guide

Use o [Coral Guide](https://coral.guide/) como fonte alternativa para pesquisar e conferir dados de Coral Island. Se houver divergência, registre o campo, os valores e os links das fontes consultadas. O guia não substitui a wiki oficial como fonte dos fatos publicados nem altera as regras de conferência e as exceções vigentes da Fandom.

Para consultar em Português (Brasil), abra **My Guide → Menu → Settings**, selecione **brazilian portuguese** em **Language** e clique em **Save**. A opção localiza nomes de itens e outras referências do jogo. Os menus, botões e demais textos da interface do guia continuam em inglês.

Para nomes em pt-BR, os arquivos do jogo e a validação direta da mantenedora no jogo têm precedência sobre o guia. O nome encontrado no Coral Guide é uma pista de pesquisa e, sozinho, não confirma o texto do jogo para publicação no Coral Compass.

### Estado pessoal
- Navegador da jogadora e arquivo de exportação.
- Esse estado não é fonte do catálogo e não entra no repositório.
