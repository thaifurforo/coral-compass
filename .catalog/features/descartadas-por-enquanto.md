# Descartadas por enquanto

**Classificação:** chore
**Estado:** bloqueado
**IDs:** PM-03, PM-06b, PM-08, PM-09, PM-11

Este arquivo guarda, em linguagem simples, assuntos que a usuária descartou por enquanto em 28/12/2026. Sem requisitos e sem critérios de aceite: nada aqui está planejado para construção. "Descartada por enquanto" não é "removida de vez" — cada item diz o que precisaria existir para voltar à mesa. Fora do planejamento também ficam a conta online com sincronização entre aparelhos e a migração do `localStorage`, cuja classificação a usuária ainda não respondeu; conforme o PRD e a stack, os dois estão fora do planejamento atual (ver as duas últimas seções).

---

## PM-03 — Apoio à decisão

### O que é, em linguagem simples

Ajudar a jogadora a decidir o que fazer: o que plantar agora, qual é a melhor ação do dia, o que vale mais a pena. Hoje o Coral Compass só consulta e mostra fatos; quem decide é quem joga.

### Exemplo do que a jogadora veria

Uma tela dizendo, por exemplo: "Plante isto hoje: rende mais nesta estação" ou "Ação do dia: colha aquilo antes que a estação vire". Nada disso existe hoje.

### Por que está parado

A base atual é um catálogo de consulta. Decidir por cima dela antes de o catálogo estar completo e confiável repete o risco de transformar o projeto num assistente maior do que o necessário. O PRD registrou ranking de plantio e lucro como decisão adiada, com a regra de que a lista de plantio não calcula lucro nem recomenda cultura.

Nota de fronteira: o lucro mínimo que entra na melhoria do Calendário é outro assunto, com regra própria já definida, e não é este PM-03. Este item é o apoio amplo à decisão, estilo "o que eu faço hoje".

### O que precisaria existir para voltar

- Uma definição do que "apoiar a decisão" inclui: só plantio, ou também o dia inteiro de jogo.
- Dados do catálogo completos e conferidos o bastante para a conta não induzir erro.
- Uma decisão explícita sobre o papel do save nessa ajuda.
- Tela e critério de sucesso próprios, aprovados antes de qualquer código.

---

## PM-06b — Missões

### O que é, em linguagem simples

Ajudar com as missões do jogo: para cada missão ativa, mostrar onde conseguir ou como produzir os itens que ela pede.

### Exemplo do que a jogadora veria

Uma lista de missões, com cada item pedido ligado ao lugar onde se consegue ou à receita que o produz. Hoje não há tela de missões: as cinco abas são Busca, Presentes, Receitas, Inventário e Calendário.

### Por que está parado

A usuária descartou por enquanto em 28/12/2026. Os presentes de NPC, que eram parte do bloco original, saíram e já foram entregues em outra frente; o que restou foi só missões. Sem essa parte, não há escopo vivo para construir.

### O que precisaria existir para voltar

- Escopo reduzido mantido: **só missões**, como auxílio para encontrar ou produzir os itens das missões ativas. Nada de animais, combate ou motor de decisão.
- Dados de missão no catálogo, ingeridos antes do uso, com fonte registrada.
- Uma decisão sobre como a jogadora marca uma missão como ativa, ou se a lista é só de consulta.
- Textos aprovados e critérios próprios, se voltar.

---

## PM-08 — Atualização automática do catálogo

### O que é, em linguagem simples

O aplicativo perceber sozinho quando a wiki mudou e atualizar os dados sem ninguém rodar a ingestão na mão.

### Exemplo do que a jogadora veria

Nada de visível na tela no dia a dia — os preços e receitas só apareceriam atualizados. O efeito seria nos bastidores: menos trabalho manual entre uma versão do catálogo e outra.

### Por que está parado

Hoje a ingestão é anterior ao uso e manual: o catálogo é um JSON versionado com o aplicativo, e a consulta não lê a wiki. Atualização automática mexe com esse modelo inteiro, e o PRD já deixou a atualização automática do catálogo como decisão adiada.

### O que precisaria existir para voltar

- Um gatilho claro de mudança e uma forma de revisar o que mudou antes de publicar.
- Decisão sobre onde o dado novo entra e como divergência de fonte é registrada.
- Processo de publicação que continue sem servidor guardando progresso da jogadora.

---

## PM-09 — Planejador de máquinas artesanais

### O que é, em linguagem simples

Montar um plano de produção nas máquinas: o que colocar, em que ordem e quando retirar, para aproveitar o tempo de processamento.

### Exemplo do que a jogadora veria

Uma fila de produção sugerida com tempos: por exemplo, o que entra agora em cada máquina artesanal e o que fica pronto mais tarde. Hoje a ficha do item só mostra o uso artesanal como fato ("este item vira tal produto em tal máquina"), sem planejar nada.

### Por que está parado

Sem ciclo escrito e sem urgência registrada. O PRD tratou o acompanhamento do que cada máquina está processando como fora, e o planejador ficou como assunto mapeado, não refinado.

### O que precisaria existir para voltar

- Tempos de processamento e regras de máquina conferidos no catálogo, com fonte.
- Uma decisão de escopo: planejar de verdade ou só mostrar a fila de um dia.
- Critérios para o plano dar errado de forma visível quando faltar item, máquina ou tempo.

---

## PM-11 — Catálogo de roupa, móvel, recado e cosmético

### O que é, em linguagem simples

Entrar no catálogo itens de roupa, móveis, recados e cosméticos, que hoje ficam de fora — salvo quando uma receita publicada pede esse item como ingrediente ou produto, caso em que ele já entra.

### Exemplo do que a jogadora veria

Buscar uma roupa ou um móvel pelo nome e abrir a ficha desse item, como hoje acontece com os itens de consulta. Hoje essa busca não encontra esses itens.

### Por que está parado

A cobertura do MVP foi fechada em itens de consulta e crafting. Ampliar o catálogo para essas categorias é decisão de cobertura, não de interface, e o PRD registra essas categorias fora de escopo com a exceção acima.

### O que precisaria existir para voltar

- Uma decisão de cobertura dizendo quais dessas quatro categorias entram, se é que entram.
- Ingestão desses itens a partir da fonte preferida, com nome em pt-BR só quando confirmado no jogo.
- Avaliação do tamanho do catálogo e do esforço de manutenção antes de ampliar.

---

## Conta online e sincronização entre aparelhos

### O que é, em linguagem simples

Criar uma conta na internet para guardar o progresso num servidor, de modo que o que a jogadora marca no celular apareça no computador, sem exportar arquivo.

### Exemplo do que a jogadora veria

Um botão de entrar, uma senha, e o inventário igual nos aparelhos. Hoje não há nada disso: o progresso fica só no navegador do aparelho, com cópia em arquivo local para quem quiser guardar.

### Por que está parado

Fora do planejamento. O PRD deixa conta online e sincronização entre aparelhos fora de escopo e exige funcionamento sem conta e sem servidor que guarde dados da jogadora. A usuária ainda não respondeu à classificação deste item; até responder, ele permanece fora do planejamento, como está no PRD.

### O que precisaria existir para voltar

- Uma decisão explícita da usuária trocando a regra atual de "sem conta, sem servidor".
- O desenho dessa conta: onde o dado mora, como se entra, como se apaga.
- Revisão das regras de privacidade do projeto, porque progresso pessoal passaria a sair do navegador.

---

## Migração do `localStorage`

### O que é, em linguagem simples

Trocar o lugar onde o navegador guarda o progresso. Hoje é o `localStorage`. Uma troca futura poderia ser, por exemplo, o IndexedDB.

### Exemplo do que a jogadora veria

Nada. Esse é o ponto: marcações, inventário e data continuariam iguais depois da troca, sem a jogadora perceber.

### Por que está parado

Fora do planejamento. A stack registra que o estado pessoal é um documento pequeno e cabe no `localStorage`, e que o IndexedDB foi descartado no MVP porque o catálogo vem versionado com o aplicativo; se o inventário crescer além desse limite, a persistência pode migrar sem mudar as regras de domínio. A usuária ainda não respondeu à classificação deste item; até responder, ele permanece fora do planejamento, como está na stack.

### O que precisaria existir para voltar

- Um motivo concreto medido: tamanho do dado, limite do navegador ou lentidão real.
- Uma troca que preserve o estado atual e continue compatível com o arquivo de exportação.
- Testes de ida e volta do progresso antes e depois da troca.

---

## Dependências

Nenhuma. Estes assuntos não bloqueiam nem são bloqueados por outro módulo. Se qualquer um voltar, ele ganha módulo próprio, com os requisitos escritos do zero a partir deste resumo.

## Perguntas abertas

Nenhuma pergunta de produto fica aberta neste arquivo. A classificação de conta online e de migração do `localStorage` é uma pergunta para a usuária, mas, enquanto não houver resposta, os dois itens seguem fora do planejamento pelo PRD e pela stack — não é uma pergunta que trave outro módulo.
