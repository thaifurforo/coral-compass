# Refatoração do domínio e do catálogo

**Classificação:** chore
**Estado:** proposta (avaliação contra o código e o catálogo de 28/12/2026; nenhuma alteração de código)
**IDs:** RF-REF.1 a RF-REF.27, CA-REF.1 a CA-REF.24, P-REF1 e P-REF3 (abertas). P-REF2, P-REF4 e P-REF5 foram respondidas em 28/12/2026 e estão em Decisões. Cita P-SCR2 de [`scrape-previo.md`](./scrape-previo.md), já decidida. Preserva os IDs PM, RF e CA existentes.

## Objetivo e limite

Avaliar se a refatoração do domínio e do catálogo faz sentido com o código atual e recomendar o menor recorte que as features mapeadas exigem. Para cada mudança: a feature que a exige, o risco e a prova de equivalência. Para cada ponto recusado: o que não refatorar.

Limite: documentação e proposta. Não altera código, catálogo, PRD nem roadmap. Não autoriza reescrita ampla. Nada de dado é inventado. A UI não calcula, não classifica, não traduz e não escolhe ícone pelo id. As issues 132 e 135–138, de traduções e ícones, estão em outra frente de trabalho; aqui entram só como dependência e risco de conflito.

## Situação atual

Conferido em `catalog/catalog.json` (`mvp-0.8.0`: 1.097 itens, 73 NPCs, 1.645 preferências, 89 fatos de plantio) e no código em 28/12/2026.

### 1. `seasons` como texto

- `src/types/catalog.ts`: `PlantingFact.seasons: string | null`. `catalog-load.ts` aceita só `string`, sem validar token, estação ou ordem.
- `src/service/plantings.ts`: `parseSeasons` quebra por vírgula e descarta em silêncio o que não reconhece.
- Os 89 fatos têm estação em 10 combinações, nenhuma nula. Há ordem não canônica (`winter,spring`).

### 2. Preço duplicado

- `src/service/get-item.ts` aplica a RF-02: preço informado prevalece; sem qualidade superior e com `basic`, calcula 1,15, 1,30, 1,50 e 2,00 com metade para cima; `single`, `not-sellable` e sem Crop Price.
- `src/service/plantings.ts` tem outro `pricesFor` e outro `qualityLabel`. Só lê `itemPrices`, devolve `missing` e não conhece `not-sellable`.
- Dos 265 itens com qualidade, 68 têm só `basic`. Os 89 fatos de plantio são de itens com qualidade; 68 caem nesse caso. A ficha mostra o calculado e o calendário mostra "não informado".
- `itemPrices`: 1.529 linhas, sendo 1.257 informadas (1.053 de qualidade e 204 `single`) e 272 ausentes (68 × 4).

### 3. Versão exata do catálogo

- `src/config/app.ts`: `EXPECTED_CATALOG_VERSION = 'mvp-0.8.0'`. `catalog-store.ts` busca com `?v=` e `no-cache`. `catalog-load.ts` recusa versão diferente.
- Os scripts de ingestão têm constantes de versão próprias (de `mvp-0.3.0` a `mvp-0.8.0`). Rodar um script antigo regride a versão. É risco operacional, não motivo para afrouxar o loader.

### 4. Presentes: unicidade e preferência universal

- `GiftPreferenceGrade` tem quatro graus (`love`, `like`, `dislike`, `hate`). Não há neutro. `GiftPreference` é `{ npcId, itemId, grade, sourceId }`.
- `scripts/wiki-npc-gift-utils.mjs`: `SKIP_NPC_TOKENS` contém `universal`, `everyone`, `all`, `every villager` e `every character`. `resolveNpcId` devolve nulo para eles, e a preferência universal é descartada. A coleta usa só os quatro graus nomeados, então `neutral` some.
- `ingest-npc-gifts.mjs` monta um mapa por `npcId:itemId` e lança erro em grau conflitante. `validate-seed.mjs` e `catalog-load.ts` recusam par duplicado. Hoje há 0 duplicatas em 1.645.
- Recontagem da captura local (`.ingest/item-wiki-ficha.json`, 1.097 páginas, 577 capturadas, 550 com algum grau de presente), em 28/12/2026:
  - universal: gosta 381, não gosta 58, odeia 4, ama 0, neutro 71 (oculto);
  - 443 itens nos graus visíveis, todos em `catalog.items` (origem: os 441 da captura antiga, mais `polyphemus-moth` e `silver-arowana`, que a captura de 28/12/2026 incluiu); nenhum com universal visível em mais de um grau;
  - 139 desses 443 não têm nenhuma preferência no catálogo;
  - 261 dos 381 universais de gosta citam algum NPC em outro grau ou como neutro (45 dos 58 de não gosta; 1 dos 4 de odeia);
  - 333 exceções neutras em itens com universal visível, hoje descartadas;
  - 1.155 pares nominais já publicados pertencem a esses 443 itens; nenhum repete o grau do universal;
  - os 73 nomes do `Gifting` existem como termos de NPC.
- `.catalog/domain.md` declara chave `(npc_id, item_id, grade)`; a aplicação exige `(npc_id, item_id)`. A aplicação é a regra que protege a tela; a divergência é de documentação.

### 5. Campos de NPC

- `CatalogNpc` é `{ id, termId }`. Não há namorável nem ilustração. `readNpcs` ignora campos extras e `gift-consult.ts` entrega só id e nome.
- Os 73 NPCs têm nome em pt-BR não confirmado. A captura de 28/12/2026 tem 91 páginas de personagem; 73 entradas do catálogo resolvem para 71 páginas (`Krakatoa` e `Miranjani` não têm página própria). Namorável na wiki: 30 entradas no catálogo, 29 pessoas (Miranjani e Princess Miranjani são uma só); `Raina` é namorável e não está no catálogo. Nenhuma página traz `dateable = No`.

### 6. Semente ligada ao produto

- `PlantingFact` é indexado pelo produto (`itemId`). Não tem semente, custo, loja nem rendimento.
- Os 89 fatos são de produtos com qualidade. Só 9 itens têm `seed` no id, e nenhum é semente dos 89. `Banana seedling` não é item do catálogo.
- A captura de 28/12/2026 tem `seed`, `seed_price` e `{{Shop availability}}` nas 89 páginas de produto (Banana: `Banana seedling`, 800, Sam's General Store, rank E). Rendimento aparece só na prosa, em 19 frutíferas (12 com 2 e 7 com 3); as outras 70 ficam sem fonte.
- `ingest-mvp-catalog.mjs` fixa 10 dias e rebrota 4 para planta frutífera, e 28 dias e rebrota 4 para árvore frutífera. 15 fatos não têm `townRankRequired`.
- Casar nome de semente com produto erra em `Lily seeds` e `Lily_(flower)`. O vínculo tem de ser por id explícito.
- Lírio: `lily` e `lily-flower` apontam para a mesma página da wiki (`Lily (flower)`), mas cada um guarda fatos diferentes. Proposta: unir em `lily`, migrando as preferências de Charles e Yuri, o uso artesanal, o ícone e o vínculo de tipo, e só depois remover `lily-flower` (ver `scrape-previo.md`, Proposta).

## Decidido

Decisões da usuária em 28/12/2026 que afetam este módulo:

- Captura prévia antes; refatoração só no recorte que a captura justificar.
- Presentes: todos os itens dos quatro graus aparecem, com validação, carga do que falta e explicação das ausências. O grau neutro continua oculto.
- Calendário e colheita: lucro mínimo = base × rendimento, com rebrota, menos custo da semente; árvore frutífera em uma estação de fruta inteira, com a árvore madura (P-CAL.1). A PM-04 foi incorporada a esta melhoria e substitui a CA-74. A ficha de colheita mostra estações de plantio e produção, tempo até as colheitas e tipo. Isso exige semente, rendimento e estações tipados.
- Estado pessoal e save: PM-14 depende da PM-05 e fica para depois da leitura de save, que é de outra frente de trabalho. `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` segue falso.
- Item e receita: a usuária aceitou incluir a proposta 6 neste módulo. Os requisitos dela ainda aguardam ok.
- Traduções e ícones são de outra frente de trabalho. Nome em pt-BR só com texto do jogo confirmado. O catálogo não consulta a wiki em tempo de uso.
- Grupo "Qualquer…" é grupo de itens que pode ser usado em uma receita. Nunca é receita. O item cadastrado no grupo aparece nas receitas que pedem o grupo.
- Sementes não viram itens agora (P-REF2). O vínculo, o custo, a loja e o rank ficam no fato de plantio.
- As 8 receitas com nome de grupo contradizem essa decisão. O texto do jogo diz que a Gosma de Replicação duplica itens, o que responde P-REF4 como dado, não como decisão da usuária. A remoção é a proposta da seção 7; com ela, P-REF5 deixa de ter objeto.
- Rendimento sem fonte conta como 1 no lucro mínimo, com indicação na tela. O catálogo guarda o dado como ausente (P-SCR2, em `scrape-previo.md`).

## Proposta

### Veredito

Faz sentido refatorar, em recorte pequeno de contrato e de dados. Não faz sentido reescrever o catálogo, trocar o validador manual por biblioteca, remover a checagem exata de versão, criar segundo grau para o mesmo par, mexer nas pipelines de tradução e ícones, alterar o estado pessoal ou unificar os scripts de ingestão.

Seis mudanças de contrato e uma correção de dados, que vem antes da sexta (seção 7):

1. `seasons` vira lista validada.
2. Resolvedor único de preço no Service.
3. Presentes ganham fato universal por item e grau, com exceções explícitas. **Não depende da captura nova e pode vir antes dela.**
4. `CatalogNpc` carrega namorável, ilustração e aniversário resolvidos.
5. `PlantingFact` ganha vínculo com a semente, custo, lojas, rendimento e, se confirmado, estações de produção.
6. Receita passa a ser forma de obter o item, sem nome nem ícone duplicados. **Entrega separada, depois das issues 132 e 135–138.**

Ficam: o loader manual, a versão exata, a unicidade explícita por par, o catálogo como fonte de fato informado ou ausente, o estado pessoal, os grupos, as pipelines de tradução e ícones e a UI.

### 1. `seasons` como lista validada

**Feature:** calendário de 28 dias, lucro mínimo, ficha de colheita e correção do dia de colheita.

- `seasons: SeasonId[] | null`, com `SeasonId = 'spring' | 'summer' | 'fall' | 'winter'`, definido em Types e compartilhado com o calendário.
- O loader valida lista, token, ausência de duplicata e ordem canônica; entrada inválida derruba o carregamento. `null` continua sendo ausência.
- `productionSeasons` entra só se a captura confirmar estação distinta, com o mesmo validador.
- A ingestão converte os 89 textos. `parseSeasons` sai de `plantings.ts`.
- **Risco:** médio-baixo. Token desconhecido, antes ignorado, passa a falhar; é intencional e entra no relatório. `plantings.ts` também é tocado pela correção do dia de colheita, então é preciso coordenar.
- **Prova:** para os 89 textos, a lista gerada é igual ao `parseSeasons` atual, conjunto a conjunto. Golden de `listPlantings` (data, estação, rank, estufa, oceano) igual antes e depois. Loader recusa estação inválida. Nenhuma mudança visual.

### 2. Resolvedor único de preço

**Feature:** lucro mínimo, ficha e calendário com preço por qualidade, mesma regra nas duas telas.

- `src/service/item-prices.ts`, função pura `resolveItemPrices({ catalog, item, language })`, devolve linhas com `amount` e `amountStatus` (`informed`, `calculated`, `missing` ou `not-sellable`).
- Move para lá a lógica de `get-item.ts` (`QUALITIES`, `calculatedFromBasic`, `informedAmount`, nome de qualidade). `plantings.ts` mapeia as linhas para `SellPriceFact`, sem segundo `pricesFor`.
- O catálogo guarda só o fato informado ou ausente. `calculated` é resultado do Service.
- Exibição: pela recomendação de P-REF1, o calendário mostra o calculado nos 68 fatos. Os 21 completos não mudam.
- **Risco:** médio. 68 de 89 fatos saem de `missing` para `calculated` nas quatro qualidades superiores. Testes de `plantings` e `get-item` que fixam o comportamento antigo são atualizados com o delta declarado. Arredondamento, `single`, `not-sellable` e ausência de `basic` não mudam.
- **Prova:** golden de `getItem` antigo contra o resolvedor, nos 1.097 itens: saída idêntica. Nos 89 fatos: os 21 completos idênticos; os 68 mudam só nas superiores, com `basic` intacto. `Basic 50` vira 58, 65, 75 e 100. Uma única implementação de `calculatedFromBasic` no código.

### 3. Presentes: fato universal e exceções explícitas (novo)

**Feature:** presentes nos quatro graus, lista de NPCs, ficha do NPC e bloco de presentes da ficha do item.

**Ideia:** um fato universal por item e grau, sem gravar um par por NPC. As exceções explícitas, inclusive as neutras, são gravadas, porque sem elas a tela mostraria errado. O Service expande.

**Precedência (confirmada em `Module:Gifted item` em 28/12/2026; a lista de personagens do universal precisa de decisão, ver Risco)**, para um NPC e um item:

1. grau nomeado explícito do par → esse grau;
2. neutro explícito do par → nada é exibido;
3. universal do item → grau universal;
4. senão → nada.

**Tipos (`src/types/catalog.ts`):**

```ts
export type GiftUniversalPreference = {
  itemId: string
  grade: GiftPreferenceGrade
  sourceId: string
}

export type GiftNeutralException = {
  npcId: string
  itemId: string
  sourceId: string
}

// CatalogDocument
giftUniversalPreferences?: GiftUniversalPreference[]
giftNeutralExceptions?: GiftNeutralException[]

// NpcGiftGroup: universalItems: NpcGiftListItem[]
// ItemSheet: giftUniversal: { grade: GiftPreferenceGrade; gradeName: DisplayName } | null
```

`giftPreferences` não muda (1.645 linhas). `GiftPreferenceGrade` continua com quatro graus.

**Efeito na ingestão** (`wiki-npc-gift-utils.mjs` e `ingest-npc-gifts.mjs`):

- Os cinco tokens de `SKIP_NPC_TOKENS` viram fato universal no grau nomeado. Universal neutro fica no bruto e no relatório, sem publicação.
- Neutro nominal vira exceção só se o item tem universal visível. Os demais vão ao relatório.
- Erro se um item tem universal em mais de um grau visível, ou se um par tem neutro e grau nomeado.
- `fieldTraces` de `giftPreference` por item continuam. A versão sobe.

**Efeito na validação** (`validate-seed.mjs` e `catalog-load.ts`): universal com item, grau nomeado e fonte, no máximo um por item. Neutro com NPC, item e fonte, sem repetir par de `giftPreferences`, e só com universal no item. Par explícito com o mesmo grau do universal é recusado, porque não é exceção (0 casos hoje). Em catálogo antigo, os arrays novos carregam como `[]`.

**Efeito no Service** (`gift-consult.ts`): função pura de resolução por par, na ordem acima; neutro nunca sai. `getNpcGifts` devolve `items` (próprios) e `universalItems` (recolhidos) em cada grupo. `giftPreferencesForItem` devolve os pares explícitos (exceções) e `giftUniversal`. `listGiftNpcs` não muda. A UI só mostra.

**Escopo e exemplos:** o escopo é de 71 personagens (ver a lista de risco abaixo). Os pares resolvidos pelo universal não são calculados nem publicados como total aqui: a regra por par está em [`../features/npc-e-presentes.md`](../features/npc-e-presentes.md) (Decidido), e o cálculo dos pares é da ingestão (T-52, issue 149). Os exemplos Almond flour, Artichoke, kimchi, cevada e gigante estão na mesma seção.

**Risco:**

- "Todos os NPCs publicados" pode incluir NPC que o módulo da wiki não lista como presenteável. Em 28/12/2026, `Module:Gifted item/data` lista 72 nomes: `Ratih` e `Judge Ross` estão na lista e fora do catálogo, e ficam fora do escopo; `Gort` está no catálogo e fora da lista, e a usuária decidiu que ele entra (ver `scrape-previo.md`, Desvios).
- A ingestão depende de `.ingest/`, fora do Git. O JSON versionado é a fonte.
- Conflito com `catalog/catalog.json` e a versão nas issues 132 e 135–138.
- A ficha do NPC recebe 381 universais em gosta; por isso o bloco é recolhido.

**Prova:** `giftPreferences` com as 1.645 linhas de antes, 73 NPCs e 0 duplicatas. Com arrays universais vazios, `getNpcGifts` e `giftPreferencesForItem` dão o resultado de hoje para os 73 NPCs e 1.097 itens. Com dados, a precedência passa nos exemplos de `npc-e-presentes.md` (Decidido), e a contagem de pares resolvidos pelo universal é conferida na ingestão (T-52, issue 149); neutro nunca aparece na saída.

### 4. NPC: namorável, ilustração e aniversário

**Feature:** lista de Presentes no padrão da Busca, filtro namorável, ficha do NPC, ilustração e aniversário (seção "Aniversários do dia", em `calendario-e-colheita.md`).

- `CatalogNpc` ganha `dateable: boolean | null` (`null` é desconhecido, não falso) e `illustration: { assetPath: string | null; status: 'informed' | 'missing'; sourceId: string | null }`.
- Loader e `validate-seed` validam fonte, tipo e existência do asset. `fieldTraces` registra `entityKind: 'npc'`.
- `gift-consult.ts` devolve fato e ilustração resolvidos em `NpcListEntry`, na ficha do NPC e no bloco da ficha do item.
- O asset fica em diretório próprio, fora de `icons` e de `catalog/icons/`. O formato é combinado com o pipeline das issues 135–138.
- **Risco:** médio. Conflito provável com as issues 132 e 135–138. NPC sem fato fica em Todos e fora dos dois recortes estreitos. Ilustração ausente não vira imagem quebrada.
- **Prova:** os 73 NPCs, ids, termos, nomes e preferências iguais. Fixture com `dateable` verdadeiro, falso e nulo, e com ilustração informada e ausente, faz ida e volta no loader. Fonte ou caminho inválido é recusado. Nenhuma linha de tradução ou ícone muda.

### 5. Semente ligada ao produto e dados de plantio

**Feature:** lucro mínimo, calendário (semente, custo, loja, rank e bloqueio) e ficha de colheita.

- `PlantingFact` mantém os campos atuais e ganha:
  - `seed: { id, termId, itemId, cost, costStatus, shops, shopsStatus, sourceId } | null`, em que `itemId` é nulo quando a semente não é item publicado, e `shops` é lista de `{ placeTermId, sourceId }`;
  - `harvestYield: number | null` com `harvestYieldStatus`;
  - `productionSeasons`, só se confirmado.
- Loader e `validate-seed` validam status, ids de termo e item, termo de lugar e fonte de cada fato informado.
- O vínculo vem da captura por id. Nada de casar nome no Service ou na UI.
- A ingestão lê crescimento e rebrota capturados, em vez de 10/4 e 28/4 fixos. `townRankRequired` continua; a captura só registra divergência.
- Nomes de semente e loja seguem a regra de termo do jogo: pt-BR só com texto confirmado; senão, inglês com aviso.
- **Risco:** médio-alto, concentrado em dados. A semente pode não ser item, o título pode divergir, a wiki pode não informar rendimento, custo ou loja. Publicar as 89 sementes como itens mudaria Busca, Inventário, contagens, traduções e ícones; P-REF2 foi respondida: não publicar agora. O lucro mínimo é cálculo do Service, na feature; aqui entram só os fatos.
- **Prova:** os 89 fatos mantêm `itemId`, nome, cultura, crescimento, rebrota, estações e rank; golden de `listPlantings` ignorando os campos novos é idêntico. Relatório de vínculo mostra semente por id ou motivo para cada um dos 89. Banana aponta para `Banana seedling`, custo 800, Sam's General Store, rank E e rendimento 2. Campo não informado fica `null` ou `missing` no catálogo, nunca 0 ou 1. O 1 do lucro mínimo, sem rendimento, é regra do Service, com indicação (P-SCR2). O Service não busca semente por nome.

### 6. Receita como forma de obter o item

**Feature:** ficha única do item, já aprovada em [`receitas-e-ficha.md`](../features/receitas-e-ficha.md). Os blocos "Como obter" e "Usos", os textos e a navegação já estão decididos lá e não mudam aqui. Esta proposta só arruma o contrato por trás deles.

**Ideia:** o item é a entidade única. A receita é uma forma de obter o item, não um tipo de item, e deixa de repetir o nome e o ícone do item.

**Por que não um registro único com um campo "tipo":**

- Um item pode ter mais de uma receita. São 17 hoje e 15 sem as receitas da Gosma (seção 7); `resin` tem três.
- "O que é" e "como se obtém" são perguntas diferentes. 24 itens (20 `resource` e 4 `scavengeable`) também aparecem como saída de alguma receita. Um campo só perderia uma das respostas.

**Situação atual** (`mvp-0.8.1`):

- Hoje, as 524 receitas apontam para item existente. 516 (sem as 8 da Gosma) têm termo próprio com o mesmo nome em inglês do item.
- Dessas 516, uma diverge em pt-BR: `recipe-sauteed-chard` é "Acelga Refogada" e o item é "Acelga salteada".
- Em 105 das 516, o ícone da receita é outro arquivo com conteúdo idêntico ao do item. Nas outras, o caminho já é o mesmo ou o ícone falta nos dois.
- 8 receitas da Slime of Replication são genéricas (`any-gem`, `any-fossil`, `any-artifact`, `any-ore`, `any-bar`, `any-monster-essence`, `any-kelp`, `any-kelp-essence`). Cada uma recebe um grupo e aponta para um único item, como `any-gem` para `amber`, embora `outputGroupId` já guarde o grupo. A seção 7 propõe remover essas 8 receitas.
- `artisanUses` tem 845 linhas: 649 repetem uma receita de máquina comum, 195 vêm das 8 genéricas e 1 não tem receita (`lily-flower` para `lily-honey`). `lily` e `lily-flower` são itens separados e parecem o mesmo item cadastrado duas vezes; conferir na wiki antes de remover um deles. Sem as 8 receitas, restam 650 linhas (649 comuns e a de `lily-flower`).

**Contrato:**

- `CatalogRecipe.termId` vira `string | null`. `null` significa que nome e ícone são os do item produzido. Mantém termo próprio só a receita cujo nome difere do item em inglês ou em pt-BR, hoje `recipe-sauteed-chard`. Assim a ficha única continua mostrando o item e o nome da receita (CA-REC.12). Se o texto do jogo mostrar que os dois nomes são o mesmo, o termo da receita sai. O ícone da `recipe-sauteed-chard` também é o do item.
- `CatalogRecipe.outputItemId` continua `string`. Cada receita tem exatamente um item produzido. `outputGroupId` sai do contrato, porque toda receita passa a produzir um item. A Gosma de Replicação não produz receita de grupo: a duplicação é fato de máquina (seção 7).
- `kind`, utensílio, máquina, tempo, desbloqueio, quantidade e ingredientes não mudam.
- **Os ids das 516 receitas que restam não mudam.** A marcação de receita desbloqueada vai gravar esses ids no estado pessoal.
- `artisanUses` sai do catálogo. O Service deriva o uso artesanal das receitas de máquina.
- O tipo do item (`itemTypes`) continua dizendo o que ele é. A forma de obter é derivada no Service a partir de `recipes` e `plantingFacts`, sem campo gravado.

**Limite dos dados:** 500 itens têm receita de produção e 89 têm plantio, sem sobreposição. Os outros 508 não têm forma de obter conhecida no catálogo. Coleta, pesca, criação de animais e compra dependem de `How to obtain`, da captura. Até lá, aparecem como não informado. Esses números não mudam com a remoção das 8 receitas da seção 7, porque elas só davam saída a itens fora dos 500.

**Risco:** médio-alto. Toca ingestão, loader, `get-item`, `get-recipe`, `recipes`, Busca e fichas, e remove termos e ícones que as issues 132 e 135–138 estão alterando. Por isso, só começa depois delas. As 195 linhas das genéricas saem com as receitas (seção 7). O delta é declarado, não é equivalência.

**Prova:** golden de nome e ícone das 516 receitas igual antes e depois, inclusive `recipe-sauteed-chard`. Os 649 usos artesanais comuns, derivados, são iguais aos gravados. Conjunto de ids de receita idêntico ao das 516 que restam (524 menos as 8 da seção 7). Prontidão das 516 receitas igual para os mesmos estados pessoais de teste.

### 7. Grupos "Qualquer…" e receitas da Gosma de Replicação (fix, entrega própria)

**Classificação:** fix. **Estado:** a remoção das 8 receitas foi aprovada pela usuária (T-55, issue 157). O restante desta seção (fato de duplicação, conferência dos membros e script) segue proposta. O conceito de grupo é decidido.

**Situação** (`mvp-0.8.1`, conferido por script em 28/12/2026):

- São 32 grupos. `recipe-sushi` pede o grupo `any-fish` (Qualquer Peixe), com 69 membros, entre eles `cod` (Bacalhau). Por isso a ficha do Bacalhau já mostra o Sushi.
- `any-edible-ingredient` (Qualquer Ingrediente Comestível) tem 0 membros e é usado só por `recipe-stone-soup`. A wiki lista 368 páginas em `Edible ingredients`, e 366 estão no catálogo; a lista é candidata, não membro aprovado.
- 13 grupos não têm ícone: `any-sea-scavengeable`, `any-tree-seed`, `any-flower`, `any-dried-scavengeable`, `any-ore`, `any-gem`, `any-fossil`, `any-artifact`, `any-bar`, `any-kelp`, `any-kelp-essence`, `any-monster-essence` e `any-organic`. Os ícones seguem com as issues 135–138.
- Oito receitas `recipe-any-*-slime-of-replication` foram criadas por `scripts/ingest-processamento.mjs` (lista `replicationGroups`). Cada uma tem o nome do grupo como nome da receita, um item fixo como resultado (o primeiro membro), quantidade 2 e tempo ausente. Os grupos e os itens fixos são: `any-gem` (Âmbar), `any-fossil` (Quadril de brontossauro), `any-artifact` (Bateria antiga), `any-ore` (Minério de bronze), `any-bar` (Barra de bronze), `any-monster-essence` (Essência de monstro), `any-kelp` (Alga de bronze) e `any-kelp-essence` (Essência de alga de bronze).
- O texto do jogo, na descrição do item, diz: "Esta Gosma de Replicação pode duplicar itens. É só esperar uns três dias." Logo, o resultado é o mesmo item, duplicado. Isso não é receita.
- A Gosma de Replicação tem receita própria de Criação (`recipe-slime-of-replication`), que fica.
- Sete dos oito grupos perdem o uso em receita com a remoção: `any-gem`, `any-fossil`, `any-artifact`, `any-bar`, `any-monster-essence`, `any-kelp` e `any-kelp-essence`. `any-ore` segue usado por outra receita. Os grupos continuam existindo.

**Decidido:**

- Grupo "Qualquer…" é grupo de itens que pode ser usado em uma receita. Nunca é receita. O item cadastrado no grupo aparece nas receitas que pedem o grupo.
- Membros de grupo: a captura prévia confere a lista de cada grupo na wiki, com prioridade para `any-edible-ingredient`. Membro sem fonte não é inventado.
- A lista de grupos aceitos pela Gosma foi conferida na wiki em 28/12/2026 (6 de 8 pelo nome; `any-bar` por inferência, a confirmar); o tempo não tem fonte numérica.

**Proposta:**

1. Remover as 8 receitas `recipe-any-*-slime-of-replication` (aprovado pela usuária, T-55, issue 157), seus termos de receita, seus ícones de receita e os 195 usos artesanais derivados delas. Resultado: 524 para 516 receitas, e 310 para 302 de processamento. Cozinha (106) e Criação (108) não mudam.
2. Duplicação como fato de máquina: a Gosma de Replicação tem a lista de grupos aceitos (a wiki confirma 6 dos 8 candidatos pelo nome; `any-bar` é inferido de "metais" e precisa ser confirmado; `any-monster-essence` não aparece na página), quantidade 2 e tempo conforme a fonte (a wiki não dá tabela de tempo, só diz que depende do preço). O Service resolve o fato: na ficha de cada item membro desses grupos, a linha "Pode ser duplicado na Gosma de Replicação"; na ficha da Gosma, a lista de grupos aceitos. O fato não cria receita e não entra em "Como obter" nem em "Usos". A quantidade 2 hoje é premissa do script; ela precisa vir da fonte.
3. Membros: conferir cada grupo na wiki (RF-REF.26 e RF-SCR.18), com prioridade para `any-edible-ingredient`. Membro sem fonte não entra.
4. Script: `scripts/ingest-processamento.mjs` cria as 8 receitas e grava `CATALOG_VERSION = 'mvp-0.6.0'`. Rodá-lo sem ajuste recria as receitas e regride a versão do manifesto. A entrega ajusta o script ou não o roda. A versão sobe no mesmo PR, como nas demais mudanças de catálogo.
5. Os números que mudam em `features/receitas-e-ficha.md` valem depois desta entrega, e estão indicados lá.
6. Os ícones dos 13 grupos e dos grupos da Gosma seguem com as issues 135–138. Esta seção não toca em ícone.

**Requisitos (proposta):**

- RF-REF.23: os 8 ids `recipe-any-*-slime-of-replication` saem de `recipes`, junto com seus termos, ícones e usos artesanais derivados. A leitura de marcas de receita desbloqueada ignora esses ids, se já existirem no estado pessoal. A correção vem antes de Receitas desbloqueadas; se não vier, a leitura ignora esses ids.
- RF-REF.24: grupo "Qualquer…" é grupo de ingrediente. O catálogo não grava receita com nome de grupo como resultado.
- RF-REF.25: a duplicação da Gosma é fato de máquina, com a lista de grupos aceitos, a quantidade e o tempo da fonte. O Service resolve; a UI só mostra.
- RF-REF.26: a lista de membros de cada grupo vem da conferência com a wiki, com prioridade para `any-edible-ingredient`. Membro sem fonte não entra. Grupo sem membro aparece como grupo sem membro cadastrado.
- RF-REF.27: o script de processamento não recria as 8 receitas e não grava versão antiga.

**Critérios de aceite (proposta):**

- CA-REF.20: o catálogo da entrega tem 516 receitas, 302 de processamento, nenhum id `recipe-any-*-slime-of-replication`, e a versão nova no manifesto e no JSON. `validate-seed` passa.
- CA-REF.21: a ficha de cada item membro de um grupo que a fonte confirma como aceito (por exemplo, Âmbar, se `any-gem` for confirmado) mostra "Pode ser duplicado na Gosma de Replicação" e nenhuma receita da Gosma.
- CA-REF.22: a ficha da Gosma de Replicação mostra os grupos aceitos que a fonte confirma e continua com a receita de Criação própria.
- CA-REF.23: as contagens de `features/receitas-e-ficha.md` batem depois da entrega: 516 receitas, 302 de processamento, 15 itens com mais de uma receita de produção, 1 receita com nome diferente e as categorias de uso indicadas lá.
- CA-REF.24: `any-edible-ingredient` segue sem membro enquanto a wiki não confirmar. Nenhum membro entra sem fonte, e a tela mostra o grupo como sem membro cadastrado.

**Dados necessários:**

- Lista de grupos aceitos pela Gosma: conferida na wiki em 28/12/2026 (6 dos 8 candidatos pelo nome; `any-bar` por inferência, a confirmar). Tempo: a wiki não dá tabela, só diz que depende do preço. Sem fonte numérica, o fato não aparece.
- Quantidade 2: fonte. Até conferir, é premissa do script e não aparece como fato.

**Dependências:**

- Vem antes de Receitas desbloqueadas, ou a leitura ignora os ids removidos (RF-REF.23).
- Coordena com as issues 136, 137, 138 e 144. Vem antes da proposta 6.
- Os membros e os grupos aceitos pela Gosma já estão na captura de 28/12/2026 e dependem da ingestão. O tempo não tem fonte numérica na wiki (RF-SCR.18). A remoção das 8 receitas não depende disso.

**Risco:** médio-baixo. Remove dados publicados que nenhuma receita de cozinha usa. Toca a aba Receitas (8 linhas somem) e a ficha dos 195 itens, que perdem o uso fixo. O fato de duplicação só aparece nos itens de grupo aceito confirmado pela fonte.

**Prova:** golden dos 516 ids restantes e dos nomes e ícones deles, iguais antes e depois. Ficha dos 195 itens sem receita da Gosma. `validate-seed` e os testes de contagem passam. Contagens de `features/receitas-e-ficha.md` conferidas por script.

### knownGiftFacts

- A chave continua `npcId:itemId:grade` (`giftFactKey`) e vale para o **par resolvido**. Para universal, cada NPC resolvido gera a sua chave (ex.: `ben:almond-flour:like`). Não há chave curinga por item. Schema e `schemaVersion` 2 não mudam.
- Se uma exceção muda o par, a chave antiga do universal deixa de bater, o que é o comportamento correto. Ela pode sobrar na exportação, sem efeito visível.
- Efeito hoje: nenhum. Com a flag falsa, `preferenceVisible` já devolve falso no escopo `save-known`. `ben:banana:love` aparece só em testes. Não há migração.
- Condição para a frente de save: se a leitura trouxer conhecimento por item universal, o Service expande em chaves por NPC antes de gravar.

### O que NÃO refatorar

- **Loader manual e validadores:** não trocar por Zod, JSON Schema ou framework. Só acrescentar campos e validações.
- **Versão exata:** manter constante, `?v=`, `no-cache` e recusa de manifesto divergente. Sem migração de esquema em tempo de execução.
- **Unicidade explícita por par:** não criar segundo grau para o mesmo par. A exceção neutra só suprime o universal.
- **Preços:** `itemPrices` com fato informado ou ausente; cálculo no Service; sem preço calculado no JSON; RF-02 e Crop Price intactos.
- **Estado pessoal e save:** `schemaVersion`, exportação, armazenamento, `knownGiftFacts`, escopo, PM-05, PM-07 e PM-14 não mudam.
- **Traduções e ícones:** sem tocar nas issues 132 e 135–138, no mapa pt-BR, em `Game.locres`, em `catalog/icons/`, no array `icons` ou na auditoria. A seção 7 remove os termos das 8 receitas, coordenada com essas issues. A proposta 6 remove termos e ícones duplicados de receita, só depois delas.
- **Receitas:** só a proposta 6 e a seção 7. Não fundir item e receita em um registro, não criar campo único de tipo e não trocar os ids das receitas que restam.
- **Grupos, máquinas, Domínios, ofertas e templo:** sem mudança de contrato. A seção 7 corrige só os membros e tira as 8 receitas; o grupo continua grupo.
- **UI e framework:** sem Tailwind, shadcn/ui, banner ou telas novas.
- **Calendário:** não reescrever `evaluatePlanting`, `cropKind`, estufa, oceano ou a regra do dia de colheita.
- **Ingestão:** não unificar scripts nem regerar o catálogo inteiro. Tocar só no ponto de plantio, nos campos novos e, na proposta 6 e na seção 7, nos deltas de receita, `artisanUses` e no script de processamento, com a versão no mesmo conjunto.

### Ordem

0. **Presentes universais e exceções (proposta 3).** Não depende da captura nova nem de P-SCR1 ou P-SCR2. Depende só da precedência, já conferida em `Module:Gifted item` (28/12/2026); a lista de personagens do universal já tem a decisão sobre o Gort (ver `scrape-previo.md`, Desvios), e o escopo é de 71 personagens. Pode ser o primeiro PR de catálogo, com versão própria, coordenado com as issues 132 e 135–138.
1. Ingestão da captura prévia de 28/12/2026 em [`scrape-previo.md`](./scrape-previo.md) e aprovação do relatório. Sem ela, NPC, semente, loja e rendimento não têm dado.
2. `seasons` e resolvedor de preço, juntos ou separados, cada um com migração e versão.
3. Campos de NPC e de plantio, cada um com migração e versão.
4. Correção dos grupos "Qualquer…" e das receitas da Gosma (seção 7), em pull request `fix` próprio. Pode vir antes da proposta 6 e antes de Receitas desbloqueadas.
5. Receita como forma de obter (proposta 6), em pull request próprio, depois da seção 7 e das issues 132 e 135–138. Não depende da captura nem dos passos 1 a 3. É melhor que venha antes da ficha única, para não refazer a ficha, mas não a bloqueia.
6. Telas, em issues próprias, consumindo contratos já provados.

Cada mudança de catálogo sobe a versão em `src/config/app.ts`, no manifesto e no JSON publicado, no mesmo PR, com testes e `validate-seed` passando.

## Requisitos

Proposta RF-REF.1 a RF-REF.22:

- RF-REF.1: refatoração restrita ao que as features exigem; toda mudança de comportamento declarada e provada.
- RF-REF.2: `seasons` é lista de estações validadas, sem duplicata, em ordem canônica; `null` preserva a ausência; migração dos 89 fatos.
- RF-REF.3: `productionSeasons` só se a captura confirmar estação distinta.
- RF-REF.4: um resolvedor puro de preço no Service, usado pela ficha e pelo calendário, com a RF-02; o catálogo não grava preço calculado.
- RF-REF.5: a diferença nos 68 fatos é declarada e aceita conforme P-REF1; os 21 completos não mudam.
- RF-REF.6: versão exata e `?v=` mantidos; toda publicação atualiza código, constante, manifesto e JSON juntos; manifesto divergente não carrega.
- RF-REF.7: unicidade explícita por par e quatro graus nomeados mantidos em ingestão, `validate-seed` e loader; neutro oculto; par repetido ou conflito falha com registro.
- RF-REF.8: `CatalogNpc` ganha `dateable` (`boolean | null`), ilustração resolvida e `birthday` (estação e dia, ou ausente); `null` e ausente são desconhecidos; ilustração ausente não vira caminho quebrado.
- RF-REF.9: o Service entrega namorável, ilustração e aniversário para lista, ficha do NPC e ficha do item, e o aniversário para a seção "Aniversários do dia"; a UI não escolhe ilustração pelo id nem decide namorável; o asset tem caminho próprio e fonte.
- RF-REF.10: `PlantingFact` ganha vínculo explícito com semente, custo, lojas, rendimento e status, por id vindo da captura.
- RF-REF.11: nomes de semente e loja seguem a regra de termo do jogo; loja usa termo de lugar.
- RF-REF.12: a ingestão lê crescimento e rebrota capturados; `missing` quando faltar.
- RF-REF.13: ids e fatos existentes (1.097 itens, 73 NPCs, 1.645 preferências, 89 fatos, receitas, grupos, ofertas e ícones) permanecem iguais, salvo deltas declarados.
- RF-REF.14: estado pessoal, exportação, armazenamento e leitura de save não mudam; `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` segue falso.
- RF-REF.15: camadas mantidas (Types, Config, Repository, Service, Runtime, UI); traduções e ícones das issues 132 e 135–138 não são duplicados.
- RF-REF.16: fato universal por item e grau, expandido pelo Service para todos os NPCs publicados, com precedência explícito > neutro > universal; neutro nunca é exibido; o catálogo não grava um par por NPC; na ficha do item o universal é resumo; na ficha do NPC, é recolhido.
- RF-REF.17: `knownGiftFacts` continua com chave `npcId:itemId:grade` do par resolvido, sem curinga e sem mudança de schema.
- RF-REF.18: a receita sem nome próprio usa nome e ícone do item produzido; mantém termo próprio só a que tem nome diferente do item (hoje `recipe-sauteed-chard`).
- RF-REF.19: cada receita tem exatamente um item produzido (`outputItemId`, string). `outputGroupId` sai do contrato; nenhuma receita produz grupo.
- RF-REF.20: os ids das receitas que restam são preservados; os 8 ids da Gosma saem pela RF-REF.23.
- RF-REF.21: `artisanUses` sai do catálogo e o Service deriva o uso artesanal das receitas de máquina; `lily-flower` é conferido antes.
- RF-REF.22: a forma de obter é derivada no Service e separada do tipo do item; sem dado, aparece como não informado.

RF-REF.23 a RF-REF.27, da correção dos grupos e das receitas da Gosma, estão na seção 7.

## Critérios de aceite

Proposta CA-REF.1 a CA-REF.19 (CA-REF.20 a CA-REF.24 estão na seção 7):

- CA-REF.1: migração dos 89 fatos igual ao `parseSeasons` atual; loader recusa estação inválida; golden de `listPlantings` igual.
- CA-REF.2: o resolvedor reproduz `getItem` nos 1.097 itens; `Basic 50` vira 58, 65, 75 e 100; nenhum Crop Price.
- CA-REF.3: nos 89 fatos, os 21 completos ficam idênticos; os 68 mudam só nas superiores, com `basic` intacto; uma única implementação do cálculo.
- CA-REF.4: loader recusa manifesto com versão diferente; repositório busca `?v=` com `no-cache`; o catálogo do mesmo PR tem a versão esperada.
- CA-REF.5: par repetido, com graus diferentes ou com neutro e grau nomeado, é recusado na ingestão, em `validate-seed` e no loader; 73 NPCs e 1.645 pares iguais.
- CA-REF.6: fixture com `dateable` verdadeiro, falso e nulo, ilustração informada e ausente, e aniversário informado e ausente, faz ida e volta; fonte ou caminho inválido é recusado; `missing` não gera caminho quebrado.
- CA-REF.7: para os 89 produtos, o relatório mostra a semente por id ou motivo. Banana resolve `Banana seedling`, 800, Sam's General Store, rank E e rendimento 2. No catálogo, não informado fica `null` ou `missing`, nunca 1 ou 0; o 1 do lucro mínimo é do Service e sai com indicação (P-SCR2).
- CA-REF.8: campos antigos dos 89 fatos iguais; golden de `listPlantings` ignorando campos novos é idêntico; a ingestão não usa 10/4 nem 28/4 quando há dado capturado.
- CA-REF.9: 1.097 itens, 73 NPCs, 1.645 preferências, 89 fatos, receitas, grupos e ofertas mantêm ids e nomes; diffs se limitam aos deltas declarados.
- CA-REF.10: `schemaVersion` 2, exportação e armazenamento passam sem mudança; `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` segue falso; nenhum módulo lê save.
- CA-REF.11: o diff não altera arquivos das issues 132 e 135–138, exceto na seção 7, coordenada com elas, e na proposta 6, feita depois delas; o PR registra a coordenação de versão e assets com a outra frente.
- CA-REF.12: a UI não tem cálculo de preço, classificação de namorável, tradução, escolha de ilustração por id nem semente por nome.
- CA-REF.13: cada mudança de contrato tem prova no PR: relatório de migração com contagens, golden antes e depois, deltas e `validate-seed` passando. Campo inválido falha com a mensagem de catálogo inválido e não inventa item.
- CA-REF.14: os 443 itens universais (381 gosta, 58 não gosta, 4 odeia) são publicados; os 139 sem preferência passam a aparecer; o universal segue a regra por par de `npc-e-presentes.md` (Decidido), com os exemplos de Artichoke (Jack ama, Leah, Raj e Scott não gostam, Macy e Pablo ocultos) e de Almond flour; o universal neutro não aparece. A contagem usa o escopo de 71 personagens, não 73 fixo.
- CA-REF.15: `knownGiftFacts` com `ben:almond-flour:like` resolve o par; chave de neutro do mesmo item não aparece; nenhuma chave curinga é aceita.
- CA-REF.16: as 516 receitas que restam não têm grupo como resultado. 515 têm `termId` nulo e mostram nome e ícone do item produzido; `recipe-sauteed-chard` mantém o seu nome, e a ficha mostra o item e a receita. O golden de nome e ícone não muda para essas 516.
- CA-REF.17: loader e `validate-seed` recusam receita sem item produzido. Não existe campo de grupo como resultado, e a ficha de Âmbar não mostra nenhuma receita da Gosma.
- CA-REF.18: os 649 usos artesanais comuns derivados são iguais aos gravados hoje. Os 195 usos das 8 receitas da Gosma saem do catálogo. O fato de duplicação (seção 7) aparece só para grupo e membro confirmados pela fonte. O caso `lily-flower` tem decisão registrada.
- CA-REF.19: `resin` mostra as três receitas; o conjunto de ids de receita é o das 516 que restam; item sem receita nem plantio mostra a forma de obter como não informada.

## Dados necessários

Sem captura nova. A parte universal vem da captura local existente; o resto, da captura de 28/12/2026 ([`scrape-previo.md`](./scrape-previo.md)).

| Mudança | Dado | Origem | Se faltar |
|---|---|---|---|
| `seasons` em lista | Estações dos 89 fatos e, se houver, de produção | Ficha, tabelas, catálogo | `null`; não inventar |
| Preço compartilhado | `itemPrices` (1.529 linhas; 272 ausentes) | Catálogo e ficha | `missing`; cálculo só com `basic` |
| Versão exata | `manifest.catalogVersion` e versão do build | Catálogo e `app.ts` | Catálogo inválido; sem fallback |
| Presentes nominais | 1.645 pares e pares novos | `Gifting`, NPCs, catálogo | Conflito vai ao relatório; não sobrescrever |
| Universal por item | 443 itens (381, 58, 4); 139 sem preferência | Captura de 28/12/2026; precedência em `Module:Gifted item` | Sem universal, nada muda no item |
| Exceções neutras | 333 em itens com universal (origem: captura de 28/12/2026) | Captura local | Sem exceção, o NPC neutro veria o universal (erro) |
| NPC: namorável, ilustração e aniversário | Fato com fonte; asset com URL, fonte e tipo; aniversário com estação e dia | Página do NPC (bloqueada na VM) | `dateable: null`; `missing`, sem caminho; aniversário `missing`, mostrado como "não informado" |
| NPC: nome pt-BR | Texto do jogo | `Game.locres` | Inglês com aviso |
| Semente, custo, loja, rendimento | Vínculo por id, `seed_price`, `Shop availability`, rendimento | Ficha (`seed`), página da semente e do item | `null`/`missing` no catálogo; sem vínculo, motivo; sem rendimento, o lucro usa 1 com indicação (P-SCR2) |
| Receita como forma de obter | 516 receitas depois da seção 7 (524 hoje), 89 plantios; `How to obtain` para coleta, pesca e compra | Catálogo; captura para o resto | Forma de obter não informada |
| Grupos "Qualquer…": membros e grupos aceitos pela Gosma | 32 grupos; `any-edible-ingredient` com 0 membros; tempo da Gosma | Wiki, com prioridade para `any-edible-ingredient` (RF-SCR.18) | Membro sem fonte não entra; fato da Gosma só com fonte |

A captura não lê save nem exportação pessoal.

## Camadas e estado pessoal

Types define os contratos (campos de `PlantingFact` e `CatalogNpc`, fatos universais, exceções, retornos resolvidos). Config guarda a versão exata e a flag de save. Repository busca o JSON com `?v=` e `no-cache`, sem regra. Service valida e resolve (`catalog-load`, `item-prices`, `plantings`, `gift-consult`, `validate-seed`). Runtime repassa o resolvido. UI só exibe e coleta dados.

Estado pessoal (inventário, preferências, museu, ofertas, escopo e `knownGiftFacts`) continua no navegador e na exportação local. Nenhum campo novo.

## Dependências

- Depende da captura prévia para NPC, semente, loja, rendimento e estações. O fato universal não depende dela.
- Issues 132 e 135–138, em outra frente de trabalho: conflito provável em `catalog/catalog.json`, termos, versão, `catalog/icons/` e mapa de localização. A seção 7 coordena também com as issues 136, 137, 138 e 144.
- Correção do dia de colheita em `plantings.ts`: coordenar com `seasons` e o resolvedor. PM-05, PM-14 e o acordo da PM-07 ficam com a outra frente.
- Código e catálogo são publicados juntos, conforme `.catalog/cicd.md`. Implementação só após o ok da usuária.

## Decisões de 28/12/2026

- **P-REF2 (sementes):** as 89 sementes não viram itens agora. A recomendação de manter o vínculo, o custo, a loja e o rank no fato de plantio, com termo de semente e termo de lugar, fica como proposta.
- **P-REF4 (Gosma de Replicação):** respondida pelo texto do jogo, não pela usuária: a Gosma duplica o item. A lista de grupos aceitos foi conferida na wiki (7 de 8); quantidade e tempo exato seguem a conferir na fonte.
- **P-REF5 (receita genérica na aba Receitas):** grupo não é receita, então a pergunta deixa de existir quando a seção 7 for entregue. CA-REC.13 vale sem exceção.

## Perguntas abertas

**P-REF1.** Depois de unificar o cálculo, o calendário deve mostrar as qualidades calculadas a partir de `basic` nos 68 fatos que só têm preço básico, igual à ficha, ou manter "não informado" nas superiores?

Recomendação: mostrar o calculado, com o mesmo arredondamento e sem Crop Price. Duas respostas para o mesmo item confundem a leitura. Se a usuária preferir só valores informados, o resolvedor continua valendo, mas é preciso um modo explícito que oculte o cálculo, e o critério CA-REF.3 muda.

**P-REF3.** A Busca deve ganhar um filtro por forma de obter (plantio, cozinha, Criação, máquina)?

Recomendação: não agora. 508 dos 1.097 itens ficariam como não informado. Reavaliar quando a captura trouxer coleta, pesca, criação de animais e compra.
