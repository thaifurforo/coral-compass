# Coral Compass — Interface

Status: aprovada. As tasks em [mvp/mvp.md](./mvp/mvp.md) foram aprovadas. A implementação começa por T-01 e T-02.

Entrada: [PRD.md](./PRD.md) e [architecture.md](./architecture.md), com a revisão do ícone do jogo já aprovada. Tokens e componentes estão em [design-system.md](./design-system.md).

Os mockups são referência visual do protótipo aprovado. Quando o protótipo mostra dado de exemplo, nome em inglês ainda não confirmado ou um controle só de demonstração, vale o texto deste documento e o PRD.

## 1. Identidade visual

Marca: Coral Compass. Subtítulo: Consulta de Coral Island.

Tom: consulta clara, acolhedora e ilustrada, próxima da identidade do jogo, sem imitar uma wiki.

Logo: o ícone enviado pela usuária, com coral ramificado e agulha de bússola. As cores originais foram mantidas, inclusive o degradê do coral, de cerca de `#fe7f68` a `#fb5e7a`. O fundo branco foi removido. A paleta da interface foi ajustada a essas cores. Tipografia: Trebuchet MS. O casco tem cinco abas; no celular elas permanecem na mesma faixa, com rótulo e ícone compactos.

### Assets

- Marca, fundo transparente: [assets/interface/logo-mark.png](./assets/interface/logo-mark.png)
- Marca com nome: [assets/interface/logo-full.png](./assets/interface/logo-full.png)
- Variante monocromática: [assets/interface/logo-mono.png](./assets/interface/logo-mono.png)
- Paleta: [assets/interface/moodboard.png](./assets/interface/moodboard.png)
- Cena ilustrada do cabeçalho: [assets/interface/concept-cena.png](./assets/interface/concept-cena.png)

A marca com nome foi rasterizada com uma sans disponível no ambiente de documentação. No produto, o nome usa Trebuchet MS.

Uso do logo:

- Cabeçalho: marca circular ao lado de “Coral Compass”.
- Ícone do aplicativo: a marca, sem o nome.
- Impressão ou fundo de uma cor: a variante monocromática.
- Não recolorir o coral, não achatar o degradê e não recolocar fundo branco.

## 2. Design system

Resumo. O detalhe está em [design-system.md](./design-system.md).

| Token | Valor | Uso |
|---|---|---|
| Cor primária | `#6be0da` | Turquesa do ícone e da cena |
| Cor de texto | `#325d5b` | Texto principal |
| Cor de marca em texto | `#b5475b` | Nome, aviso e aba ativa |
| Superfície | `#fffaf4` | Campo, painel e aba |
| Fundo | `#f4fcfb` | Página |
| Tipografia | Trebuchet MS | Marca, título e corpo |
| Espaçamento base | 8px | Ritmo interno |
| Raio | 12px em controle, 16px em bloco | Botão, campo, painel |

Componentes base: Button, MarkStateButton, Input, Select, Heading, Surface, aba, aviso e ícone do jogo.

## 3. Casco e navegação

O casco é fixo em todas as telas:

1. Cabeçalho com a marca, o seletor de idioma, o resumo da data, o botão Configurações e o botão Exportar.
2. Cena ilustrada.
3. Cinco abas, nesta ordem: Busca, Presentes, Receitas, Inventário e Calendário.
4. Conteúdo da tela.

No desktop, as cinco abas ficam em uma linha. No celular, as cinco abas ficam na mesma faixa, em grade de cinco colunas, com tipografia e ícone de aba reduzidos para caber sem quebrar a ordem acima.

Configurações abre um painel no lugar do conteúdo da aba, como Exportar abre o estado pessoal. Fechar Configurações ou Exportar devolve a última aba escolhida. Nesta release o painel Configurações mostra só a escolha de quais presentes exibir. O interruptor de leitura de save completa, no mesmo painel, fica para a release posterior de leitura de save.

O idioma padrão é pt-BR. O seletor troca para inglês e volta. Em inglês, sempre se mostra o nome original. Em pt-BR, usa-se o nome resolvido por `DisplayName.ptBrResolved`, incluindo nomes oficiais, editoriais aprovados e preservados segundo o contrato do domínio. Se não estiver resolvido, a tela mostra o original em inglês e o aviso “Texto em pt-BR não confirmado. A tela mostra o nome em inglês.” `DisplayName.ptBrConfirmed` indica somente texto oficial comprovado pelo jogo. `game-shows-english` mostra o mesmo nome inglês do jogo sem aviso.

O resumo da data mostra dia, estação e ano já gravados. Sem data, o resumo diz que a data ainda não foi informada.

Exportar, no cabeçalho, abre a tela de estado pessoal. Nessa tela, “Baixar cópia” gera o arquivo JSON. O arquivo não inclui catálogo nem ícones.

```mermaid
flowchart TD
  casco[Casco: marca, idioma, data, Configuracoes, Exportar]
  casco --> busca[Busca]
  casco --> presentes[Presentes]
  casco --> receitas[Receitas]
  casco --> inventario[Inventário]
  casco --> calendario[Calendário]
  casco --> configuracoes[Configuracoes]
  casco --> estado[Estado pessoal]
  busca --> ficha[Ficha do item]
  presentes --> ficha
  inventario --> ficha
  ficha --> receita[Ficha da receita]
  receitas --> receita
  receita --> ficha
  ficha --> busca
  ficha --> presentes
  ficha --> inventario
  receita --> receitas
```

## 4. Mapa de telas

| Tela | Objetivo | Entrada | Saída | Estados |
|---|---|---|---|---|
| Busca | Achar um item pelo nome, filtrar por tipo e grupo, ordenar e informar quantidade | Texto opcional a partir da primeira letra; selects Tipo, Grupo de ingrediente e Ordenar | Lista com ícone, nome, preferência quando houver, marca de museu quando couber e caixa de quantidade | Carregando catálogo, catálogo completo com campo vazio, sem resultado por nome, sem resultado por filtro, erro de catálogo |
| Presentes | Ver o que um NPC ama, gosta, não gosta e odeia | Select de NPC | Grupos por grau com itens do catálogo; item fora do estoque aparece esmaecido | Sem NPC escolhido, NPC inválido, escopo do save sem leitura, grupo vazio oculto |
| Configurações | Escolher quais presentes a consulta mostra | Radio entre wiki e save conhecido | Escopo gravado | Escopo padrão wiki; aviso ao escolher save nesta release |
| Ficha do item | Ver preço, usos, museu, templo, presentes de NPC, preferência e estoque | Item escolhido | Marcações pessoais, quantidade e abertura da receita | Carregando, item inexistente, dado não informado, pt-BR não confirmado, ícone ausente, quantidade inválida, aviso de save quando escopo save-known |
| Receitas | Buscar receita e ver prontidão | Texto de busca e inventário atual | Listas de prontas, quase prontas e bloqueadas | Vazio de busca, sem resultado, nenhuma receita pronta, carregando |
| Ficha da receita | Ver ingredientes, utensílio, máquina, desbloqueio, tempo, rendimento e estoque; em grupo de ingrediente, a lista dos itens do grupo | Receita escolhida | Fatos da receita, quantidade, abertura da ficha do item e lista do grupo aberta ou fechada | Receita inexistente, pt-BR não confirmado, ícone ausente, quantidade inválida, grupo sem item cadastrado |
| Inventário | Ver estoque filtrado e ordenado, registrar quantidade, utensílios, máquinas e Domínio | Quantidade, marcação, nível, busca e os mesmos selects da Busca | Estado pessoal gravado e abertura da ficha | Estoque vazio, lista do estoque, lista filtrada por nome, tipo ou grupo, sem resultado por filtro, quantidade inválida, nível inválido |
| Calendário | Informar data e ver plantios | Dia, estação, ano, rank e desbloqueios | Viáveis e inviáveis, com motivo | Data ausente, dia inválido, lista vazia de um dos blocos |
| Estado pessoal | Exportar, importar e limpar | Arquivo local | Cópia baixada ou estado restaurado | Erro de importação, confirmação de limpeza |

## 5. UX por tela

### Busca

Mockups: [assets/interface/mockup-busca.png](./assets/interface/mockup-busca.png) e [assets/interface/mockup-celular.png](./assets/interface/mockup-celular.png).

Hierarquia: título “Buscar item”, texto de apoio, regra do ícone, campo “Nome do item”, bloco com Tipo, Grupo de ingrediente e Ordenar, resultado.

Com o campo vazio, a lista mostra o catálogo completo antes de filtro e ordenação. A partir da primeira letra, filtra pelo nome em inglês e pelo nome em pt-BR do jogo, sem diferenciar maiúsculas nem acentos. O select Tipo traz “Todos”, os tipos publicados no catálogo (campo Type da wiki) em ordem alfabética no idioma da tela e “Sem tipo” para itens sem Type publicado. O select **Grupo de ingrediente** traz “Todos”, os grupos já publicados para receitas na mesma ordem e “Sem grupo” para itens sem membro de grupo publicado; esse filtro não exige ingestão nova. O select **Ordenar** traz seis critérios fixos na interface — A a Z, Z a A, quantidade crescente e decrescente e valor de venda crescente e decrescente — sem opções vindas do catálogo e sem sentinela. Busca, tipo, grupo e ordenação combinam na mesma lista e compartilham estado com o Inventário. Trocar de aba não zera os selects; reabrir o aplicativo devolve Todos, Todos e A a Z. A exportação pessoal não grava esses controles.

Cada linha mostra o ícone do jogo, o nome no idioma atual, a preferência e a marca de museu quando couber, e uma caixa de quantidade. Selecionar a linha abre a ficha. A ficha também mostra a quantidade em estoque e permite alterá-la. Em pt-BR, quando alguma opção dos selects de tipo ou de grupo ainda não tiver nome confirmado do jogo, a tela mostra o aviso de pt-BR não confirmado no bloco dos selects, como nos demais nomes do jogo. O select Ordenar não participa desse aviso.

Estados:

- Catálogo carregando: informa que o catálogo ainda não apareceu.
- Sem resultado pelo nome, com filtros em Todos: “Nenhum item com esse nome. Tente outro trecho.”
- Lista vazia com tipo ou grupo restrito, ou combinação que zera a lista: “Nenhum item corresponde aos filtros atuais.”
- Catálogo indisponível: a tela explica a falha e não inventa itens.

### Ficha do item

Mockup: [assets/interface/mockup-ficha.png](./assets/interface/mockup-ficha.png).

Hierarquia: voltar à origem, ícone do jogo, nome, avisos, estoque, preço, usos, museu, templo, presentes de NPC e preferência de vender ou manter.

A ficha mostra preço por qualidade quando o item tem qualidade, preço único quando não tem, e a condição de item que não pode ser vendido. O bloco de inventário mostra a quantidade atual e o campo para alterá-la, inclusive para zero. Os blocos "Produção na cozinha" / "Cooking production", "Processamento" / "Processing" e "Criação" / "Crafting" aparecem apenas quando receitas do tipo correspondente produzem o item individual. Cada método apresenta seus ingredientes, quantidades, grupos e alternativas, com nomes e ícones disponíveis no catálogo, e o utensílio ou máquina quando aplicável e disponível; não há linha vazia de equipamento. Métodos distintos permanecem nos blocos dos respectivos tipos, sem misturar seus insumos ou equipamentos. Há um único acesso de produção por destino, mesmo quando vários tipos o produzem; os demais blocos indicam que a ficha de receita é a mesma. O acesso abre a ficha de receita existente e voltar retorna à ficha do item. Produtos homônimos permanecem separados por ID.

"Usos" / "Uses" é um único bloco para receitas que recebem o item como ingrediente, diretamente ou por grupo, com acesso à ficha de receita. Quando ambas as relações existem para um mesmo destino, a linha identifica a relação direta e a relação por grupo. Fatos artesanais sem receita permanecem ali como informação, sem link fabricado; fatos já cobertos por receita não geram uma segunda linha. Quando não há receitas nem fatos, o bloco informa o estado vazio. Produção e Usos usam superfície neutra: não comunicam prontidão, posse de equipamento ou suficiência de estoque. A prontidão da aba Receitas continua independente. A ficha da receita mantém o caminho para o item produzido. Museu e templo têm marcação independente: marcar doação no museu não conclui oferta de templo, e marcar oferta não altera a doação no museu.

No bloco **Museu**, quando o item é doável, um **botão de marcação** (`MarkStateButton`) alterna o estado. Pendente: ícone X, fundo vermelho suave (`--mark-pending-bg`) e o texto “Marcar como doado” (em inglês, “Mark as donated”). Concluído: ícone check, fundo verde suave (`--mark-complete-bg`) e o texto “Desmarcar doação” (“Unmark donation”). Item não doável mostra só o texto informativo, sem botão.

No bloco **Templo**, cada oferta publicada para o item tem a mesma variante de botão. Pendente: X, vermelho suave e “Marcar oferta” (“Mark offering”). Concluído: check, verde suave e “Desmarcar oferta” (“Unmark offering”). Ícone e rótulo aparecem juntos no botão. As cores são claras e semitransparentes, sem verde ou vermelho saturado de alerta; texto e ícone usam a cor principal (`--ink`) e mantêm contraste legível (pelo menos 4,5:1) sobre o fundo suave. Os tokens e o componente estão em [design-system.md](./design-system.md).

O bloco **Presentes de NPC** lista cada NPC publicado para aquele item e o grau (ama, gosta, não gosta ou odeia), conforme o escopo em Configurações. Grau neutro ou não publicado não aparece. Com escopo “Só presentes conhecidos do save” nesta release, o bloco mostra o aviso aprovado de que a leitura de save ainda não está nesta versão e não inventa conhecimento. Preferência: vender, manter ou sem preferência. O voltar devolve Busca, Presentes ou Inventário, conforme a origem.

O mockup usa Turnip e Fish soup como exemplo do protótipo. A ficha real cobre o catálogo do MVP. Dado que a fonte não informa aparece como “não informado na fonte”.

### Receitas

Mockup da lista: [assets/interface/mockup-receitas.png](./assets/interface/mockup-receitas.png).

A tela tem busca por nome, a regra do ícone e três blocos: Prontas, Quase prontas e Bloqueadas. Quase pronta mostra o que falta. Bloqueada permanece visível, sem esconder o nome.

Sem receita pronta: “Nenhuma receita pronta com o inventário atual.” Busca de receita sem resultado mostra estado vazio.

O mockup da lista é um recorte do protótipo e pode mostrar só o bloco com exemplo. A implementação mostra os três blocos e o que falta, conforme o RF-09.

### Ficha da receita

Mockup: [assets/interface/mockup-receita.png](./assets/interface/mockup-receita.png).

Mostra ícone do jogo, nome, tipo, rendimento, ingredientes com quantidade e, se for cozinha, o utensílio. Receita do menu Criação mostra o desbloqueio. Receita de processamento mostra a máquina e o tempo, quando a fonte tiver. Grupo genérico aparece como grupo: o nome é um botão que abre e fecha, na própria ficha, a lista dos itens do grupo, com ícone, nome, estoque e link para a ficha de cada item. Grupo sem item cadastrado mostra "Nenhum item cadastrado neste grupo.". Voltar da ficha de um item devolve à ficha da receita com a lista ainda aberta. Busca, Receitas, Inventário e Presentes abrem as fichas numa pilha: item ou receita, sem limite de profundidade. Voltar tira só a ficha do topo. Cada receita da pilha guarda a linha do ingrediente com a lista aberta, uma por receita. Assim, duas linhas do mesmo grupo, como as duas de Qualquer Fruta na Torta de frutas, abrem listas separadas. A mesma receita reaberta por Usos começa com a lista fechada. O rótulo de voltar segue a ficha de baixo: "Voltar à receita", "Voltar à ficha" ou o rótulo da tela na raiz. Alternativa explícita aparece como alternativa. O ícone da receita, de cada ingrediente, do utensílio e da máquina vem do catálogo.

Cada ingrediente específico mostra a quantidade em estoque, permite alterá-la e abre a ficha desse item. Grupo genérico mostra o estoque somado dos membros e não edita um item único. O item produzido mostra a quantidade em estoque, permite alterá-la e abre a ficha desse item. Alternativa explícita trata cada opção como item.

A nota do mockup sobre conferir só Turnip e Pot é limite do protótipo. A prontidão real usa o inventário, os utensílios, as máquinas e os níveis de Domínio gravados.

### Inventário

Mockup: [assets/interface/mockup-inventario.png](./assets/interface/mockup-inventario.png).

A tela tem busca pelo nome do item e o mesmo bloco de selects da Busca — Tipo com Todos, tipos publicados e Sem tipo; Grupo com Todos, grupos publicados e Sem grupo; Ordenar com as seis ordens fixas —, com estado compartilhado. Com o campo vazio, lista só os itens com quantidade maior que zero; em seguida aplicam-se filtro e ordenação só a essa lista de itens. A partir da primeira letra, filtra essa lista pelo nome em inglês e pelo nome em pt-BR do jogo, sem diferenciar maiúsculas nem acentos. Estoque vazio com filtros em Todos: “Nenhum item no inventário. Informe a quantidade na Busca.” Busca sem resultado na lista em estoque: “Nenhum item com esse nome. Tente outro trecho.” Lista vazia só por tipo ou grupo: “Nenhum item corresponde aos filtros atuais.” Utensílios, máquinas e Domínio aparecem abaixo, em listas próprias; não entram no filtro de nome do estoque e não seguem a ordenação escolhida para itens.

Cada item listado tem ícone, nome e campo de quantidade inteira maior ou igual a zero. Ícone e nome abrem a ficha do item. A quantidade não separa qualidade. Utensílios e máquinas aparecem como botões com ícone do jogo e nome no idioma atual. Os oito Domínios aparecem com o nome do jogo e um campo de nível de 0 a 10, ou vazio quando o nível ainda não foi informado. Em pt-BR, o nome do utensílio, da máquina e do Domínio é o texto do jogo.

O mockup mostra só dois itens e três utensílios de exemplo, sem os selects de filtro e ordenação. A tela real cobre o estoque atual com filtro e ordenação, os nove utensílios validados, as máquinas publicadas e os oito Domínios. Item fora do estoque se adiciona pela aba Busca.

### Presentes

Hierarquia: título “Presentes” (em inglês, “Gifts”), texto de apoio aprovado, select “NPC”, grupos por grau.

Texto de apoio em pt-BR: “Escolha um NPC para ver o que ele ama, gosta, não gosta e odeia.” Em inglês: “Choose an NPC to see what they love, like, dislike, and hate.”

Sem NPC escolhido, a tela mostra só o título, o apoio e o select. Depois da escolha, aparecem blocos por grau publicado, cada um com nome do grau no idioma atual e lista de itens do catálogo. Grupo sem item fica oculto. Cada item é um botão com ícone e nome; abre a ficha do item. O voltar da ficha devolve Presentes.

Item com quantidade maior que zero no inventário aparece em cor plena, com opacidade total. Item com quantidade zero ou ausente aparece em escala de cinza com opacidade reduzida, sem esconder o nome.

Com escopo “Todos os presentes da wiki” em Configurações, a lista segue o catálogo publicado. Com escopo “Só presentes conhecidos do save”, nesta release a tela mostra o aviso: “Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão.” (em inglês, o par aprovado correspondente). A lista de presentes fica vazia até existir leitura de save na release posterior.

NPC fora do catálogo mostra erro e não inventa lista.

### Configurações

Painel acionado pelo cabeçalho, com título Configurações (Settings em inglês) e botão para voltar às abas.

Nesta release o painel contém só o fieldset **Presentes mostrados** / **Gifts shown**, com duas opções de rádio:

| Uso | pt-BR | English |
|---|---|---|
| Todos da wiki | Todos os presentes da wiki | All wiki gifts |
| Só do save | Só presentes conhecidos do save | Only gifts known from the save |

O padrão ao abrir é todos os presentes da wiki. A escolha persiste no estado pessoal, entra na exportação e sobrevive a recarregar. Limpar estado devolve todos os presentes da wiki.

Não há nesta release interruptor de leitura de save, botão Sincronizar nem escolha de arquivo de save. Esses controles entram na release própria de leitura de save (PM-05), no mesmo painel, sem remover a escolha de presentes.

### Calendário

Mockup: [assets/interface/mockup-calendario.png](./assets/interface/mockup-calendario.png).

Campos: dia, estação, ano, Classificação da Cidade, estufa liberada e fazenda subaquática liberada. Em inglês, os rótulos correspondentes são “Town Rank” e “Ocean farm unlocked”. Nome de estação e nível da classificação seguem o idioma. Dia fora de 1 a 28 mostra “Dia precisa ser um inteiro de 1 a 28.” e o último valor válido permanece.

A lista separa “Ainda pode plantar” e “Não amadurece a tempo”. Cada linha mostra os fatos do RF-11 e o motivo em texto. Os preços por qualidade seguem a ficha: valores informados e calculados têm o mesmo formato, e, sem base para cálculo, o preço ausente aparece como “não informado na fonte”. O aviso de semente bloqueada aparece uma vez, em destaque no cartão, com texto no idioma atual acessível a leitores de tela. A lista não ordena por lucro. Sem data válida, o calendário pede a data e não lista plantio.

O mockup usa as linhas de exemplo do PRD. A implementação lista as culturas do catálogo, com ícone do jogo.

### Estado pessoal

Mockup: [assets/interface/mockup-estado.png](./assets/interface/mockup-estado.png).

Texto: o arquivo fica só neste navegador. Nada é enviado.

Ações reais:

- Baixar cópia
- Escolher arquivo para importar
- Limpar estado, com confirmação

Arquivo inválido: “Arquivo inválido. O estado atual foi mantido.” O botão “Mostrar erro de importação” existe só no protótipo e não entra no produto.

### Voltar da ficha

Busca, Receitas, Inventário e Presentes abrem as fichas numa pilha. Voltar tira só a ficha do topo e leva a tela de volta ao ponto em que a pessoa estava. Ao abrir uma ficha, a tela sobe ao topo dela e o foco vai para o título da ficha. Ao voltar, a rolagem volta à posição guardada na origem (a lista da tela ou a ficha de baixo) e o foco vai para o controle que abriu a ficha: linha da lista, nome, uso ou presente. Se o controle tiver sumido, o foco vai para o título da ficha de baixo ou da tela. Se o destino do foco ficar fora da área visível, por exemplo após mudar a ordem da lista, a tela rola só o necessário para mostrá-lo.

Alterar o estoque, abrir um grupo, trocar o idioma ou trocar de aba não dispara a restauração de foco e rolagem da pilha. Enter confirma a quantidade sem tirar o foco do campo. Se o botão de diminuir estiver focado e zerar o estoque, o foco vai para o botão de aumentar da mesma linha, sem rolar. Se zerar o estoque na lista do Inventário remover a linha que tinha o foco, o foco vai para o controle equivalente da linha seguinte, da anterior ou para o título se a lista ficar vazia. A tela só rola se esse destino estiver fora da área visível, e só o necessário para mostrá-lo. A regra vale em desktop e em 360 px, com teclado ou clique.

A troca de idioma mantém a busca, a ficha aberta em Receitas, a lista de ingredientes expandida e o aviso de quantidade, com os textos no novo idioma.

## 6. Estados comuns

| Estado | Onde aparece | Texto ou comportamento |
|---|---|---|
| Carregando catálogo | Abertura | A tela informa que o catálogo está carregando e não mostra lista inventada |
| Catálogo ausente ou inválido | Abertura | A tela explica a falha |
| Vazio inicial | Receitas | Pede o nome antes de listar |
| Sem resultado | Busca, receitas e inventário | Diz que não há resultado pelo nome e não abre outra ficha |
| Presente pendente de save | Ficha e Presentes com escopo save-known | Aviso aprovado de que a leitura de save ainda não está nesta versão; não mostra fato da wiki como se viesse do save |
| Sem presente publicado | Ficha do item | Texto de lista vazia no bloco de presentes, sem inventar NPC |
| Sem resultado por filtro | Busca e inventário | “Nenhum item corresponde aos filtros atuais.” quando tipo ou grupo restringe a lista a vazio |
| Dado não informado | Ficha, receita, calendário | “não informado na fonte” |
| pt-BR não confirmado | Qualquer nome do jogo | Mostra o inglês e o aviso |
| Ícone ausente | Qualquer ícone do jogo | Mostra o nome e avisa que o ícone não está no catálogo |
| Erro de data | Calendário | Recusa o valor e mantém o último válido |
| Erro de importação | Estado pessoal | Mantém o estado atual |
| Nenhuma receita pronta | Receitas | Informa que o inventário atual não completa receita |

Carregamento do catálogo é local e curto. Mesmo assim, a abertura não pode parecer uma lista vazia sem explicação.

## 7. Acessibilidade

- Texto principal e texto de apoio passam de 4,5:1 sobre o fundo e sobre a superfície.
- Coral claro do logo não é usado como texto.
- Todo campo tem rótulo visível.
- Aba ativa usa `aria-current="page"`.
- Ícone do jogo tem texto alternativo com o nome exibido. Ícone só decorativo fica oculto para leitor de tela.
- Erro que surge depois de uma ação usa `role="alert"`, para o leitor de tela anunciar a mudança.
- Foco visível em campo, botão, aba e resultado.
- A ordem do teclado segue cabeçalho, abas e conteúdo.
- A interface funciona em desktop e celular, com cinco abas na faixa de navegação.
- Não há animação necessária. Movimento futuro respeita redução de movimento.

## 8. Idioma na interface

Textos de botão, estado, mensagem e rótulo acessível acompanham o idioma. Erro de gravação e de carga do catálogo é escolhido pelo código do erro, não pela mensagem interna. A interface não traduz nomes do jogo. O catálogo resolve os nomes conforme domínio: o jogo local precede a wiki oficial, e só demonstração do jogo comprova texto localizado. Quando faltar comprovação, a coleta usa lote manual com sugestões e campo livre ou pede imagem. Nunca usa ilustração representativa. A Fandom só confere divergência. Nomes editoriais aprovados e preservados aparecem apenas com a referência registrada exigida pelo contrato.

O aviso de falha de gravação aparece uma vez, permanece no topo da janela durante a rolagem e é anunciado a cada nova falha. Em janelas pequenas ou com zoom, o aviso tem altura limitada e pode ser rolado pelo teclado para ler a mensagem inteira. A validação de quantidade continua junto ao campo.

## 9. Gate de arquitetura

| Impacto | Sim ou não | Detalhe |
|---|---|---|
| Contratos de API ou payloads | Sim | A US-07 acrescenta `setMachineOwned`, `setMasteryLevel`, `listMachines` e `listMasteries`. A US-08 fecha `listInventory` com `query` e faz `getItem` e `getRecipe` devolverem quantidade em estoque. A US-10 acrescenta `listControls` em `searchItems` e `listInventory`, `getItemListControls`, `setItemListControls`, `listItemTypeFilterOptions` e `listIngredientGroupFilterOptions`. A US-11 acrescenta `listGiftNpcs`, `getNpcGifts`, `getGiftScope` e `setGiftScope`, e estende `getItem` com presentes de NPC e aviso de save. A UI continua chamando só o Runtime |
| Rotas, deep links ou navegação | Sim | O casco passa a cinco abas (Presentes depois de Busca) e a um painel Configurações no cabeçalho. Voltar da ficha respeita Presentes. Ainda sem deep link nem rota URL |
| Estado cliente vs servidor | Não | Continua sem servidor. Estado pessoal no navegador. Catálogo versionado com o aplicativo |
| Auth, permissões ou fluxo multi-step | Não | Sem conta |
| Boundaries UI, Runtime, SSR ou CSR | Não | A UI continua chamando só o Runtime |
| Novo módulo ou pacote de UI compartilhada | Não | O design system é documentação e componentes da própria UI |

O gate da US-08 altera contrato de consulta: busca no inventário e quantidade nas fichas. A US-10 acrescenta os selects Tipo, Grupo de ingrediente e Ordenar em Busca e Inventário, sem mudar rotas nem persistir filtro no export. A US-11 acrescenta a aba Presentes, o bloco de presentes na ficha, Configurações só com escopo de presentes e textos aprovados; a leitura de save com interruptor fica documentada para release posterior. A UI continua sem regra de domínio. Tipografia, logo e paleta não mudam; a faixa de abas passa a cinco itens.

## 10. Fora desta interface

- Recomendação de plantio, lucro e ranking
- Conta e sincronização entre aparelhos
- Leitura de save com interruptor, sincronização periódica e preenchimento de inventário (release própria PM-05; nesta release só o escopo de presentes e o aviso quando o save ainda não é lido)
- Busca de ícone na wiki durante o uso
- Tela fora do PRD
- Demais iniciativas do [roadmap](./roadmap.md)

## 11. Próximo passo

A interface foi aprovada. As tasks foram aprovadas. A implementação começa por T-01 e T-02.
