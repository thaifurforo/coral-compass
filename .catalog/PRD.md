# PRD — Coral Compass

## 1. Visão Geral

### Nome do produto
Coral Compass

### Objetivo principal
Criar um aplicativo web de consulta para Coral Island. O MVP é uma base de dados de itens: a jogadora busca um item e vê preço de venda por qualidade, usos em cozinha, no menu Criação e no processamento em máquina, se o item pode ser doado no museu, se entra em oferta do templo, a preferência pessoal de vender ou manter e o que já foi marcado. O mesmo aplicativo consulta receitas, cruza receitas com inventário, utensílios, máquinas possuídas e nível de Domínio, e usa dia, estação e ano para listar o que ainda pode ser plantado, com fatos de crescimento e preço.

### Problema
Consultar um item em Coral Island exige abrir várias páginas da wiki. Preço por qualidade, receitas, museu e templo ficam espalhados. A wiki também não guarda o que já foi doado, o inventário, os utensílios, as máquinas, o nível de Domínio nem a preferência pessoal de vender ou manter. Quem joga em pt-BR ainda precisa ligar o nome da wiki em inglês ao nome que o jogo mostra.

### Por que resolver agora
- A jogadora já usa wiki e memória durante a partida e perde tempo repetindo a mesma consulta.
- Museu e templo pedem controle persistente: um item do museu entra uma vez, e uma oferta do templo pede vários itens.
- O projeto de referência, FOM Oracle, mostrou que um assistente completo de decisão é maior do que o necessário neste primeiro passo. Coral Compass começa pelo catálogo.

### Quem perde sem isso
- Quem precisa decidir, no meio da partida, se vende, guarda, cozinha, doa ou oferece um item.
- Quem está completando museu e templo e não quer doar de novo o que já entregou.
- Quem quer saber se uma receita já pode ser feita, ou se falta pouco, inclusive craft do menu Criação ainda bloqueado pelo Domínio e processamento que pede máquina.
- Quem planta no fim da estação e corre o risco de a cultura morrer antes da primeira colheita.
- Quem joga em pt-BR e precisa achar o que o jogo mostra pelo nome do jogo, inclusive item, utensílio, máquina e Domínio, e não pelo nome da wiki em inglês.

### Posicionamento do produto
O MVP é um catálogo consultável com estado pessoal persistido. Ele não lê save, não recomenda a ação do dia e não escolhe a cultura mais lucrativa. Essa camada de decisão fica para a fase 2.

## 2. Escopo

### In
- Aplicativo web, usável em desktop e celular.
- Busca de item por nome, inclusive busca parcial, no nome em inglês e no nome em pt-BR do jogo. Com o campo vazio, a aba Busca lista o catálogo completo e mostra caixa de quantidade por item.
- Seleção de idioma do aplicativo, com padrão pt-BR. Todo nome que o jogo mostra segue o idioma escolhido, não só o nome do item: receita, utensílio de cozinha, oferta, altar, grupo de ingrediente, qualidade, estação, Classificação da Cidade, máquina, Domínio, local e demais termos do jogo. Em pt-BR, o texto é o do jogo. Em inglês, é o nome original. No jogo, o menu de fabricação aparece como Criação, e o progresso que libera craft aparece como Domínio.
- Ficha do item com preço de venda em Basic, Bronze, Silver, Gold e Osmium, quando a qualidade se aplica, ou indicação de que o item não tem qualidade ou não pode ser vendido.
- Usos do item em receitas de cozinha, do menu Criação e de processamento em máquina, com caminho até a receita.
- Usos artesanais como fato no bloco Usos, por exemplo Turnip virar picles no Mason jar, derivados da mesma fonte da receita de processamento, sem planejador de máquinas.
- Museu: informar se o item pode ser doado e permitir marcar ou desmarcar “já doei”.
- Templo, o Lake Temple: informar em quais ofertas o item entra, a quantidade pedida e a exigência de qualidade quando houver, e permitir marcar ou desmarcar a oferta como concluída.
- Preferência pessoal vender, manter ou sem preferência, editável a qualquer momento e visível na ficha e na busca.
- Busca de receita de cozinha, do menu Criação ou de processamento, com ingredientes, quantidades, utensílio de cozinha quando for cozinha, máquina quando for processamento, rendimento, desbloqueio do menu Criação e tempo de processamento quando a fonte tiver.
- Inventário manual com quantidade por item, sem separar qualidade. A aba Inventário lista só itens com quantidade maior que zero e oferece busca pelo nome nessa lista.
- Vínculo entre inventário, ficha do item e ficha da receita: o inventário abre a ficha do item, e as fichas mostram e permitem editar a quantidade em estoque.
- Marcação de quais utensílios de cozinha a jogadora já possui.
- Marcação de quais máquinas a jogadora já possui.
- Registro do nível de cada Domínio: Farming, Ranching, Foraging, Mining, Diving, Catching, Fishing e Combat. Em pt-BR, o jogo mostra Agricultura, Pecuária, Coleta, Mineração, Mergulho, Captura, Pesca e Combate.
- Listas de receitas prontas, quase prontas e bloqueadas.
- Registro de dia, estação, ano, Classificação da Cidade, estufa liberada e fazenda subaquática liberada.
- Calendário de plantio com fatos: dias de crescimento, rebrota, estações, preço base e preço por qualidade, e se a primeira colheita ainda cabe na janela.
- Persistência no navegador, entre sessões, de doações, ofertas, preferências, inventário, utensílios, máquinas, níveis de Domínio, data, desbloqueios informados e idioma escolhido.
- Exportação e importação desse estado em arquivo local.

### Out
- Leitura ou alteração de save.
- Ranking de lucro, lucro por dia, escolha da melhor cultura, fertilizante, corvos e cultura gigante.
- Presentes de NPC, missões, animais e combate como sistemas próprios.
- Rastrear o que cada máquina está processando agora.
- Catálogo de roupa, móvel, recado e cosmético, salvo quando a receita publicada pedir esse item como ingrediente ou produto.
- Conta online, sincronização entre aparelhos e leitura automática da wiki durante o uso.
- Preço com a habilidade Crop Price. O MVP mostra o preço sem essa habilidade.
- Inventário separado por qualidade.
- Motor de decisão no estilo FOM Oracle.
- Tradução literal ou inventada de nome do jogo. O texto em pt-BR só entra quando for o que o jogo mostra, para qualquer nome do jogo.
- Planilha como forma do produto.

### Cobertura do catálogo no MVP
Entram no catálogo os itens de consulta e crafting: os que tenham pelo menos um destes dados: preço de venda, uso em receita de cozinha, uso em receita do menu Criação, uso em receita de processamento, uso artesanal, doação de museu, oferta de templo ou plantio. Também entram recurso, minério, barra, espólio, kelp, máquina e produto de máquina usados nessa consulta, mesmo quando o preço ainda não estiver na fonte. Item sem nenhum desses dados pode ficar de fora, e a ausência deve ser explícita na documentação do catálogo. Roupa, móvel, recado e cosmético ficam de fora, salvo quando uma receita publicada os pedir como ingrediente ou produto.

O catálogo cobre culturas de terra, plantas frutíferas, árvores frutíferas, culturas oceânicas, itens doáveis no museu e itens pedidos pelas ofertas do Lake Temple, inclusive ofertas de Guardian.

Todo termo que o jogo nomeia e que o aplicativo mostra guarda o nome original em inglês e o nome em pt-BR como aparece no jogo. Isso inclui item, receita, utensílio de cozinha, oferta, altar, grupo de ingrediente, qualidade, estação, Classificação da Cidade, máquina, Domínio e local do jogo. Guia comunitário, wiki em português e tradução literal não substituem o texto do jogo.

## 3. Personas

### Persona 1 — Jogadora em partida
Consulta o aplicativo no segundo monitor ou no celular enquanto joga.

**Motivações**
- Saber rápido o que fazer com um item.
- Ver preço, receita, museu e templo no mesmo lugar.
- Ver e buscar qualquer nome do jogo, inclusive utensílio de cozinha, como o jogo mostra em pt-BR.

**Frustrações**
- Várias páginas da wiki para uma única dúvida.
- Esquecer se o item já foi doado.

### Persona 2 — Completionist de museu e templo
Usa as marcações para ver o que ainda falta.

**Motivações**
- Não doar de novo um item de museu já entregue.
- Saber quais ofertas do templo ainda estão abertas e quais itens elas pedem.

**Frustrações**
- Controle manual em papel ou planilha.
- Oferta que pede quantidade ou qualidade específica.

### Persona 3 — Sessão curta de plantio
Abre o aplicativo, atualiza o dia e vê o que ainda pode plantar.

**Motivações**
- Não plantar cultura que não amadurece antes da virada da estação.
- Ver tempo de crescimento, rebrota e preço sem calcular na mão.

**Frustrações**
- Estação de 28 dias.
- Cultura de uma estação plantada tarde demais.

### Fora do MVP
A persona que quer recomendação do melhor plantio ou da melhor ação do dia fica para a fase 2.

## 4. Requisitos Funcionais

### RF-01 — Buscar item
O sistema deve permitir buscar um item pelo nome, inclusive por trecho do nome, e abrir a ficha desse item. A busca aceita o nome original em inglês e o nome em pt-BR do jogo, qualquer que seja o idioma selecionado.

**Critérios de aceite**
- [ ] CA-01: a busca pelo nome completo em inglês, como Turnip, retorna esse item.
- [ ] CA-02: a busca por um trecho do nome em inglês ou do nome em pt-BR do jogo retorna os itens cujo nome contém esse trecho, sem diferenciar maiúsculas de minúsculas nem acentos.
- [ ] CA-83: a busca pelo nome completo em pt-BR do jogo retorna o mesmo item que a busca pelo nome em inglês.
- [ ] CA-03: uma busca sem resultado mostra estado vazio e não abre ficha de outro item.
- [ ] CA-04: selecionar um resultado abre a ficha do item escolhido.
- [ ] CA-104: na aba Busca, com o campo de busca vazio, a lista mostra o catálogo completo. Com texto, filtra pelo nome em inglês ou pelo nome em pt-BR do jogo, sem diferenciar maiúsculas nem acentos, a partir da primeira letra. Cada linha mostra a caixa de quantidade.
- [ ] CA-100: a ficha do item mostra a quantidade em estoque e permite alterá-la, inclusive para zero.

### RF-02 — Mostrar preço de venda por qualidade
O sistema deve mostrar o preço de venda do item em cada qualidade aplicável.

**Critérios de aceite**
- [ ] CA-05: item com qualidade mostra os preços de Basic, Bronze, Silver, Gold e Osmium. O nome exibido de cada qualidade segue o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.
- [ ] CA-06: quando a fonte informa preço próprio por qualidade, a ficha usa esse preço e não só o multiplicador.
- [ ] CA-07: quando a fonte só informa o preço Basic, a ficha calcula Bronze com 1,15, Silver com 1,30, Gold com 1,50 e Osmium com 2,00, e arredonda o resultado para o inteiro mais próximo. Metade arredonda para cima. Exemplo: Basic 50 vira 58, 65, 75 e 100.
- [ ] CA-08: item sem qualidade mostra o preço único, quando existir.
- [ ] CA-09: item que não pode ser vendido mostra essa condição e não inventa preço.
- [ ] CA-10: a ficha não aplica o bônus da habilidade Crop Price.

### RF-03 — Listar usos do item em receitas
O sistema deve listar as receitas de cozinha, do menu Criação e de processamento que usam o item, inclusive quando a receita pede um grupo genérico ao qual o item pertence.

**Critérios de aceite**
- [ ] CA-11: a ficha lista cada receita de cozinha que pede o item pelo nome.
- [ ] CA-12: a ficha lista cada receita do menu Criação e cada receita de processamento que pede o item pelo nome.
- [ ] CA-13: se a receita pede um grupo, como Any fish ou Any vegetable, a ficha de um item desse grupo mostra essa receita. O nome do grupo e da receita segue o idioma escolhido.
- [ ] CA-14: cada uso leva à receita correspondente.
- [ ] CA-15: item sem uso em cozinha, no menu Criação ou em processamento informa que não entra nessas receitas.
- [ ] CA-16: Usos também preserva o uso artesanal conhecido, com produto e máquina, quando a fonte tiver esse dado. Quando houver receita correspondente, o fato aparece no acesso à receita, sem duplicação; sem receita, permanece como fato, sem link inventado. O estado de fonte não informada continua distinguível de uma lista comprovadamente vazia. O nome do produto e da máquina segue o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.

**Produção na ficha — issue 216:** para receitas que produzem o item individual, a ficha apresenta os métodos por tipo: Produção na cozinha, Processamento e Criação. Cada método preserva ingredientes, quantidades, grupos e alternativas, além de utensílio ou máquina quando aplicável e disponível. O acesso à receita existente não é repetido para o mesmo destino e permite voltar à ficha do item. Não há bloco para tipo sem receita. Produção e Usos usam superfície neutra e não indicam prontidão, posse ou estoque; a prontidão da aba Receitas permanece inalterada.

### RF-04 — Informar e marcar doação no museu
O sistema deve informar se o item pode ser doado no museu e permitir marcar ou desmarcar essa doação.

**Critérios de aceite**
- [ ] CA-17: item doável no museu mostra que pode ser doado. No MVP, isso vale para artefato, fóssil, gema, inseto, peixe e criatura oceânica.
- [ ] CA-18: item que não é doável no museu, como uma cultura comum, mostra que não pode ser doado.
- [ ] CA-19: a jogadora consegue marcar o item doável como já doado.
- [ ] CA-20: a jogadora consegue desmarcar a doação.
- [ ] CA-21: a marcação continua depois de fechar e reabrir o aplicativo no mesmo navegador.
- [ ] CA-22: a busca consegue mostrar se o item doável já foi marcado como doado.

### RF-05 — Informar e marcar ofertas do templo
O sistema deve informar em quais ofertas do Lake Temple o item entra e permitir marcar ou desmarcar cada oferta como concluída.

**Critérios de aceite**
- [ ] CA-23: a ficha lista cada oferta que pede o item, com altar, nome da oferta e quantidade pedida. Altar e oferta seguem o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.
- [ ] CA-24: quando a oferta exige qualidade, como Osmium, a ficha mostra essa exigência. O nome da qualidade segue o idioma escolhido.
- [ ] CA-25: item que não entra em oferta do templo informa essa condição.
- [ ] CA-26: a jogadora consegue marcar uma oferta como concluída.
- [ ] CA-27: a jogadora consegue desmarcar a oferta.
- [ ] CA-28: a marcação da oferta continua depois de fechar e reabrir o aplicativo no mesmo navegador.
- [ ] CA-29: marcar a oferta não marca automaticamente o item como doado no museu, e marcar o museu não conclui a oferta.

### RF-06 — Guardar preferência de vender ou manter
O sistema deve permitir definir, alterar e limpar a preferência pessoal de vender ou manter, e mostrar essa preferência na ficha e na busca.

**Critérios de aceite**
- [ ] CA-30: a ficha permite escolher vender, manter ou sem preferência.
- [ ] CA-31: a preferência pode ser alterada depois da primeira escolha.
- [ ] CA-32: a preferência aparece na ficha do item.
- [ ] CA-33: o resultado da busca mostra a preferência quando ela não está vazia.
- [ ] CA-34: a preferência continua depois de fechar e reabrir o aplicativo no mesmo navegador.

### RF-07 — Buscar receita
O sistema deve permitir buscar uma receita de cozinha, do menu Criação ou de processamento e mostrar ingredientes, quantidades, utensílio quando for cozinha, máquina quando for processamento, quantidade produzida, desbloqueio do menu Criação e tempo quando a fonte tiver.

**Critérios de aceite**
- [ ] CA-35: a busca por nome completo ou parcial, em inglês ou no nome em pt-BR do jogo, encontra a receita.
- [ ] CA-36: a receita de cozinha mostra cada ingrediente, a quantidade, o utensílio e a quantidade produzida. Ingrediente e utensílio usam o nome do idioma escolhido.
- [ ] CA-37: ingrediente genérico aparece como grupo, por exemplo Any vegetable, e não como um item inventado. O nome do grupo segue o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.
- [ ] CA-38: alternativa explícita da fonte, como Shrimp ou Crab, aparece como alternativa.
- [ ] CA-39: a receita do menu Criação mostra ingredientes, quantidades, quantidade produzida e o requisito de desbloqueio. Quando o desbloqueio for nível de Domínio, a ficha mostra o Domínio e o nível. O nome do Domínio segue o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.
- [ ] CA-40: busca de receita sem resultado mostra estado vazio.
- [ ] CA-93: a receita de processamento mostra ingredientes, quantidades, a máquina, a quantidade produzida e o tempo, quando a fonte informar o tempo. Máquina e tempo ausente na fonte aparecem como não informado, sem valor inventado.
- [ ] CA-101: a ficha da receita mostra a quantidade em estoque de cada ingrediente específico e do item produzido, e permite alterar essas quantidades.
- [ ] CA-102: ingrediente de grupo, como Any fish, mostra o estoque somado dos membros e não oferece edição de um item único.
- [ ] CA-103: na ficha da receita, o ingrediente específico e o item produzido abrem a ficha do item correspondente.

### RF-08 — Registrar inventário, utensílios, máquinas e Domínio
O sistema deve permitir registrar a quantidade em estoque de cada item, buscar o item pelo nome no inventário, quais utensílios de cozinha e quais máquinas a jogadora já possui, e o nível de cada Domínio.

**Critérios de aceite**
- [ ] CA-41: a jogadora informa uma quantidade inteira maior ou igual a zero para um item do catálogo.
- [ ] CA-42: quantidade zero significa que o item não está em estoque.
- [ ] CA-43: o inventário do MVP guarda uma quantidade por item, sem separar qualidade.
- [ ] CA-44: a jogadora marca e desmarca cada utensílio de cozinha como possuído.
- [ ] CA-45: a lista de utensílios do MVP é a lista validada na ingestão do catálogo. A lista de partida tem 9 utensílios, identificados em inglês por Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan. Com pt-BR selecionado, cada utensílio aparece com o nome do jogo, não com tradução literal e não com o nome em inglês, salvo quando o próprio jogo ainda mostrar o inglês. Iron Skewer, citado em fonte antiga, só entra se a validação confirmar que ainda existe no jogo.
- [ ] CA-46: inventário, utensílios, máquinas e níveis de Domínio continuam depois de fechar e reabrir o aplicativo no mesmo navegador.
- [ ] CA-94: a jogadora marca e desmarca cada máquina do catálogo como possuída. A lista de máquinas é a lista validada na ingestão, com o nome do idioma escolhido.
- [ ] CA-95: a jogadora informa o nível de cada Domínio como inteiro de 0 a 10, ou deixa o nível como não informado. Os oito Domínios são Farming, Ranching, Foraging, Mining, Diving, Catching, Fishing e Combat.
- [ ] CA-96: na aba Inventário, com o campo de busca vazio, a lista mostra só os itens com quantidade maior que zero. Com texto, filtra essa lista pelo nome em inglês ou pelo nome em pt-BR do jogo, sem diferenciar maiúsculas nem acentos, a partir da primeira letra.
- [ ] CA-105: na Busca e no Inventário, busca sem resultado mostra estado vazio e não inventa item. No Inventário, os utensílios, as máquinas e o Domínio continuam visíveis e não entram no filtro de nome.
- [ ] CA-106: no inventário, o item abre a ficha desse item. O voltar devolve a jogadora à aba de origem.

### RF-09 — Classificar receitas pelo que já existe
O sistema deve classificar receitas de cozinha, do menu Criação e de processamento em prontas, quase prontas e bloqueadas, e mostrar o que falta.

**Critérios de aceite**
- [ ] CA-47: receita pronta tem todos os ingredientes, nas quantidades pedidas; se for cozinha, o utensílio marcado como possuído; se for processamento, a máquina marcada como possuída; se for do menu Criação, o craft liberado pelo requisito publicado.
- [ ] CA-48: para ingrediente genérico, qualquer item do grupo em estoque pode cumprir a quantidade pedida.
- [ ] CA-49: receita quase pronta falta no máximo 2 ingredientes distintos, ou falta somente o utensílio, a máquina ou o Domínio, com os ingredientes completos.
- [ ] CA-50: falta de quantidade conta como falta daquele ingrediente. Ter 8 de um item que a receita pede 10 deixa esse ingrediente faltando.
- [ ] CA-51: receita quase pronta mostra quais ingredientes faltam e, quando couber, qual utensílio, qual máquina ou qual requisito de desbloqueio falta.
- [ ] CA-52: receita aparece como bloqueada quando faltam 3 ou mais ingredientes distintos. Faltar só o utensílio, a máquina ou o Domínio, com ingredientes completos, continua sendo quase pronta. Faltar um desses requisitos e também 1 ou 2 ingredientes continua sendo quase pronta, porque a falta de ingredientes ainda está no limite.
- [ ] CA-53: a classificação muda quando o inventário, os utensílios, as máquinas ou os níveis de Domínio mudam.
- [ ] CA-54: receita do menu Criação e receita de processamento não exigem utensílio de cozinha.
- [ ] CA-97: craft do menu Criação cujo desbloqueio pede nível de Domínio só conta como liberado quando o nível informado for maior ou igual ao pedido. Nível não informado não libera esse craft.
- [ ] CA-98: craft com desbloqueio inicial conta como liberado. Craft cujo requisito já está no MVP, como fazenda subaquática liberada, usa essa marcação. Outro requisito, como laboratório, missão, DLC ou amizade, aparece na ficha e não entra como pronto enquanto o MVP não registrar esse desbloqueio.

### RF-10 — Registrar data e desbloqueios
O sistema deve permitir informar dia, estação, ano, Classificação da Cidade, se a estufa está liberada e se a fazenda subaquática está liberada.

**Critérios de aceite**
- [ ] CA-55: dia aceita somente inteiro de 1 a 28.
- [ ] CA-56: estação aceita Spring, Summer, Fall e Winter. O nome exibido da estação segue o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.
- [ ] CA-57: ano aceita inteiro maior ou igual a 1.
- [ ] CA-58: a Classificação da Cidade aceita os níveis usados pela fonte para liberar sementes. O nome exibido do nível segue o idioma: em pt-BR, o texto do jogo; em inglês, o nome original.
- [ ] CA-59: estufa e fazenda subaquática são marcações independentes de liberado ou não liberado.
- [ ] CA-60: data, rank e desbloqueios continuam depois de fechar e reabrir o aplicativo no mesmo navegador.
- [ ] CA-61: valor fora da faixa é recusado e o último valor válido permanece.

### RF-11 — Listar plantios viáveis para a data
O sistema deve listar o que pode ser plantado na data informada e separar o que não chega a render a primeira colheita a tempo. A lista mostra fatos e não ordena por lucro.

**Critérios de aceite**
- [ ] CA-62: a lista inclui culturas de terra, plantas frutíferas e árvores frutíferas.
- [ ] CA-63: culturas oceânicas entram na lista somente quando a fazenda subaquática está marcada como liberada.
- [ ] CA-64: cada linha mostra nome, tipo, dias até a primeira colheita, se rebrota, intervalo de rebrota quando houver, estações, preço Basic e preços por qualidade conforme a RF-02. Sem preço informado nem base para cálculo, mostra “não informado na fonte”.
- [ ] CA-65: semente cujo nível exigido na Classificação da Cidade é maior que o nível informado aparece marcada como ainda bloqueada, com um aviso por cultura em ambos os idiomas, legível por leitor de tela.
- [ ] CA-66: cultura de terra de uma estação só é viável se a estação atual for a dela e a primeira colheita couber até o dia 28.
- [ ] CA-67: a wiki conta o dia do plantio no tempo de crescimento. Se a cultura leva N dias e é plantada no dia D, a primeira colheita cai no dia D+N, contado a partir do início da estação; passando de 28, cai na estação seguinte, no dia D+N−28. Ela é viável nessa estação quando D+N for no máximo 28.
- [ ] CA-68: cultura de duas estações continua viável na segunda estação, mesmo depois do dia 28 da primeira, desde que a colheita caiba nas duas.
- [ ] CA-69: com a estufa marcada como liberada, cultura de terra não é tratada como morta na virada da estação.
- [ ] CA-70: árvore frutífera leva 28 dias para amadurecer, não morre fora de estação e só frutifica na estação dela. A lista mostra esses fatos e não a trata como cultura que morre na virada.
- [ ] CA-71: planta frutífera usa os dias de crescimento e as duas estações informados pela fonte, e morre quando essa janela acaba, salvo na estufa.
- [ ] CA-72: cultura oceânica não depende da estação e só pode ser plantada na fazenda subaquática.
- [ ] CA-73: a lista separa o que é viável do que não amadurece a tempo, com o motivo em texto.
- [ ] CA-74: a lista não calcula lucro, lucro por dia nem recomendação de qual cultura plantar.
- [ ] CA-75: exemplo de aceite: no dia 20 de uma estação, cultura de 10 dias que só cresce naquela estação aparece como inviável, porque 20+10 passa de 28. Cultura de 4 dias da mesma estação aparece como viável, porque 20+4 é 24.

### RF-12 — Persistir o estado pessoal
O sistema deve persistir, no mesmo navegador, marcações de museu, ofertas do templo, preferências, inventário, utensílios, máquinas, níveis de Domínio, data, Classificação da Cidade, desbloqueios e idioma escolhido.

**Critérios de aceite**
- [ ] CA-76: depois de recarregar a página, doações, ofertas, preferências, inventário, utensílios, máquinas, níveis de Domínio, data, rank, estufa, fazenda subaquática e idioma permanecem.
- [ ] CA-77: o catálogo do jogo não depende desse estado pessoal para ser consultado.
- [ ] CA-78: limpar o estado pessoal não apaga o catálogo.

### RF-13 — Exportar e importar o estado pessoal
O sistema deve exportar e importar o estado pessoal em arquivo, para reduzir a perda se o navegador limpar os dados.

**Critérios de aceite**
- [ ] CA-79: a exportação gera um arquivo com doações, ofertas, preferências, inventário, utensílios, máquinas, níveis de Domínio, data, rank, desbloqueios e idioma.
- [ ] CA-80: a importação de um arquivo exportado pelo próprio aplicativo restaura esse estado.
- [ ] CA-81: arquivo inválido é recusado, com mensagem, e o estado atual não é apagado.
- [ ] CA-82: o arquivo exportado não é enviado para o repositório nem para um servidor do produto.
- [ ] CA-99: a importação de um arquivo do schema anterior, sem máquinas nem Domínio, restaura o restante e deixa máquinas vazias e Domínios não informados.

### RF-14 — Selecionar o idioma
O sistema deve permitir escolher o idioma do aplicativo entre pt-BR e inglês. O padrão é pt-BR. Todo nome do jogo mostrado pelo aplicativo deve aparecer no idioma escolhido. Isso vale para item, receita, utensílio de cozinha, ingrediente, oferta, altar, grupo de ingrediente, qualidade, estação, Classificação da Cidade, máquina, Domínio, local do jogo e qualquer outro termo que o jogo nomeia. O texto em pt-BR deve ser o do jogo, não uma tradução literal do inglês. Texto próprio da interface, como botão e mensagem, também acompanha o idioma, mas não é nome do jogo.

**Critérios de aceite**
- [ ] CA-84: na primeira abertura, sem idioma salvo, o aplicativo usa pt-BR.
- [ ] CA-85: a jogadora consegue trocar o idioma para inglês e voltar para pt-BR.
- [ ] CA-86: com pt-BR selecionado, a ficha, a busca, o inventário, as receitas, os utensílios, as máquinas, os Domínios, o museu, o templo e o calendário mostram cada nome do jogo com o texto do jogo em pt-BR.
- [ ] CA-87: com inglês selecionado, as mesmas telas mostram o nome original em inglês.
- [ ] CA-88: os textos da interface, como botões, estados vazios e mensagens, acompanham o idioma escolhido.
- [ ] CA-89: o idioma escolhido continua depois de fechar e reabrir o aplicativo no mesmo navegador.
- [ ] CA-90: se o catálogo ainda não tiver o texto do jogo em pt-BR para um nome, o aplicativo mostra o nome em inglês e informa que o texto em pt-BR não foi confirmado. Ele não inventa uma tradução. Isso vale para item, utensílio e qualquer outro nome do jogo.
- [ ] CA-91: a exportação e a importação do estado pessoal incluem o idioma escolhido.
- [ ] CA-92: com pt-BR selecionado, a receita de cozinha e a lista de utensílios mostram o nome do utensílio como aparece no jogo. Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan são os nomes originais usados para identificar esses utensílios, e não o texto a exibir quando o idioma for pt-BR e o jogo tiver tradução própria.

## 5. Requisitos Não Funcionais

### RNF-01 — Uso sem conta
O aplicativo deve funcionar sem conta e sem servidor que guarde dados da jogadora.

### RNF-02 — Busca imediata
A busca de item e de receita deve responder durante a digitação, com o catálogo completo do MVP carregado.

### RNF-03 — Catálogo versionado
O catálogo deve ficar separado da interface, com versão, fonte e data de cada conjunto de dados.

### RNF-04 — Idioma e telas
O aplicativo deve oferecer pt-BR e inglês, com padrão pt-BR. No pt-BR, todo nome do jogo deve ser o texto do jogo, inclusive utensílio de cozinha, máquina, Domínio, qualidade, estação, oferta e local. No inglês, deve ser o nome original. A interface deve ser utilizável em desktop e celular.

### RNF-05 — Estado recuperável
O estado pessoal deve poder ser recuperado pelo arquivo de exportação.

### RNF-06 — Dado ausente explícito
Dado que a fonte não informa deve aparecer como “não informado na fonte”. O sistema não inventa preço, receita, tempo de crescimento, oferta ou texto do jogo em pt-BR.

### RNF-07 — Estados de interface
A interface deve ter estado vazio, estado sem resultado e erro de importação, com texto compreensível.

### RNF-08 — Privacidade do progresso
Progresso pessoal, save e arquivo de exportação não devem ser versionados no repositório público.

### RNF-09 — Fonte rastreável
Cada preço, receita, doação, oferta, regra de plantio e texto do jogo em pt-BR deve poder ser ligado à fonte usada na ingestão. O texto em pt-BR só é aceito quando a fonte for o próprio jogo.

## 6. Fluxo de Usuário

1. A jogadora abre o aplicativo. Na primeira vez, o idioma é pt-BR.
2. Se quiser, troca o idioma para inglês ou volta para pt-BR.
3. Informa dia, estação, ano e Classificação da Cidade, e marca se a estufa e a fazenda subaquática já estão liberadas.
4. Busca um item pelo nome em pt-BR do jogo ou pelo nome em inglês e abre a ficha.
5. Lê preço por qualidade, usos em receita, museu, templo e preferência.
6. Marca doação de museu, conclui oferta do templo ou altera a preferência vender ou manter.
7. Atualiza quantidades do inventário, busca um item nessa lista, abre a ficha, marca os utensílios e as máquinas que já possui e informa o nível de cada Domínio.
8. Busca uma receita ou abre a lista do que está pronto, quase pronto ou bloqueado, e confere ou edita o estoque na ficha.
9. Abre o calendário e vê o que ainda pode ser plantado, com os fatos de cada cultura, e o que não amadurece a tempo.
10. Fecha e reabre o aplicativo. Marcações, inventário, data e idioma continuam no mesmo navegador.
11. Quando quiser guardar uma cópia, exporta o estado pessoal. Se o navegador perder os dados, importa esse arquivo.

### Fluxos alternativos
1. Busca sem resultado mostra estado vazio.
2. Item sem preço, sem receita ou sem dado de plantio mostra “não informado na fonte” no campo correspondente.
3. Importação inválida mantém o estado anterior e explica o erro.
4. Sem data informada, o catálogo de itens e receitas continua utilizável, e o calendário pede a data antes de listar plantios.
5. Se o texto do jogo em pt-BR ainda não estiver confirmado para um nome, inclusive utensílio, a tela mostra o nome em inglês e avisa que o texto em pt-BR não foi confirmado.

## 7. Métricas de Sucesso

O produto é de uso pessoal. As métricas são de aceitação do MVP, não de crescimento.

### KPI-01 — Consulta de item sem wiki
- Baseline atual: a consulta exige várias páginas da wiki.
- Meta: para Turnip, a ficha mostra preço por qualidade, usos conhecidos, que o item não vai ao museu e que entra na oferta Spring Sesajen.

### KPI-02 — Persistência depois de recarregar
- Baseline atual: wiki e memória não guardam o progresso pessoal.
- Meta: depois de recarregar a página, doação, oferta, preferência, inventário, utensílio, máquina, Domínio, data e idioma permanecem.

### KPI-03 — Receita com ingrediente genérico
- Baseline atual: a jogadora confere na mão se “Any fish” aceita o peixe que tem.
- Meta: uma receita que pede Any fish fica pronta quando o inventário tem a quantidade pedida de um peixe do grupo.

### KPI-04 — Corte do calendário
- Baseline atual: a conta de dias até a virada da estação é manual.
- Meta: no dia 20, cultura de 10 dias exclusiva da estação aparece como inviável, e cultura de 4 dias da mesma estação aparece como viável.

### KPI-05 — Recuperação por arquivo
- Baseline atual: dado só no navegador se perde se o site for limpo.
- Meta: exportar, limpar o estado e importar o arquivo restaura marcações e inventário.

### KPI-06 — Nome do jogo em pt-BR
- Baseline atual: a wiki de referência está em inglês, e a jogadora que joga em pt-BR precisa traduzir o nome de cabeça, inclusive o de utensílio.
- Meta: com o idioma padrão, todo nome do jogo aparece com o texto do jogo em pt-BR. A busca pelo nome em pt-BR do item abre a mesma ficha que a busca pelo nome em inglês. Trocar para inglês mostra o nome original.

## 8. Riscos e Dependências

### Dependências externas
- Coral Island Wiki no Fandom: https://coralisland.fandom.com/wiki/Coral_Island_Wiki
- Wiki comunitária mais atual: https://coralisland.wiki
- [Coral Guide](https://coral.guide/): fonte alternativa para pesquisa e conferência, conforme [a regra de consulta complementar](domain.md#consulta-complementar-coral-guide).
- Páginas de referência já usadas neste PRD: Crop, Produce Quality, Museum, Museum Donation, Lake Temple, Cooking, Crafting, utensílios, máquinas, Fruit plant, Fruit tree, Greenhouse, Season e Ocean crops.
- Textos do jogo em pt-BR: o que o jogo mostra para cada nome, inclusive utensílio. Wiki em inglês, guia comunitário e tradução literal não são fonte desse texto.

### Riscos de dados
- Fandom e coralisland.wiki podem divergir. A ingestão deve registrar a divergência e escolher uma fonte por campo, sem misturar preço de uma com tempo de crescimento de outra sem nota. Exceção: presentes de NPC escolhem a fonte por par personagem × item (`features/npc-e-presentes.md`, Decidido).
- A página Crop de coralisland.wiki estava atualizada em 2026-10-22. A wiki oficial rege os fatos publicados. A Fandom serve para conferir divergências, respeitadas as exceções registradas no [domínio](domain.md#catálogo).
- A lista de utensílios diverge entre fontes. A ingestão valida a lista antes de fechar o catálogo.
- Ingrediente genérico e oferta com qualidade Osmium, se mal modelados, quebram a lista de receitas e a ficha do templo.
- O catálogo é grande. Item fora da cobertura definida na seção 2 não deve aparecer como se estivesse completo.
- A localização pt-BR do jogo pode estar incompleta ou divergir de guias comunitários. Nome tirado de guia, wiki ou tradução literal pode não ser o texto que a jogadora vê no jogo.
- A wiki em inglês não é fonte suficiente para o texto do jogo em pt-BR, nem para item, nem para utensílio, nem para os outros nomes do jogo.

### Riscos de produto
- Inventário sem qualidade não confirma sozinho uma oferta que exige Osmium. O MVP mostra a exigência e não finge que a quantidade basta.
- Dado só no navegador se perde sem exportação.
- Calendário errado na contagem do dia de plantio faz a jogadora plantar cultura que morre na virada.
- Transformar o MVP em recomendador de lucro antes do catálogo estar estável repete o risco de escopo do FOM Oracle.

### Mitigações
- Catálogo versionado, com fonte por campo.
- Validar utensílios, ofertas e um conjunto pequeno de itens conhecidos, incluindo Turnip, o texto do jogo em pt-BR desse item e o texto do jogo em pt-BR de cada utensílio, antes de ampliar a ingestão.
- Guardar os dois textos de cada nome do jogo no catálogo e recusar texto em pt-BR sem fonte do jogo.
- Exportação e importação no MVP.
- Calendário com a regra D+N escrita e com o exemplo do dia 20.
- Lucro, save e presentes permanecem fora do MVP.

## 9. Anexos / Decisões Adiadas

### Decisões já tomadas
- Nome do produto: Coral Compass.
- Repositório pretendido: `thaifurforo/coral-compass`, público.
- Forma: aplicativo web, com estado pessoal no navegador.
- MVP: base de dados de itens, não tomador de decisão.
- Plantio no MVP: calendário e fatos. Sem ranking de lucro.
- Planilha descartada.
- Idioma do aplicativo: pt-BR por padrão, com opção de inglês.
- Nome em pt-BR: o texto do jogo, não tradução literal. A regra vale para todo nome do jogo, inclusive utensílio de cozinha, e não só para item.
- Busca aceita o nome em pt-BR do jogo e o nome original em inglês.
- Museu marcado por item. Templo marcado por oferta concluída.
- Inventário do MVP com uma quantidade por item, sem qualidade. A aba Busca lista o catálogo completo; a aba Inventário lista só o estoque e filtra pelo nome dentro dele.
- A ficha do item e a ficha da receita mostram e editam a quantidade em estoque.
- Quase pronta: faltam no máximo 2 ingredientes distintos, ou falta só o utensílio, a máquina ou o Domínio.
- Preço do MVP sem a habilidade Crop Price.
- Progresso pessoal fora do repositório.
- Documentação em português brasileiro.
- Publicação do aplicativo no GitHub Pages do repositório público, em `https://thaifurforo.github.io/coral-compass/`.
- Ambiente de teste no GitHub Pages em `https://thaifurforo.github.io/coral-compass/preview/`, publicado à mão a partir de um pull request. Todo merge em `main` gera release; deploy de produção e smoke seguem os sensores e pendências acumuladas conforme `.catalog/cicd.md`.

### Decisões adiadas
- Lucro por plantio (PM-04), incorporado à melhoria do calendário em [calendario-e-colheita.md](./features/calendario-e-colheita.md).
- Leitura de save.
- Auxílio para encontrar ou produzir os itens das missões ativas.
- Inventário separado por qualidade.
- Atualização automática do catálogo quando a wiki mudar.
- Planejador de máquinas artesanais.
- Catálogo de roupa, móvel, recado e cosmético.

O estado e o detalhe de cada item estão em [roadmap.md](./roadmap.md).

### Regras de domínio registradas para a ingestão
- Qualidade: Basic 1, Bronze 1,15, Silver 1,30, Gold 1,50, Osmium 2. Alguns itens têm preço próprio por qualidade.
- Estação tem 28 dias. Cultura de terra fora da janela morre na virada, salvo cultura de duas estações, estufa ou cultura oceânica.
- Árvore frutífera amadurece em 28 dias, não morre fora de estação e só frutifica na estação dela.
- Planta frutífera ocupa regra própria de crescimento e janela de duas estações, conforme a fonte.
- Museu aceita artefato, fóssil, gema, inseto, peixe e criatura oceânica. Cada item doável entra uma vez.
- Lake Temple tem os altares Crop, Catch, Advanced e Rare, mais ofertas de Guardian. Uma oferta pede vários itens e quantidades.
- Cozinha exige utensílio. Ingrediente pode ser específico ou genérico.
- Receita do menu Criação não exige utensílio de cozinha nem máquina. A liberação segue o requisito publicado, em especial o nível de Domínio.
- Receita de processamento exige a máquina correspondente, no mesmo espírito do utensílio da cozinha. O tempo de processamento é fato da ficha, sem acompanhar o que está na máquina agora.
- Os oito Domínios do menu Criação são Farming, Ranching, Foraging, Mining, Diving, Catching, Fishing e Combat. Crop Price continua fora do preço e não é um desses Domínios.
- O jogo tem localização oficial em português brasileiro. Todo nome do jogo no catálogo deve copiar o texto do jogo, inclusive utensílio de cozinha. Quando o jogo ainda mostra o nome em inglês, o catálogo registra essa ausência e não completa com tradução própria.

### Referências
- Pedido original desta especificação.
- Projeto de referência: https://github.com/thaifurforo/fom-oracle
- PRD de referência: `.catalog/PRD.md` do FOM Oracle, usado como ideia de produto e não como escopo a copiar.
