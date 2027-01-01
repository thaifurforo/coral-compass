# Coral Compass — Arquitetura Técnica

## 1. Avaliação de Harnessability

| Dimensão | Pergunta | Resposta |
|---|---|---|
| Tipagem | A linguagem permite type-checking estático? | Sim. TypeScript strict cobre catálogo, estado pessoal e regras. |
| Módulos | É possível definir limites de módulo verificáveis? | Sim. As camadas abaixo podem ser bloqueadas por regra de import. |
| Framework | O framework abstrai detalhes que o agente não precisa gerenciar? | Sim. Vite e React cobrem build e tela. O GitHub Pages entrega o `dist`. As regras do jogo ficam fora da UI. |
| Testabilidade | A arquitetura é naturalmente testável? | Sim. Preço, busca, receita, calendário, idioma, referência de ícone e importação são funções puras sobre catálogo e estado. |
| Observabilidade | Logs estruturados são naturais nesta stack? | Em parte. O MVP não tem servidor. Falha de catálogo, persistência e importação deve aparecer na tela, com motivo. Log local no console basta para desenvolvimento. |

### Leitura
A harnessability é alta se preço, calendário, classificação de receita, escolha de nome e referência de ícone ficarem no Service. O risco é a UI calcular preço, decidir receita pronta, traduzir nome do jogo ou escolher ícone pelo id.

## 2. Stack Recomendada

Ver [stack.md](./stack.md). Publicação e pipeline: [cicd.md](./cicd.md).

## 3. Padrão de Camadas

Ordem obrigatória:

```text
Types → Config → Repository → Service → Runtime → UI
```

### Types
- Responsabilidade: entidades, ids, enums, `DisplayName`, `GameIcon`, estado pessoal e formato de exportação.
- Pode importar: biblioteca padrão da linguagem.
- Não pode importar: Config, Repository, Service, Runtime, UI.

### Config
- Responsabilidade: versão esperada do catálogo, chave do `localStorage`, versão do schema pessoal, idioma padrão `pt-BR`, nome do arquivo de exportação, base pública do Vite e caminho publicado do catálogo.
- Pode importar: Types.
- Não pode importar: Repository, Service, Runtime, UI.

### Repository
- Responsabilidade: ler o JSON do catálogo, ler o arquivo de ícone já ingerido, ler e gravar o estado pessoal, ler e gravar o arquivo de exportação.
- Pode importar: Types, Config.
- Não pode importar: Service, Runtime, UI.
- Não calcula preço, não classifica receita, não escolhe nome de exibição e não busca a wiki.

### Service
- Responsabilidade: busca, ficha, preço, museu, templo, preferência de vender ou manter, presentes de NPC, escopo de exibição de presentes, inventário, filtro e ordenação das listas de item, opções publicadas de tipo e de grupo de ingrediente, classificação de receita, calendário, resolução de nome, resolução de ícone e validação de importação.
- Pode importar: Types, Config, Repository.
- Não pode importar: Runtime, UI.
- Não traduz nome. Só devolve o texto confirmado ou o fallback explícito.
- Não escolhe ícone pelo id. Só devolve o arquivo ingerido ou a marca de ícone ausente.

### Runtime
- Responsabilidade: iniciar o aplicativo, carregar catálogo, restaurar estado, entregar casos de uso para a UI e tratar falha de carga, quota e importação.
- Pode importar: Types, Config, Repository, Service.
- Não pode importar: UI.

### UI
- Responsabilidade: telas, busca digitada, formulários, estados vazio, sem resultado e erro, e troca de idioma.
- Pode importar: Runtime e Types de apresentação expostos pelo Runtime.
- Não pode importar: Repository, Service, Config de persistência, nem regra de domínio.
- Não lê `localStorage` direto e não interpreta o JSON do catálogo.
- Não busca a wiki e não monta o caminho do ícone. Mostra só a referência devolvida pelo Runtime.
- Não monta o caminho da publicação. Logo e cena usam a URL devolvida pelo Runtime, já com a base do GitHub Pages quando o build for de produção.

### Regras mecânicas
- TypeScript em modo strict.
- ESLint bloqueia import de camada à direita da ordem acima.
- Mensagem de remediação: “mova a regra para Service” ou “mova a leitura e a gravação para Repository”.

## 4. Diagrama de Componentes

```mermaid
graph TD
  UI[React UI] --> RT[Runtime]
  RT --> SVC[Service]
  RT --> REPO[Repository]
  SVC --> REPO
  REPO --> CAT[Catalogo JSON versionado]
  REPO --> ICON[Arquivos de icone ingeridos]
  REPO --> LS[localStorage]
  REPO --> FILE[Arquivo local de exportacao]
  SVC --> NAME[Resolucao de nome]
  SVC --> ICO[Resolucao de icone]
  SVC --> PRICE[Preco por qualidade]
  SVC --> RECIPE[Classificacao de receita]
  SVC --> PLANT[Calendario de plantio]
  BUILD[Vite dist] --> PAGES[GitHub Pages]
  CAT --> BUILD
  ICON --> BUILD
```

## 5. Modelo de Dados

Ver [domain.md](./domain.md).

## 6. Contratos

O MVP não tem API HTTP. Os contratos abaixo são operações do Runtime. A UI não chama Repository nem Service direto.

A referência do ícone aponta para o arquivo publicado com o catálogo. Quando a ingestão não tiver o ícone, a referência vem com status `missing` e sem caminho. A consulta ainda devolve o nome. A tela mostra o nome e o aviso de ícone ausente.

No GitHub Pages, o aplicativo, o catálogo e os ícones ficam sob `/coral-compass/`. `import.meta.env.BASE_URL` entra em Config. Repository e Service montam o caminho do catálogo a partir dessa base. A UI não concatena `/catalog` nem `/coral-compass/`.

As operações de gravação aplicam cada alteração ao estado pessoal mais recente da sessão do Runtime, compartilhado pelo Calendário e pelas demais consultas. `started` é o retrato para renderização. Se a gravação falhar, data e idioma continuam visíveis, com aviso, e a próxima gravação aceita inclui essas alterações pendentes. Os demais controles mantêm o valor anterior se a gravação for recusada. Importar ou limpar substitui todo o estado da sessão quando a gravação é aceita.

### `startApp`
Entrada: nenhuma.
Saída: idioma, estado pessoal, versão do catálogo.
Erro: catálogo ausente, inválido ou de outra versão, com `code` `unreadable`, `invalid` ou `version-mismatch`. A tela explica a falha no idioma atual pelo código e não inventa itens.

### `setLanguage`
Entrada: `{ language: "pt-BR" | "en" }`
Saída: idioma aplicado, com erro de persistência caso a gravação seja recusada.
A troca não altera ids, marcações nem quantidades.

### `searchItems`
Entrada: `{ query: string, language?: AppLanguage, listControls?: ItemListControls }`. `listControls` traz `typeFilter` (`all`, id de tipo publicado ou `no-type`), `groupFilter` (`all`, id de grupo publicado ou `no-group`) e `sort` (`name-asc`, `name-desc`, `quantity-asc`, `quantity-desc`, `sell-value-asc`, `sell-value-desc`). Omitido, usa os controles atuais da sessão.
Saída: `{ status: 'idle' | 'no-result' | 'results', hits: ItemSearchHit[] }`. Cada hit traz id, nome de exibição, aviso de pt-BR não confirmado, referência do ícone, quantidade em estoque, preferência e marca de museu quando couber.
Sem sessão iniciada, `status` é `idle` e `hits` fica vazio. Sem texto na query, considera todos os itens do catálogo antes de filtro e ordenação. Com texto, restringe aos itens cujo nome em inglês ou pt-BR resolvido conforme `ptBrStatus` contém o trecho, sem diferenciar maiúsculas nem acentos, a partir da primeira letra. Tipo e grupo filtram a lista resultante. A ordenação segue o critério pedido e usa nome de exibição, quantidade em estoque ou valor de venda conforme o caso. Nenhum hit após busca e filtros: `status` `no-result` e `hits` vazio.

### `getItem`
Entrada: `{ itemId: string }`
Saída: ficha com preços, produção de cozinha, processamento e Criação por tipo e método, usos como ingrediente, museu, ofertas, preferência de vender ou manter, presentes de NPC (NPC, grau e nomes já resolvidos no idioma atual, filtrados pelo escopo de presentes), aviso de leitura de save quando o escopo for `save-known` e a leitura ainda não existir nesta release, quantidade em estoque, nomes e referências de ícones do catálogo e fatos ausentes marcados como não informados. O Service identifica a produção individual por `outputItemId`, preserva ingredientes, quantidades e equipamentos de cada método e resolve usos diretos ou por grupo. Usos de receitas com o mesmo destino são reunidos; fatos artesanais sem receita correspondente permanecem informativos, sem link inventado. A UI apresenta esses fatos no único bloco Usos. Quantidade ausente no estado pessoal vale zero.

O Service mantém os métodos nos blocos de seus tipos e identifica um único acesso de produção por destino, inclusive quando tipos diferentes produzem o mesmo item. A ficha de produto reúne os métodos pelo ID do produto. Em Usos, as relações diretas e por grupo são preservadas; quando ambas coexistem no mesmo destino, a interface identifica as duas.
Erro: item inexistente.

### `listGiftNpcs`
Entrada: `{ language?: AppLanguage }`
Saída: lista de NPCs publicados no catálogo com lista de presentes, cada um com `id` e nome de exibição, em ordem alfabética no idioma pedido. Sem catálogo carregado na sessão, devolve lista vazia.

### `getNpcGifts`
Entrada: `{ npcId: string, language?: AppLanguage }`
Saída: ficha de presentes do NPC com grupos por grau (`love`, `like`, `dislike`, `hate`), cada item com nome, ícone, quantidade em estoque e aparência em estoque ou fora de estoque; grupos sem item publicado ficam omitidos; aviso de leitura de save quando couber, no mesmo contrato de `getItem`.
Erro: NPC inexistente no catálogo.

### `getGiftScope` e `setGiftScope`
Entrada de `setGiftScope`: `{ scope: 'wiki' | 'save-known' }`
Saída: escopo gravado após alteração. Valor inválido não grava.
O escopo padrão é `wiki`. Persiste no estado pessoal e entra na exportação. Limpar o estado devolve `wiki`. Nesta release não há leitura de arquivo de save; `setGiftScope` para `save-known` não preenche `knownGiftFacts` e não altera inventário nem data.

### `searchRecipes` e `getRecipe`
Entrada de busca: `{ query: string }`
Saída da busca: id, nome de exibição, aviso de pt-BR não confirmado e referência do ícone da receita.
Saída da receita: ingredientes, quantidades pedidas, quantidade em estoque, utensílio quando for cozinha, máquina quando for processamento, quantidade produzida, quantidade em estoque do item produzido, desbloqueio quando for do menu Criação, tempo quando a fonte tiver, nomes já resolvidos no idioma atual e referência do ícone da receita, de cada ingrediente, do utensílio e da máquina. Ingrediente de item traz o `itemId` para abrir a ficha. Ingrediente de grupo traz o estoque somado dos membros e não traz um `itemId` único. Alternativa explícita trata cada opção como item.

### `setInventoryQuantity`
Entrada: `{ itemId: string, quantity: number }`
Erro: quantidade que não seja inteiro maior ou igual a zero.

### `setUtensilOwned`
Entrada: `{ utensilId: string, owned: boolean }`

### `setMachineOwned`
Entrada: `{ machineId: string, owned: boolean }`

### `setMasteryLevel`
Entrada: `{ masteryId: string, level: number | null }`
Erro: nível que não seja inteiro de 0 a 10, salvo `null` para não informado.

### `getItemListControls`, `setItemListControls` e `listItemTypeFilterOptions` / `listIngredientGroupFilterOptions`
Entrada de `setItemListControls`: `{ typeFilter?, groupFilter?, sort? }` com os mesmos valores de `searchItems`.
Saída: `ItemListControls` completo após a alteração. Busca e Inventário compartilham o mesmo estado na sessão do Runtime. `getItemListControls` devolve a cópia atual. `startApp` repõe `all`, `all` e `name-asc`. O estado pessoal, a exportação e a importação não gravam esses controles.
`listItemTypeFilterOptions` e `listIngredientGroupFilterOptions` recebem `language` e devolvem as opções publicadas no catálogo (`id` e nome de exibição), em ordem alfabética no idioma pedido. Sem catálogo carregado na sessão, devolvem lista vazia e não inventam opção.

### `listInventory`, `listUtensils`, `listMachines` e `listMasteries`
Entrada do inventário: `{ query?: string, listControls?: ItemListControls }`. Sem texto, devolve só os itens com quantidade maior que zero. Com texto, filtra essa lista pelos itens cujo nome em inglês ou pt-BR resolvido conforme `ptBrStatus` contém o trecho, sem diferenciar maiúsculas nem acentos, a partir da primeira letra. Tipo, grupo e ordenação seguem o mesmo contrato de `searchItems`, inclusive os controles compartilhados da sessão quando `listControls` não é passado.
Saída do inventário: cada item listado com quantidade gravada, nome de exibição e referência do ícone. Filtro de tipo, filtro de grupo e ordenação aplicam-se apenas a essa lista de itens.
Saída dos utensílios: cada utensílio do catálogo, se está marcado e a referência do ícone. `listUtensils`, `listMachines` e `listMasteries` não recebem `query` nem `listControls`. O filtro de nome do inventário não restringe utensílio, máquina nem Domínio; as três listas laterais permanecem completas e fora da ordenação dos itens em estoque.
Saída das máquinas: cada máquina do catálogo, se está marcada e a referência do ícone.
Saída dos Domínios: cada Domínio do catálogo, o nível gravado ou não informado, e o nome de exibição.

### `listRecipeReadiness`
Saída: receitas prontas, quase prontas e bloqueadas, com o que falta, o nome de exibição, a referência do ícone da receita e `unlockName`, o nome do desbloqueio quando for do menu Criação ou `null`. É o mesmo nome que `getRecipe` devolve.

### `setCalendar`
Entrada: `{ day, season, year, townRank, greenhouseUnlocked, oceanFarmUnlocked }`
Erro: dia fora de 1 a 28, ano menor que 1, estação ou rank inválido. O último valor válido permanece.

### `listPlantings`
Saída: culturas viáveis e inviáveis, com fatos, motivo, nome de exibição e referência do ícone da cultura. Sem data válida, a operação pede a data e não lista plantio.

### `setMuseumDonated`, `setOfferingCompleted`, `setPreference`
Entrada: id e o novo estado.
Marcar museu não conclui oferta. Concluir oferta não marca museu.

### `exportPlayerState`
Saída: arquivo JSON com `schemaVersion` 2, idioma, data, desbloqueios, inventário, utensílios, máquinas, níveis de Domínio, museu, ofertas, preferências de vender ou manter, `giftScope` e `knownGiftFacts`.
O catálogo e os arquivos de ícone não entram no arquivo.
Enquanto houver alteração visível pendente de gravação, o arquivo usa o estado da sessão. A exportação continua devolvendo o erro de leitura quando o armazenamento estiver ilegível e nunca grava no armazenamento.

### `importPlayerState`
Entrada: arquivo escolhido pela jogadora.
Erro: arquivo inválido. O estado atual permanece.
Arquivo com `schemaVersion` 1 importa o estado antigo e completa máquinas vazias, Domínios não informados, `giftScope` `wiki` e `knownGiftFacts` vazio.

### `clearPlayerState`
Saída: estado pessoal vazio, idioma de volta ao padrão `pt-BR`.
O catálogo permanece.

## 7. Fluxos Críticos

### Buscar item e abrir a ficha

```mermaid
sequenceDiagram
  participant U as Jogadora
  participant UI as UI
  participant RT as Runtime
  participant S as Service
  participant R as Repository

  U->>UI: Digita nome ou escolhe tipo, grupo e ordenar
  UI->>RT: setItemListControls quando tipo, grupo ou ordenar mudam
  UI->>RT: searchItems
  RT->>S: Filtrar por nome, tipo e grupo; ordenar resultado
  S->>R: Ler catalogo em memoria
  S-->>UI: Resultados com nome do idioma atual e referencia do icone
  U->>UI: Abre um resultado
  UI->>RT: getItem
  RT->>S: Montar ficha com preco, usos, museu, templo e icones
  S-->>UI: Ficha
```

### Classificar receitas pelo inventário

```mermaid
sequenceDiagram
  participant U as Jogadora
  participant UI as UI
  participant RT as Runtime
  participant S as Service
  participant R as Repository

  U->>UI: Atualiza quantidade ou utensilio
  UI->>RT: setInventoryQuantity ou setUtensilOwned
  RT->>R: Gravar estado pessoal
  UI->>RT: listRecipeReadiness
  RT->>S: Classificar pronta, quase pronta ou bloqueada
  S-->>UI: Listas, faltas e referencia do icone da receita
```

### Listar plantio da data

```mermaid
sequenceDiagram
  participant U as Jogadora
  participant UI as UI
  participant RT as Runtime
  participant S as Service

  U->>UI: Informa dia, estacao, ano e desbloqueios
  UI->>RT: setCalendar
  RT->>S: Validar data
  UI->>RT: listPlantings
  RT->>S: Aplicar D+N, estacao, estufa, rank e fazenda subaquática
  S-->>UI: Viaveis e inviaveis com motivo e referencia do icone
```

### Trocar idioma

```mermaid
sequenceDiagram
  participant U as Jogadora
  participant UI as UI
  participant RT as Runtime
  participant S as Service
  participant R as Repository

  U->>UI: Escolhe ingles ou pt-BR
  UI->>RT: setLanguage
  RT->>R: Gravar idioma
  RT->>S: Resolver nomes do catalogo
  S-->>UI: Mesmos ids, textos do idioma escolhido
```

### Consultar presentes e escopo

```mermaid
sequenceDiagram
  participant U as Jogadora
  participant UI as UI
  participant RT as Runtime
  participant S as Service
  participant R as Repository

  U->>UI: Abre Presentes ou Configuracoes
  alt escolhe escopo de presentes
    U->>UI: Todos da wiki ou so conhecidos do save
    UI->>RT: setGiftScope
    RT->>R: Gravar estado pessoal
  else lista por NPC
    U->>UI: Escolhe NPC
    UI->>RT: getNpcGifts
    RT->>S: Filtrar por escopo e montar grupos
    S->>R: Ler catalogo e estado em memoria
    S-->>UI: Grupos, estoque e aviso se save ainda nao existir
  end
  U->>UI: Abre item da lista
  UI->>RT: getItem
  S-->>UI: Ficha com presentes do mesmo escopo
```

Nesta release o painel de configurações mostra só a escolha de presentes. O interruptor de leitura de save completa entra em release posterior no mesmo painel.

### Exportar e importar

```mermaid
sequenceDiagram
  participant U as Jogadora
  participant UI as UI
  participant RT as Runtime
  participant S as Service
  participant R as Repository

  U->>UI: Exporta
  UI->>RT: exportPlayerState
  RT->>R: Gerar arquivo local
  U->>UI: Importa arquivo
  UI->>RT: importPlayerState
  RT->>S: Validar schema
  alt arquivo valido
    S->>R: Substituir estado pessoal
    S-->>UI: Estado restaurado
  else arquivo invalido
    S-->>UI: Erro e estado anterior intacto
  end
```

## 8. Decisões de Arquitetura (ADRs)

### ADR-01
Decisão: aplicativo web estático com React, TypeScript e Vite.
Contexto: o PRD pede aplicativo web, sem conta e sem servidor que guarde dado da jogadora.
Alternativas: Next.js; Tauri com sidecar, como no FOM Oracle.
Consequências: o MVP roda como arquivos estáticos. Não há API nem leitura de save.
RF/RNF atendido: RNF-01, RNF-04.

### ADR-02
Decisão: catálogo em JSON versionado, separado da UI e do estado pessoal.
Contexto: preço, receita, museu, templo, plantio e nome precisam de fonte e versão.
Alternativas: buscar a wiki durante o uso; guardar catálogo no `localStorage`.
Consequências: a consulta funciona com o catálogo publicado. Atualizar dado do jogo exige nova versão do catálogo, não uma chamada à wiki.
RF/RNF atendido: RF-01 a RF-11, RNF-03, RNF-09.

### ADR-03
Decisão: estado pessoal em `localStorage`, com exportação e importação em JSON.
Contexto: marcações, inventário, data e idioma precisam sobreviver ao fechamento do navegador. O volume é pequeno.
Alternativas: IndexedDB; arquivo só, sem persistência automática; servidor.
Consequências: implementação simples. A jogadora ainda precisa exportar, porque o navegador pode limpar o armazenamento. Quota estourada aparece como erro, sem apagar o catálogo.
RF/RNF atendido: RF-12, RF-13, RNF-01, RNF-05, RNF-08.

### ADR-04
Decisão: cada nome do jogo tem id estável, texto original em inglês, fonte original e resolução de pt-BR separada, com status e fonte próprios.
Contexto: a busca aceita os dois idiomas, a tela segue o idioma escolhido e o pt-BR tem de ser o texto do jogo.
Alternativas: guardar só o nome em inglês e traduzir na UI; guardar só o nome do idioma atual.
Consequências: `GameTerm.sourceId` identifica a fonte original e `ptBrSourceId` opcional identifica a fonte do nome localizado. Registros oficiais antigos podem usar `sourceId` como fallback. `DisplayName.ptBrConfirmed` vale somente para nomes oficiais de `source.kind` `game-text` com estado `confirmed` ou `game-shows-english`. `DisplayName.ptBrResolved` vale para esses nomes oficiais e também para `editorial-approved` e `preserved-name`. Em inglês sempre se mostra o original. Em pt-BR, nome não resolvido cai para o original e mostra aviso. `game-shows-english` exige nome idêntico ao original. Os estados editoriais exigem `ptBrSourceId` do tipo correspondente e `ptBrReference` não vazia, sem dados pessoais. Nome preservado só vale para NPC inequívoco idêntico ao original. Títulos exigem revisão. Texto localizado só se comprova por demonstração do jogo. A instalação local prevalece para nomes e ícones. A wiki oficial rege os demais fatos, e a Fandom só confere divergências, exceto nos presentes de NPC (regra por par em `features/npc-e-presentes.md`, Decidido). Sem evidência, o lote manual aceita sugestões e campo livre ou pede imagem, nunca usa ilustração representativa. Trocar idioma não troca o id gravado no estado pessoal.
RF/RNF atendido: RF-01, RF-07, RF-14, RNF-04, RNF-06, RNF-09.

### ADR-05
Decisão: regras de preço, receita, calendário e nome ficam no Service, fora da UI.
Contexto: essas regras têm critério de aceite numérico e não podem divergir entre telas.
Alternativas: calcular na UI; criar backend.
Consequências: a UI só mostra resultado. Teste de domínio não precisa de navegador.
RF/RNF atendido: RF-02, RF-09, RF-11, RF-14, RNF-02.

### ADR-06
Decisão: ingestão do catálogo fora do aplicativo, com fonte por campo.
Contexto: o PRD proíbe leitura automática da wiki durante o uso e exige fonte rastreável.
Alternativas: scraper dentro do app; catálogo editável pela jogadora.
Consequências: o aplicativo lê catálogo pronto. A wiki oficial rege os fatos, com divergências registradas e Fandom apenas como conferência, exceto nos presentes de NPC (regra por par em `features/npc-e-presentes.md`, Decidido). A instalação local prevalece para nomes e ícones. Texto pt-BR sem comprovação no jogo não é declarado oficial. Decisões editoriais e nomes preservados seguem o contrato de ADR-04.
RF/RNF atendido: RNF-03, RNF-06, RNF-09.

### ADR-07
Decisão: o ícone entra no catálogo na ingestão com arquivo e fonte. Cada consulta que mostra item, receita, grupo, utensílio ou cultura devolve essa referência.
Contexto: a direção visual aprovada exige ícones rastreáveis. O aplicativo não lê a wiki durante o uso, e a UI não escolhe ícone pelo id.
Alternativas: a UI montar o ícone pelo id; buscar a wiki na consulta; mostrar só o nome quando o arquivo faltar.
Consequências: a busca do ícone segue jogo local, wiki oficial e, se ainda pendente, anexo manual. As fontes usam `game-icon`, `wiki` e `manual-icon`. `manual-icon` é exceção documentada e restrita aos cinco grupos Any bar, Any gem, Any kelp, Any kelp essence e Any Organic, com agrupamento de ícones reais do jogo e auxílio de IA só como conveniência de edição; nada foi gerado pela IA. A Fandom só confere divergências e nunca se usa ilustração representativa, exceto imagem de conserva ou grupo registrada como extraída do jogo conforme a exceção aprovada; árvore sem ícone próprio reutiliza o ícone da semente. Atualizar ícone exige nova versão do catálogo. Ícone não ingerido aparece como ausente, e o nome continua visível. O arquivo de exportação pessoal não leva o catálogo nem os ícones.
RF/RNF atendido: RF-01, RF-03, RF-07, RF-08, RF-09, RF-11, RNF-03, RNF-09.

### ADR-08
Decisão: publicar o `dist` do Vite no GitHub Pages do repositório, em `https://thaifurforo.github.io/coral-compass/`, com base `/coral-compass/`. O disparo e a necessidade de deploy em cada push seguem a política vigente em [cicd.md](cicd.md).
Contexto: o MVP é um site estático, o repositório é público e não há servidor de aplicação.
Alternativas: branch `gh-pages`; pasta `/docs`; Netlify, Vercel ou Cloudflare Pages; domínio próprio.
Consequências: o build de produção precisa da base do repositório. Caminho absoluto a partir da raiz do domínio quebra catálogo, ícone e logo. O `localStorage` fica na origem `https://thaifurforo.github.io`, com chave própria do aplicativo. Desenvolvimento local continua na base `/`.
RF/RNF atendido: RNF-01, RNF-04, RNF-08.

### ADR-09
Decisão: o CI roda em cada pull request, com os sensores classificados pelo diff. A publicação em `main` só acontece depois dos sensores aplicáveis e, conforme a política vigente, pode ser dispensada com evidência documentada.
Contexto: a implementação já está em andamento, com um pull request por task. Deixar o pipeline para o fim esconde quebra de camada, tipo, catálogo ou base pública.
Alternativas: CI só no merge; publicar o pull request em um segundo site; CI só local.
Consequências: cada task precisa passar no mesmo pipeline. O Pages de produção não muda no pull request. Não há Dockerfile, porque o Pages entrega arquivo estático.
RF/RNF atendido: RNF-01, RNF-03, RNF-08, RNF-09.

### ADR-10
Decisão: o ambiente de teste fica no mesmo GitHub Pages, em `https://thaifurforo.github.io/coral-compass/preview/`. A publicação desse caminho é manual e usa o pull request escolhido. Quando ocorre deploy de produção, preserva a pasta `preview/`.
Contexto: o Pages entrega um site por repositório. O preview oficial de pull request ainda não está disponível para o público. Publicar só o preview apagaria a produção, e publicar só a produção apagaria o preview.
Alternativas: segundo repositório Pages; uma URL por pull request; esperar o preview oficial.
Consequências: o build de teste usa a base `/coral-compass/preview/`. Cada deploy de produção monta produção e preview no mesmo artefato. O último preview publicado substitui o anterior. A chave do `localStorage` de teste é `coral-compass.preview.player-state`.
RF/RNF atendido: RNF-01, RNF-04, RNF-08.

### ADR-11
Decisão: o catálogo distingue receita de cozinha, receita do menu Criação e receita de processamento. O estado pessoal grava máquinas possuídas e o nível de cada Domínio, com `schemaVersion` 2.
Contexto: T-15 publicou usos artesanais como fato, sem classificar processamento. O menu Criação libera craft por Domínio e por outros requisitos. A jogadora pediu o mesmo tipo de marcação da cozinha para máquina, e o nível de Domínio para saber se o craft já foi liberado.
Alternativas: manter processamento só como fato na ficha; tratar máquina como utensílio de cozinha; ler o save para saber máquina e Domínio.
Consequências: a carga do catálogo aceita `processing` com `machineId` e `crafting` com requisito de desbloqueio. A prontidão lê máquinas e Domínio. Arquivo de schema 1 continua importável. O aplicativo continua sem ler save e sem acompanhar o que está processando.
RF/RNF atendido: RF-03, RF-07, RF-08, RF-09, RF-12, RF-13, RNF-06, RNF-09.

### ADR-12
Decisão: presentes de NPC entram no catálogo versionado (`npc`, `gift_preference` e termos de grau), com consulta no Service e escopo `wiki` ou `save-known` no estado pessoal.
Contexto: a usuária pediu ficha, aba Presentes e painel de configurações nesta release, com leitura de save completa em release própria depois.
Alternativas: buscar presentes na wiki durante o uso; guardar só no estado pessoal sem catálogo.
Consequências: a ingestão publica NPC e preferência antes do uso. A UI não classifica grau nem filtra por save. Com escopo `save-known` antes da release de save, o Service devolve aviso aprovado e não inventa `knownGiftFacts`. A release de save poderá preencher conhecimento de presente sem preencher o restante do estado.
RF/RNF atendido: requisitos PM-06a; prepara PM-05 sem misturar o interruptor de save nesta entrega.

## 9. Riscos Técnicos

| Risco | Severidade | Mitigação |
|---|---|---|
| Nome em pt-BR copiado de guia ou tradução literal | Alto | Status de confirmação; só texto do jogo marca `confirmed`; fallback visível |
| Wiki divergente em preço, utensílio ou oferta | Alto | Fonte por campo e validação de um conjunto pequeno antes de ampliar o catálogo |
| UI passar a calcular preço, receita ou calendário | Médio | Camadas com lint e testes de Service |
| `localStorage` limpo ou quota estourada | Médio | Exportação e importação; erro explícito; catálogo fora do estado pessoal |
| Catálogo grande deixar a busca lenta | Médio | Catálogo em memória após a carga; a cada `searchItems` ou `listInventory`, o Service monta índices de tipo e de grupo (`buildItemListIndexes`) e percorre itens com busca pelo nome quando houver `query` |
| Importação aceitar arquivo de outra versão e corromper marcações | Médio | `schemaVersion` obrigatória; arquivo inválido não grava |
| Texto do jogo em pt-BR incompleto | Alto | `unconfirmed` ou `game-shows-english`; o app não completa a tradução |
| Ícone ausente, trocado ou buscado pela UI | Alto | Arquivo e fonte gravados na ingestão; consulta devolve a referência ou `missing`; a UI não monta o caminho |
| Build publicado com base `/` no GitHub Pages | Alto | CI gera o `dist` com a base do ambiente e confere `index.html`; Config lê `BASE_URL` |
| Pages ainda configurado para branch, ou workflow sem permissão | Médio | Fonte **GitHub Actions**; job de deploy com `pages: write` e `id-token: write` |
| `localStorage` compartilhado com outros sites em `thaifurforo.github.io` | Médio | Produção usa `coral-compass.player-state`; preview usa `coral-compass.preview.player-state`; exportação continua disponível |
| Preview publicado a partir de pull request sem a base `/coral-compass/preview/` | Alto | A pipe manual só deve publicar pull request que já lê `PAGES_BASE_PATH` |
| Deploy de produção apagar a pasta `preview/` | Alto | O artefato de produção recoloca o último preview publicado antes do deploy |
| Presente ingerido de fonte divergente ou grau neutro tratado como visível | Alto | Só graus publicados entram; divergência fica na ingestão; neutro não aparece |
| UI filtrar presente por save ou traduzir grau | Médio | Escopo e visibilidade no Service; nomes já resolvidos pelo catálogo |

## 10. Configuração de Sensores Computacionais

Feedforward:
- [x] TypeScript strict
- [x] ESLint com regra de camada e mensagem de remediação
- [x] AGENTS.md apontando para `.catalog/`
- [x] Catálogo com schema e versão
- [x] Ícone de item, receita, grupo e utensílio com arquivo local e fonte
- [x] Base pública do GitHub Pages em Config

Feedback:
- [ ] Testes Vitest de preço, busca bilíngue, classificação de receita, calendário `D+N` e importação inválida
- [x] Testes de fallback de nome e referência de ícone
- [x] Teste de que a UI não importa Repository nem Service
- [ ] Teste de que exportação e importação preservam idioma e marcações
- [x] Build de produção do Vite
- [x] CI em cada pull request: lint, type-check, testes, auditoria e build do Pages
- [x] Publicação no GitHub Pages depois do merge em `main`
- [x] Pipe manual de preview em `/coral-compass/preview/`
- [x] Sensor semanal de saúde contínua

## 11. Rastreabilidade RF → Componentes

| RF | Componentes |
|---|---|
| RF-01 | Service de busca, filtro e ordenação de itens, catálogo de termos e tipos, ícone do item, UI de busca |
| RF-02 | Service de preço, `item_price`, ficha |
| RF-03 | Service de usos, receitas, grupos, uso artesanal e ícones desses nomes |
| RF-04 | Service de museu, `museum_mark` |
| RF-05 | Service de templo, `offering_mark` |
| RF-06 | Service de preferência, `item_preference` |
| RF-07 | Service de receita, ícone da receita, dos ingredientes e do utensílio, UI de receita |
| RF-08 | Service de inventário, filtro e ordenação de itens em estoque, utensílio, ícone do item e do utensílio |
| RF-09 | Service de classificação de receita, ícone da receita |
| RF-10 | Service de calendário, `player_state` |
| RF-11 | Service de plantio, `planting_fact`, ícone da cultura |
| RF-12 | Repository de estado pessoal |
| RF-13 | Repository de arquivo, validação de importação |
| RF-14 | Service de nome, `game_term`, idioma em `player_state` |

## 12. Pontos para a interface

A etapa de interface define telas. A revisão desta arquitetura já inclui a referência do ícone nas consultas. A interface foi aprovada. Os contratos atuais cobrem:
- busca de item e de receita, com referência do ícone
- ficha do item, com referência do ícone do item, dos usos mostrados e dos presentes de NPC no escopo atual
- aba Presentes, com NPC, grupos por grau e destaque de estoque
- painel de configurações nesta release só com escopo de presentes; leitura de save com interruptor em release posterior
- busca e inventário com filtro por tipo (campo Type), por grupo de ingrediente já publicado e com ordenação
- controles compartilhados de lista, opções de filtro publicadas no catálogo e referência do ícone
- inventário e utensílios, com referência do ícone
- listas de receita, com referência do ícone
- data e calendário, com referência do ícone da cultura
- museu e templo a partir da ficha
- seletor de idioma
- exportar, importar e limpar estado
- estados vazio, sem resultado, dado não informado, pt-BR não confirmado, ícone ausente e erro de importação

## 13. Publicação e CI

Detalhe em [cicd.md](./cicd.md).

```mermaid
sequenceDiagram
  participant Dev as Branch da task
  participant PR as Pull request
  participant CI as GitHub Actions
  participant Preview as Pages de teste
  participant Main as main
  participant Pages as Pages de produção

  Dev->>PR: Abre ou atualiza o pull request
  PR->>CI: lint, type-check, testes, audit e build /coral-compass/
  alt sensores falham
    CI-->>PR: Bloqueia o merge
  else sensores passam
    CI-->>PR: Artefato do dist disponível
    opt publicação manual de teste
      PR->>Preview: Pipe manual publica o pull request escolhido
    end
    PR->>Main: Merge
    Main->>CI: Repete os sensores e publica
    CI->>Pages: dist estático
  end
```
