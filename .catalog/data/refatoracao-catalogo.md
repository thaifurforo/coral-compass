# Refatoração do domínio e do catálogo

**Classificação:** chore
**Estado:** proposta (avaliação contra o código e o catálogo de 28/12/2026; nenhuma alteração de código)
**IDs:** RF-REF.1 a RF-REF.22, CA-REF.1 a CA-REF.19, P-REF1 a P-REF5. Cita P-SCR2 de [`scrape-previo.md`](./scrape-previo.md). Preserva os IDs PM, RF e CA existentes.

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
  - universal: gosta 381, não gosta 57, odeia 3, ama 0, neutro 71 (oculto);
  - 441 itens nos graus visíveis, todos em `catalog.items`; nenhum com universal visível em mais de um grau;
  - 137 desses 441 não têm nenhuma preferência no catálogo;
  - 261 dos 381 universais de gosta citam algum NPC em outro grau ou como neutro (44 dos 57 de não gosta);
  - 329 exceções neutras em itens com universal visível, hoje descartadas;
  - 1.155 pares nominais já publicados pertencem a esses 441 itens; nenhum repete o grau do universal;
  - os 73 nomes do `Gifting` existem como termos de NPC.
- `.catalog/domain.md` declara chave `(npc_id, item_id, grade)`; a aplicação exige `(npc_id, item_id)`. A aplicação é a regra que protege a tela; a divergência é de documentação.

### 5. Campos de NPC

- `CatalogNpc` é `{ id, termId }`. Não há namorável nem ilustração. `readNpcs` ignora campos extras e `gift-consult.ts` entrega só id e nome.
- Os 73 NPCs têm nome em pt-BR não confirmado. Não há captura de páginas de NPC: na VM, em 28/12/2026, `coralisland.wiki/wiki/Villagers` deu HTTP 403 do Cloudflare e a Fandom deu 404. Não há lista de namoráveis afirmada.

### 6. Semente ligada ao produto

- `PlantingFact` é indexado pelo produto (`itemId`). Não tem semente, custo, loja nem rendimento.
- Os 89 fatos são de produtos com qualidade. Só 9 itens têm `seed` no id, e nenhum é semente dos 89. `Banana seedling` não é item do catálogo.
- A captura local já tem `seed` e `seed_price` nas 89 fichas (Banana: `Banana seedling`, 800). Rendimento e loja aparecem só na prosa e no HTML.
- `ingest-mvp-catalog.mjs` fixa 10 dias e rebrota 4 para planta frutífera, e 28 dias e rebrota 4 para árvore frutífera. 15 fatos não têm `townRankRequired`.
- Casar nome de semente com produto erra em `Lily seeds` e `Lily_(flower)`. O vínculo tem de ser por id explícito.

## Decidido

Decisões da usuária em 28/12/2026 que afetam este módulo:

- Captura prévia antes; refatoração só no recorte que a captura justificar.
- Presentes: todos os itens dos quatro graus aparecem, com validação, carga do que falta e explicação das ausências. O grau neutro continua oculto.
- Calendário e colheita: lucro mínimo = base × rendimento, com rebrota, menos custo da semente; árvore frutífera em 1 ano. A PM-04 foi incorporada a esta melhoria e substitui a CA-74. A ficha de colheita mostra estações de plantio e produção, tempo até as colheitas e tipo. Isso exige semente, rendimento e estações tipados.
- Estado pessoal e save: PM-14 depende da PM-05 e fica para depois da leitura de save, que é de outra frente de trabalho. `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` segue falso.
- Item e receita: a usuária aceitou incluir a proposta 6 neste módulo. Os requisitos dela ainda aguardam ok.
- Traduções e ícones são de outra frente de trabalho. Nome em pt-BR só com texto do jogo confirmado. O catálogo não consulta a wiki em tempo de uso.

## Proposta

### Veredito

Faz sentido refatorar, em recorte pequeno de contrato e de dados. Não faz sentido reescrever o catálogo, trocar o validador manual por biblioteca, remover a checagem exata de versão, criar segundo grau para o mesmo par, mexer nas pipelines de tradução e ícones, alterar o estado pessoal ou unificar os scripts de ingestão.

Seis mudanças de contrato:

1. `seasons` vira lista validada.
2. Resolvedor único de preço no Service.
3. Presentes ganham fato universal por item e grau, com exceções explícitas. **Não depende da captura nova e pode vir antes dela.**
4. `CatalogNpc` carrega namorável e ilustração resolvidas.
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

**Precedência (proposta, a conferir na página `Gifting` do scrape)**, para um NPC e um item:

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

**Números com o catálogo atual:** 441 itens × 73 NPCs = 32.193 pares possíveis, menos 1.155 nominais e menos 329 neutros = **30.709 pares resolvidos pelo universal**, sem gravação. Artichoke: Jack ama; Leah, Raj e Scott não gostam; Macy e Pablo ocultos; os outros 67 gostam. Almond flour: gosta para os 73.

**Risco:**

- "Todos os NPCs publicados" pode incluir NPC que a wiki não lista como presenteável. Conferir em `Gifting` no scrape.
- A ingestão depende de `.ingest/`, fora do Git. O JSON versionado é a fonte.
- Conflito com `catalog/catalog.json` e a versão nas issues 132 e 135–138.
- A ficha do NPC recebe 381 universais em gosta; por isso o bloco é recolhido.

**Prova:** `giftPreferences` com as 1.645 linhas de antes, 73 NPCs e 0 duplicatas. Com arrays universais vazios, `getNpcGifts` e `giftPreferencesForItem` dão o resultado de hoje para os 73 NPCs e 1.097 itens. Com dados, a contagem resolvida pelo universal bate em 30.709; a precedência passa em Artichoke e Almond flour; neutro nunca aparece na saída.

### 4. NPC: namorável e ilustração

**Feature:** lista de Presentes no padrão da Busca, filtro namorável, ficha do NPC e ilustração.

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
- **Risco:** médio-alto, concentrado em dados. A semente pode não ser item, o título pode divergir, a wiki pode não informar rendimento, custo ou loja. Publicar as 89 sementes como itens mudaria Busca, Inventário, contagens, traduções e ícones; P-REF2 recomenda não fazer isso agora. O lucro mínimo é cálculo do Service, na feature; aqui entram só os fatos.
- **Prova:** os 89 fatos mantêm `itemId`, nome, cultura, crescimento, rebrota, estações e rank; golden de `listPlantings` ignorando os campos novos é idêntico. Relatório de vínculo mostra semente por id ou motivo para cada um dos 89. Banana aponta para `Banana seedling`, custo 800, Sam's General Store, rank E e rendimento 2. Campo não informado fica `null` ou `missing`, nunca 0 ou 1. O Service não busca semente por nome.

### 6. Receita como forma de obter o item

**Feature:** ficha única do item, já aprovada em [`receitas-e-ficha.md`](../features/receitas-e-ficha.md). Os blocos "Como obter" e "Usos", os textos e a navegação já estão decididos lá e não mudam aqui. Esta proposta só arruma o contrato por trás deles.

**Ideia:** o item é a entidade única. A receita é uma forma de obter o item, não um tipo de item, e deixa de repetir o nome e o ícone do item.

**Por que não um registro único com um campo "tipo":**

- Um item pode ter mais de uma receita. São 15 itens sem contar as receitas genéricas; `resin` tem três.
- "O que é" e "como se obtém" são perguntas diferentes. 24 itens (20 `resource` e 4 `scavengeable`) também saem de receita não genérica, de máquina ou de Criação. Um campo só perderia uma das respostas.

**Situação atual** (`mvp-0.8.0`):

- As 524 receitas apontam para item existente. 516 têm termo próprio com o mesmo nome em inglês do item.
- Dessas 516, uma diverge em pt-BR: `recipe-sauteed-chard` é "Acelga Refogada" e o item é "Acelga salteada".
- Em 105 das 516, o ícone da receita é outro arquivo com conteúdo idêntico ao do item. Nas outras, o caminho já é o mesmo ou o ícone falta nos dois.
- 8 receitas da Slime of Replication são genéricas (`any-gem`, `any-fossil`, `any-artifact`, `any-ore`, `any-bar`, `any-monster-essence`, `any-kelp`, `any-kelp-essence`). Cada uma recebe um grupo e aponta para um único item, como `any-gem` para `amber`, embora `outputGroupId` já guarde o grupo.
- `artisanUses` tem 845 linhas: 649 repetem uma receita de máquina comum, 195 vêm das 8 genéricas e 1 não tem receita (`lily-flower` para `lily-honey`). `lily` e `lily-flower` são itens separados e parecem o mesmo item cadastrado duas vezes; conferir na wiki antes de remover um deles.

**Contrato:**

- `CatalogRecipe.termId` vira `string | null`. `null` significa que nome e ícone são os do item produzido. Mantêm termo próprio as 8 genéricas e a receita cujo nome difere do item em inglês ou em pt-BR, hoje só `recipe-sauteed-chard`. Assim a ficha única continua mostrando o item e o nome da receita (CA-REC.12). Se o texto do jogo mostrar que os dois nomes são o mesmo, o termo da receita sai. O ícone da `recipe-sauteed-chard` também é o do item.
- `CatalogRecipe.outputItemId` vira `string | null`. Cada receita tem exatamente um resultado: item ou grupo. As genéricas ficam só com `outputGroupId`, depois de respondidas P-REF4 e P-REF5; até lá, mantêm o item fixo de hoje só como destino da navegação, sem o apresentar como o resultado da receita.
- `kind`, utensílio, máquina, tempo, desbloqueio, quantidade e ingredientes não mudam.
- **Os ids das 524 receitas não mudam.** A marcação de receita desbloqueada vai gravar esses ids no estado pessoal.
- `artisanUses` sai do catálogo. O Service deriva o uso artesanal das receitas de máquina.
- O tipo do item (`itemTypes`) continua dizendo o que ele é. A forma de obter é derivada no Service a partir de `recipes` e `plantingFacts`, sem campo gravado.

**Limite dos dados:** 500 itens têm receita não genérica e 89 têm plantio, sem sobreposição. Os outros 508 não têm forma de obter conhecida no catálogo. Coleta, pesca, criação de animais e compra dependem de `How to obtain`, da captura. Até lá, aparecem como não informado.

**Risco:** médio-alto. Toca ingestão, loader, `get-item`, `get-recipe`, `recipes`, Busca e fichas, e remove termos e ícones que as issues 132 e 135–138 estão alterando. Por isso, só começa depois delas. As 195 linhas das genéricas mudam de resultado: de um item fixo para o grupo. É delta declarado, não equivalência.

**Prova:** golden de nome e ícone das 516 receitas igual antes e depois, inclusive `recipe-sauteed-chard`. Os 649 usos artesanais comuns, derivados, são iguais aos gravados. Conjunto de ids de receita idêntico. Prontidão das 516 receitas igual para os mesmos estados pessoais de teste.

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
- **Traduções e ícones:** sem tocar nas issues 132 e 135–138, no mapa pt-BR, em `Game.locres`, em `catalog/icons/`, no array `icons` ou na auditoria. A proposta 6 remove termos e ícones duplicados de receita, só depois dessas issues.
- **Receitas:** só a proposta 6. Não fundir item e receita em um registro, não criar campo único de tipo e não trocar ids.
- **Grupos, máquinas, Domínios, ofertas e templo:** sem mudança.
- **UI e framework:** sem Tailwind, shadcn/ui, banner ou telas novas.
- **Calendário:** não reescrever `evaluatePlanting`, `cropKind`, estufa, oceano ou a regra do dia de colheita.
- **Ingestão:** não unificar scripts nem regerar o catálogo inteiro. Tocar só no ponto de plantio, nos campos novos e, na proposta 6, nos deltas de receita e `artisanUses` listados nela, com a versão no mesmo conjunto.

### Ordem

0. **Presentes universais e exceções (proposta 3).** Não depende da captura nova nem de P-SCR1 ou P-SCR2. Depende só da precedência, conferida depois em `Gifting`; se ela divergir, muda o dado e o resolvedor, não o contrato. Pode ser o primeiro PR de catálogo, com versão própria, coordenado com as issues 132 e 135–138.
1. Captura prévia em [`scrape-previo.md`](./scrape-previo.md) e aprovação do relatório. Sem ela, NPC, semente, loja e rendimento não têm dado.
2. `seasons` e resolvedor de preço, juntos ou separados, cada um com migração e versão.
3. Campos de NPC e de plantio, cada um com migração e versão.
4. Receita como forma de obter (proposta 6), em pull request próprio, depois das issues 132 e 135–138. Não depende da captura nem dos passos 1 a 3. É melhor que venha antes da ficha única, para não refazer a ficha, mas não a bloqueia.
5. Telas, em issues próprias, consumindo contratos já provados.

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
- RF-REF.8: `CatalogNpc` ganha `dateable` (`boolean | null`) e ilustração resolvida; `null` é desconhecido; ilustração ausente não vira caminho quebrado.
- RF-REF.9: o Service entrega namorável e ilustração para lista, ficha do NPC e ficha do item; a UI não escolhe ilustração pelo id nem decide namorável; o asset tem caminho próprio e fonte.
- RF-REF.10: `PlantingFact` ganha vínculo explícito com semente, custo, lojas, rendimento e status, por id vindo da captura.
- RF-REF.11: nomes de semente e loja seguem a regra de termo do jogo; loja usa termo de lugar.
- RF-REF.12: a ingestão lê crescimento e rebrota capturados; `missing` quando faltar.
- RF-REF.13: ids e fatos existentes (1.097 itens, 73 NPCs, 1.645 preferências, 89 fatos, receitas, grupos, ofertas e ícones) permanecem iguais, salvo deltas declarados.
- RF-REF.14: estado pessoal, exportação, armazenamento e leitura de save não mudam; `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` segue falso.
- RF-REF.15: camadas mantidas (Types, Config, Repository, Service, Runtime, UI); traduções e ícones das issues 132 e 135–138 não são duplicados.
- RF-REF.16: fato universal por item e grau, expandido pelo Service para todos os NPCs publicados, com precedência explícito > neutro > universal; neutro nunca é exibido; o catálogo não grava um par por NPC; na ficha do item o universal é resumo; na ficha do NPC, é recolhido.
- RF-REF.17: `knownGiftFacts` continua com chave `npcId:itemId:grade` do par resolvido, sem curinga e sem mudança de schema.
- RF-REF.18: a receita usa nome e ícone do item produzido; têm termo próprio só as genéricas e as que têm nome diferente do item.
- RF-REF.19: cada receita tem exatamente um resultado, item ou grupo; receita genérica não aponta para item fixo.
- RF-REF.20: os ids das 524 receitas são preservados.
- RF-REF.21: `artisanUses` sai do catálogo e o Service deriva o uso artesanal das receitas de máquina; `lily-flower` é conferido antes.
- RF-REF.22: a forma de obter é derivada no Service e separada do tipo do item; sem dado, aparece como não informado.

## Critérios de aceite

Proposta CA-REF.1 a CA-REF.19:

- CA-REF.1: migração dos 89 fatos igual ao `parseSeasons` atual; loader recusa estação inválida; golden de `listPlantings` igual.
- CA-REF.2: o resolvedor reproduz `getItem` nos 1.097 itens; `Basic 50` vira 58, 65, 75 e 100; nenhum Crop Price.
- CA-REF.3: nos 89 fatos, os 21 completos ficam idênticos; os 68 mudam só nas superiores, com `basic` intacto; uma única implementação do cálculo.
- CA-REF.4: loader recusa manifesto com versão diferente; repositório busca `?v=` com `no-cache`; o catálogo do mesmo PR tem a versão esperada.
- CA-REF.5: par repetido, com graus diferentes ou com neutro e grau nomeado, é recusado na ingestão, em `validate-seed` e no loader; 73 NPCs e 1.645 pares iguais.
- CA-REF.6: fixture com `dateable` verdadeiro, falso e nulo e ilustração informada e ausente faz ida e volta; fonte ou caminho inválido é recusado; `missing` não gera caminho quebrado.
- CA-REF.7: para os 89 produtos, o relatório mostra a semente por id ou motivo. Banana resolve `Banana seedling`, 800, Sam's General Store, rank E e rendimento 2. Não informado fica `null` ou `missing`, nunca 1 ou 0.
- CA-REF.8: campos antigos dos 89 fatos iguais; golden de `listPlantings` ignorando campos novos é idêntico; a ingestão não usa 10/4 nem 28/4 quando há dado capturado.
- CA-REF.9: 1.097 itens, 73 NPCs, 1.645 preferências, 89 fatos, receitas, grupos e ofertas mantêm ids e nomes; diffs se limitam aos deltas declarados.
- CA-REF.10: `schemaVersion` 2, exportação e armazenamento passam sem mudança; `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` segue falso; nenhum módulo lê save.
- CA-REF.11: o diff não altera arquivos das issues 132 e 135–138, exceto na proposta 6, feita depois delas; o PR registra a coordenação de versão e assets com a outra frente.
- CA-REF.12: a UI não tem cálculo de preço, classificação de namorável, tradução, escolha de ilustração por id nem semente por nome.
- CA-REF.13: cada mudança de contrato tem prova no PR: relatório de migração com contagens, golden antes e depois, deltas e `validate-seed` passando. Campo inválido falha com a mensagem de catálogo inválido e não inventa item.
- CA-REF.14: os 441 itens universais (381 gosta, 57 não gosta, 3 odeia) são publicados; os 137 sem preferência passam a aparecer; o universal resolve 30.709 pares; Artichoke mostra Jack em ama, Leah, Raj e Scott em não gosta, Macy e Pablo ocultos e 67 em gosta; Almond flour em gosta para os 73 NPCs; o universal neutro (71) não aparece. A contagem usa os NPCs publicados, não 73 fixo.
- CA-REF.15: `knownGiftFacts` com `ben:almond-flour:like` resolve o par; chave de neutro do mesmo item não aparece; nenhuma chave curinga é aceita.
- CA-REF.16: 515 receitas não genéricas mostram o nome e o ícone do item, sem termo nem ícone exclusivo no catálogo; `recipe-sauteed-chard` mantém o seu nome e a ficha mostra o item e a receita; o golden de nome e ícone não muda.
- CA-REF.17: loader e `validate-seed` recusam receita sem resultado ou com item e grupo ao mesmo tempo; a ficha de `amber` não mostra a receita `any-gem` como se produzisse só Âmbar.
- CA-REF.18: os 649 usos artesanais comuns derivados são iguais aos gravados hoje; os 195 das genéricas mostram o grupo; o caso `lily-flower` tem decisão registrada.
- CA-REF.19: `resin` mostra as três receitas; o conjunto de ids de receita é idêntico antes e depois; item sem receita nem plantio mostra a forma de obter como não informada.

## Dados necessários

Sem captura nova. A parte universal vem da captura local existente; o resto, de [`scrape-previo.md`](./scrape-previo.md).

| Mudança | Dado | Origem | Se faltar |
|---|---|---|---|
| `seasons` em lista | Estações dos 89 fatos e, se houver, de produção | Ficha, tabelas, catálogo | `null`; não inventar |
| Preço compartilhado | `itemPrices` (1.529 linhas; 272 ausentes) | Catálogo e ficha | `missing`; cálculo só com `basic` |
| Versão exata | `manifest.catalogVersion` e versão do build | Catálogo e `app.ts` | Catálogo inválido; sem fallback |
| Presentes nominais | 1.645 pares e pares novos | `Gifting`, NPCs, catálogo | Conflito vai ao relatório; não sobrescrever |
| Universal por item | 441 itens (381, 57, 3); 137 sem preferência | Captura local; precedência em `Gifting` | Sem universal, nada muda no item |
| Exceções neutras | 329 em itens com universal | Captura local | Sem exceção, o NPC neutro veria o universal (erro) |
| NPC: namorável e ilustração | Fato com fonte; asset com URL, fonte e tipo | Página do NPC (bloqueada na VM) | `dateable: null`; `missing`, sem caminho |
| NPC: nome pt-BR | Texto do jogo | `Game.locres` | Inglês com aviso |
| Semente, custo, loja, rendimento | Vínculo por id, `seed_price`, `Shop availability`, rendimento | Ficha (`seed`), página da semente e do item | `null`/`missing`; sem vínculo, motivo; lucro não calculado (P-SCR2) |
| Receita como forma de obter | 524 receitas, 89 plantios; `How to obtain` para coleta, pesca e compra | Catálogo; captura para o resto | Forma de obter não informada |

A captura não lê save nem exportação pessoal.

## Camadas e estado pessoal

Types define os contratos (campos de `PlantingFact` e `CatalogNpc`, fatos universais, exceções, retornos resolvidos). Config guarda a versão exata e a flag de save. Repository busca o JSON com `?v=` e `no-cache`, sem regra. Service valida e resolve (`catalog-load`, `item-prices`, `plantings`, `gift-consult`, `validate-seed`). Runtime repassa o resolvido. UI só exibe e coleta dados.

Estado pessoal (inventário, preferências, museu, ofertas, escopo e `knownGiftFacts`) continua no navegador e na exportação local. Nenhum campo novo.

## Dependências

- Depende da captura prévia para NPC, semente, loja, rendimento e estações. O fato universal não depende dela.
- Issues 132 e 135–138, em outra frente de trabalho: conflito provável em `catalog/catalog.json`, termos, versão, `catalog/icons/` e mapa de localização.
- Correção do dia de colheita em `plantings.ts`: coordenar com `seasons` e o resolvedor. PM-05, PM-14 e o acordo da PM-07 ficam com a outra frente.
- Código e catálogo são publicados juntos, conforme `.catalog/cicd.md`. Implementação só após o ok da usuária.

## Perguntas abertas

**P-REF1.** Depois de unificar o cálculo, o calendário deve mostrar as qualidades calculadas a partir de `basic` nos 68 fatos que só têm preço básico, igual à ficha, ou manter "não informado" nas superiores?

Recomendação: mostrar o calculado, com o mesmo arredondamento e sem Crop Price. Duas respostas para o mesmo item confundem a leitura. Se a usuária preferir só valores informados, o resolvedor continua valendo, mas é preciso um modo explícito que oculte o cálculo, e o critério CA-REF.3 muda.

**P-REF2.** As 89 sementes de cultura devem virar itens do catálogo, pesquisáveis na Busca e presentes no Inventário, ou ficam como fato de plantio ligado ao produto?

Recomendação: não publicar as 89 agora. Guardar o vínculo, o custo, a loja e o rank no fato de plantio, com termo de semente e termo de lugar. Publicar uma semente como item só quando ela já estiver no catálogo, for pedida por receita ou aparecer como presente. Publicar todas amplia o escopo e exige nomes em pt-BR, ícones e coordenação com as issues 132 e 135–138.

**P-REF3.** A Busca deve ganhar um filtro por forma de obter (plantio, cozinha, Criação, máquina)?

Recomendação: não agora. 508 dos 1.097 itens ficariam como não informado. Reavaliar quando a captura trouxer coleta, pesca, criação de animais e compra.

**P-REF4.** O que a Slime of Replication devolve: uma cópia do item colocado ou outro item do mesmo grupo?

Recomendação: conferir na wiki durante a captura. Até lá, a receita mostra o grupo como resultado, sem prometer um item.

**P-REF5.** Na aba Receitas, o que abre ao escolher uma receita genérica, como `any-gem`? A regra aprovada, "escolher uma receita abre a ficha do item produzido" (CA-REC.13), supõe um item único, e essas 8 produzem um grupo.

Recomendação: abrir na própria lista os dados da receita e os itens do grupo; escolher um deles abre a ficha desse item. A ficha da receita não volta a ser tela. É uma exceção à CA-REC.13 só para as 8 genéricas e precisa de ok. Sem ok, elas continuam abrindo o item fixo de hoje.
