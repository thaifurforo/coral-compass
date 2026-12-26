# Coral Compass — Arquitetura Técnica

## 1. Avaliação de Harnessability

| Dimensão | Pergunta | Resposta |
|---|---|---|
| Tipagem | A linguagem permite type-checking estático? | Sim. TypeScript strict cobre catálogo, estado pessoal e regras. |
| Módulos | É possível definir limites de módulo verificáveis? | Sim. As camadas abaixo podem ser bloqueadas por regra de import. |
| Framework | O framework abstrai detalhes que o agente não precisa gerenciar? | Sim. Vite e React cobrem build e tela. As regras do jogo ficam fora da UI. |
| Testabilidade | A arquitetura é naturalmente testável? | Sim. Preço, busca, receita, calendário, idioma e importação são funções puras sobre catálogo e estado. |
| Observabilidade | Logs estruturados são naturais nesta stack? | Em parte. O MVP não tem servidor. Falha de catálogo, persistência e importação deve aparecer na tela, com motivo. Log local no console basta para desenvolvimento. |

### Leitura
A harnessability é alta se preço, calendário, classificação de receita e escolha de nome ficarem no Service. O risco é a UI calcular preço, decidir receita pronta ou traduzir nome do jogo.

## 2. Stack Recomendada

Ver [stack.md](./stack.md).

## 3. Padrão de Camadas

Ordem obrigatória:

```text
Types → Config → Repository → Service → Runtime → UI
```

### Types
- Responsabilidade: entidades, ids, enums, `DisplayName`, estado pessoal e formato de exportação.
- Pode importar: biblioteca padrão da linguagem.
- Não pode importar: Config, Repository, Service, Runtime, UI.

### Config
- Responsabilidade: versão esperada do catálogo, chave do `localStorage`, versão do schema pessoal, idioma padrão `pt-BR` e nome do arquivo de exportação.
- Pode importar: Types.
- Não pode importar: Repository, Service, Runtime, UI.

### Repository
- Responsabilidade: ler o JSON do catálogo, ler e gravar o estado pessoal, ler e gravar o arquivo de exportação.
- Pode importar: Types, Config.
- Não pode importar: Service, Runtime, UI.
- Não calcula preço, não classifica receita e não escolhe nome de exibição.

### Service
- Responsabilidade: busca, ficha, preço, museu, templo, preferência, inventário, classificação de receita, calendário, resolução de nome e validação de importação.
- Pode importar: Types, Config, Repository.
- Não pode importar: Runtime, UI.
- Não traduz nome. Só devolve o texto confirmado ou o fallback explícito.

### Runtime
- Responsabilidade: iniciar o aplicativo, carregar catálogo, restaurar estado, entregar casos de uso para a UI e tratar falha de carga, quota e importação.
- Pode importar: Types, Config, Repository, Service.
- Não pode importar: UI.

### UI
- Responsabilidade: telas, busca digitada, formulários, estados vazio, sem resultado e erro, e troca de idioma.
- Pode importar: Runtime e Types de apresentação expostos pelo Runtime.
- Não pode importar: Repository, Service, Config de persistência, nem regra de domínio.
- Não lê `localStorage` direto e não interpreta o JSON do catálogo.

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
  REPO --> LS[localStorage]
  REPO --> FILE[Arquivo local de exportacao]
  SVC --> NAME[Resolucao de nome]
  SVC --> PRICE[Preco por qualidade]
  SVC --> RECIPE[Classificacao de receita]
  SVC --> PLANT[Calendario de plantio]
```

## 5. Modelo de Dados

Ver [domain.md](./domain.md).

## 6. Contratos

O MVP não tem API HTTP. Os contratos abaixo são operações do Runtime. A UI não chama Repository nem Service direto.

### `startApp`
Entrada: nenhuma.
Saída: idioma, estado pessoal, versão do catálogo.
Erro: catálogo ausente ou inválido. A tela explica a falha e não inventa itens.

### `setLanguage`
Entrada: `{ language: "pt-BR" | "en" }`
Saída: idioma gravado.
A troca não altera ids, marcações nem quantidades.

### `searchItems`
Entrada: `{ query: string }`
Saída: lista com id, nome de exibição, aviso de pt-BR não confirmado, preferência e marca de museu quando couber.
Busca vazia não lista o catálogo inteiro como se fosse resultado. Busca sem resultado devolve lista vazia.

### `getItem`
Entrada: `{ itemId: string }`
Saída: ficha com preços, usos, museu, ofertas, preferência e fatos ausentes marcados como não informados.
Erro: item inexistente.

### `searchRecipes` e `getRecipe`
Entrada de busca: `{ query: string }`
Saída da receita: ingredientes, quantidades, utensílio quando for cozinha, quantidade produzida e nomes já resolvidos no idioma atual.

### `setInventoryQuantity`
Entrada: `{ itemId: string, quantity: number }`
Erro: quantidade que não seja inteiro maior ou igual a zero.

### `setUtensilOwned`
Entrada: `{ utensilId: string, owned: boolean }`

### `listRecipeReadiness`
Saída: receitas prontas, quase prontas e bloqueadas, com o que falta.

### `setCalendar`
Entrada: `{ day, season, year, townRank, greenhouseUnlocked, oceanFarmUnlocked }`
Erro: dia fora de 1 a 28, ano menor que 1, estação ou rank inválido. O último valor válido permanece.

### `listPlantings`
Saída: culturas viáveis e inviáveis, com fatos e motivo. Sem data válida, a operação pede a data e não lista plantio.

### `setMuseumDonated`, `setOfferingCompleted`, `setPreference`
Entrada: id e o novo estado.
Marcar museu não conclui oferta. Concluir oferta não marca museu.

### `exportPlayerState`
Saída: arquivo JSON com `schemaVersion`, idioma, data, desbloqueios, inventário, utensílios, museu, ofertas e preferências.
O catálogo não entra no arquivo.

### `importPlayerState`
Entrada: arquivo escolhido pela jogadora.
Erro: arquivo inválido. O estado atual permanece.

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

  U->>UI: Digita o nome em pt-BR ou em ingles
  UI->>RT: searchItems
  RT->>S: Buscar nos dois nomes
  S->>R: Ler catalogo em memoria
  S-->>UI: Resultados com nome do idioma atual
  U->>UI: Abre um resultado
  UI->>RT: getItem
  RT->>S: Montar ficha com preco, usos, museu e templo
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
  S-->>UI: Listas e faltas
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
  RT->>S: Aplicar D+N, estacao, estufa, rank e fazenda submarina
  S-->>UI: Viaveis e inviaveis com motivo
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
Decisão: cada nome do jogo tem id estável, texto em inglês e texto em pt-BR com status de confirmação.
Contexto: a busca aceita os dois idiomas, a tela segue o idioma escolhido e o pt-BR tem de ser o texto do jogo.
Alternativas: guardar só o nome em inglês e traduzir na UI; guardar só o nome do idioma atual.
Consequências: a UI não traduz. Nome sem confirmação cai para o inglês e mostra o aviso. Trocar idioma não troca o id gravado no estado pessoal.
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
Consequências: o aplicativo lê catálogo pronto. Divergência entre wikis fica registrada na ingestão. Nome em pt-BR sem texto do jogo fica não confirmado.
RF/RNF atendido: RNF-03, RNF-06, RNF-09.

## 9. Riscos Técnicos

| Risco | Severidade | Mitigação |
|---|---|---|
| Nome em pt-BR copiado de guia ou tradução literal | Alto | Status de confirmação; só texto do jogo marca `confirmed`; fallback visível |
| Wiki divergente em preço, utensílio ou oferta | Alto | Fonte por campo e validação de um conjunto pequeno antes de ampliar o catálogo |
| UI passar a calcular preço, receita ou calendário | Médio | Camadas com lint e testes de Service |
| `localStorage` limpo ou quota estourada | Médio | Exportação e importação; erro explícito; catálogo fora do estado pessoal |
| Catálogo grande deixar a busca lenta | Médio | Índice em memória com os dois nomes, montado na carga |
| Importação aceitar arquivo de outra versão e corromper marcações | Médio | `schemaVersion` obrigatória; arquivo inválido não grava |
| Texto do jogo em pt-BR incompleto | Alto | `unconfirmed` ou `game-shows-english`; o app não completa a tradução |

## 10. Configuração de Sensores Computacionais

Feedforward:
- [ ] TypeScript strict
- [ ] ESLint com regra de camada e mensagem de remediação
- [x] AGENTS.md apontando para `.catalog/`
- [ ] Catálogo com schema e versão

Feedback:
- [ ] Testes Vitest de preço, busca bilíngue, fallback de nome, classificação de receita, calendário `D+N` e importação inválida
- [ ] Teste de que a UI não importa Repository nem Service
- [ ] Teste de que exportação e importação preservam idioma e marcações
- [ ] Build de produção do Vite

## 11. Rastreabilidade RF → Componentes

| RF | Componentes |
|---|---|
| RF-01 | Service de busca, catálogo de termos, UI de busca |
| RF-02 | Service de preço, `item_price`, ficha |
| RF-03 | Service de usos, receitas, grupos e uso artesanal |
| RF-04 | Service de museu, `museum_mark` |
| RF-05 | Service de templo, `offering_mark` |
| RF-06 | Service de preferência, `item_preference` |
| RF-07 | Service de receita, UI de receita |
| RF-08 | Service de inventário e utensílio |
| RF-09 | Service de classificação de receita |
| RF-10 | Service de calendário, `player_state` |
| RF-11 | Service de plantio, `planting_fact` |
| RF-12 | Repository de estado pessoal |
| RF-13 | Repository de arquivo, validação de importação |
| RF-14 | Service de nome, `game_term`, idioma em `player_state` |

## 12. Pontos para a interface

A etapa de interface define telas, e não muda estes contratos, salvo se o fluxo visual exigir dado que o Runtime ainda não devolve:
- busca de item e de receita
- ficha do item
- inventário e utensílios
- listas de receita
- data e calendário
- museu e templo a partir da ficha
- seletor de idioma
- exportar, importar e limpar estado
- estados vazio, sem resultado, dado não informado, pt-BR não confirmado e erro de importação
