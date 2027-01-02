# Receitas desbloqueadas (passo 1), ficha única do item e filtro de tipo nas Receitas

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-RD, CA-RD (passo 1); RF-FU, CA-FU (ficha única); RF-FT, CA-FT (filtro de tipo); CA-REC (novos, derivados — ver Rastreabilidade); RF-REC.1 a RF-REC.6 e CA-REC.19 a CA-REC.24 (grupo de ingrediente, entregue pela T-54, issue 156)

Este arquivo reúne três assuntos aprovados e um entregue pela T-54 (grupo de ingrediente, seção 4). Cada assunto repete as seções próprias.

---

# 1. Receitas desbloqueadas — passo 1 (marcação manual)

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-RD.1 a RF-RD.22, CA-RD.1 a CA-RD.22 (ver Rastreabilidade); CA-REC.1 a CA-REC.8 (derivados)

## Objetivo e limite

Marcar à mão quais receitas a jogadora já tem no jogo. O passo 1 não lê save.
A leitura do save para este mesmo fim é o passo 2, em `leitura-de-save.md`, e depende de PM-05.

## Situação atual

Conferido no código e no catálogo (`catalog/catalog.json`, versão `mvp-0.8.0`):

- `src/ui/RecipesScreen.tsx`: a tela tem busca por nome e mostra três blocos de prontidão (pronta, quase pronta, bloqueada). Não há filtro de tipo, não há filtro "só as que eu tenho" e não há marca de desbloqueio.
- Escolher uma receita abre a ficha da receita (`src/ui/recipe-sheet.tsx`), que é uma tela separada da ficha do item.
- `src/types/player-state.ts`: o estado pessoal não tem campo de receitas desbloqueadas. Já existem inventário, utensílios possuídos, máquinas possuídas, níveis de Domínio e fazenda subaquática.
- Catálogo `mvp-0.8.8`: 516 receitas — 106 de cozinha (`cooking`), 108 de Criação (`crafting`) e 302 de processamento (`processing`).

## Decidido

- Filtro da tela Receitas: "Apenas receitas que eu tenho" ou "Todas". Abre em "Todas". Combina com a busca por nome. Não grava a escolha. Ao reabrir a tela, volta a "Todas".
- Cozinha se marca na ficha da receita e na lista de Receitas. Sem marca, a receita conta como não possuída.
- O craft de laboratório, colheita, mina e missão usa a mesma marcação manual.
- Critério de "receita que ela tem":
  - Craft inicial conta como receita que ela tem.
  - Fazenda subaquática conta quando já marcada.
  - Processamento conta quando a máquina está possuída.
  - Craft de Domínio conta quando o nível informado for suficiente.
- A ficha do item sempre separa "Receitas que eu tenho" e "Receitas que eu não tenho", sem segundo filtro. As receitas aparecem como Prontas e Pendente (quase pronta + bloqueada), com o texto visível.
- A tela Receitas mantém Prontas, Quase prontas e Bloqueadas.
- As marcas permanecem no navegador e entram na exportação. Importar um arquivo de schema anterior deixa as marcas vazias.
- O passo 1 não lê save.

## Proposta

Nenhuma neste assunto. O passo 2 (a partir do save) está em `leitura-de-save.md`.

## Textos aprovados

| Uso | pt-BR | English |
|---|---|---|
| Rótulo do filtro | Receitas | Recipes |
| Opção do filtro | Apenas receitas que eu tenho | Only recipes I have |
| Opção do filtro | Todas | All |
| Grupo da ficha | Receitas que eu tenho | Recipes I have |
| Grupo da ficha | Receitas que eu não tenho | Recipes I do not have |
| Marca de pronta | Prontas | Ready |
| Marca de pendente | Pendente | Pending |
| Marcar receita de cozinha | Marcar como desbloqueada | Mark as unlocked |
| Desmarcar receita de cozinha | Desmarcar desbloqueio | Unmark unlock |
| Estado da receita de cozinha | Desbloqueada | Unlocked |
| Estado da receita de cozinha | Ainda não desbloqueada | Not unlocked yet |
| Apoio do filtro | Escolha se a lista mostra só as receitas que você já tem, ou todas. | Choose whether the list shows only the recipes you already have, or all of them. |
| Apoio da marcação | Marque as receitas de cozinha que você já desbloqueou no jogo. | Mark the cooking recipes you have already unlocked in the game. |
| Filtro sem receita | Nenhuma receita desbloqueada com esse filtro. | No unlocked recipe with this filter. |
| Ficha sem receita possuída | Nenhuma receita que você tem usa este item. | No recipe you have uses this item. |
| Ficha sem receita não possuída | Nenhuma receita que você ainda não tem usa este item. | No recipe you do not have yet uses this item. |

Laboratório, colheita, mina e missão reutilizam "Marcar como desbloqueada", "Desmarcar desbloqueio", "Desbloqueada" e "Ainda não desbloqueada".

## Critérios de aceite derivados (CA-REC)

Derivados das decisões acima. Não são os CA-RD originais (ver Rastreabilidade).

- CA-REC.1: abrir Receitas mostra "Todas" selecionada. Marcar uma receita de cozinha como desbloqueada e trocar o filtro para "Apenas receitas que eu tenho" mostra só essa receita (e as demais já contadas como possuídas pelo critério). Voltar a "Todas" mostra todas de novo.
- CA-REC.2: sem nenhuma marca manual, uma receita de cozinha aparece no grupo "Receitas que eu não tenho" da ficha do item e não aparece como possuída no filtro.
- CA-REC.3: marcar uma receita de cozinha na lista de Receitas faz a mesma receita aparecer como "Desbloqueada" na ficha da receita, e vice-versa.
- CA-REC.4: uma receita de craft inicial aparece como possuída mesmo sem marca manual. Uma receita de processamento cuja máquina não está possuída não aparece como possuída; possuída a máquina, aparece.
- CA-REC.5: com o nível de Domínio informado abaixo do exigido, a receita de Domínio não conta como possuída. Com o nível suficiente, conta.
- CA-REC.6: fechar e reabrir o aplicativo volta o filtro para "Todas", mas mantém as marcas gravadas no navegador.
- CA-REC.7: exportar e importar o arquivo pessoal leva as marcas de receita junto. Importar um arquivo de schema anterior abre com as marcas vazias, sem erro.
- CA-REC.8: na ficha do item, uma receita marcada aparece no grupo "Receitas que eu tenho" com a marca Prontas ou Pendente visível; uma receita não marcada aparece no outro grupo, sem nenhum segundo filtro na ficha.

## Dados necessários

- Marcas manuais de receita desbloqueada por receita, no estado pessoal.
- Nível de Domínio, fazenda subaquática e máquinas possuídas, que já existem no estado pessoal.
- O catálogo já traz o tipo e o desbloqueio de cada receita (`kind`, `unlockKind` quando informado). Onde o catálogo não informa o desbloqueio, vale a marcação manual.
- Os ids `recipe-any-*-slime-of-replication` saem na correção dos grupos (`refatoracao-catalogo.md`, seção 7). A marcação de desbloqueio ignora esses ids (RF-REF.23). A correção vem antes desta entrega; se não vier, a leitura já ignora esses ids.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. A marca é dado pessoal e persiste pelo Repository. Quem decide se a receita conta como possuída é o Service. A UI mostra a marca e o filtro, sem classificar. Nada disso lê save no passo 1.

## Dependências

- A classificação de prontidão já publicada sustenta Prontas, Quase prontas e Bloqueadas.
- Cruza com a ficha única (assunto 2): se as duas entrarem, a lista de usos da ficha única herda a separação "tenho / não tenho".
- Independente de presentes e de PM-05.
- Depende da correção dos grupos (`refatoracao-catalogo.md`, seção 7) ou da leitura que ignora os ids removidos.

## Perguntas abertas

Nenhuma no passo 1.

---

# 2. Ficha única do item

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-FU.1 a RF-FU.21, CA-FU.1 a CA-FU.20 (ver Rastreabilidade); CA-REC.9 a CA-REC.14 (derivados)

> Registro histórico da proposta de ficha única: a issue 213 entrega apenas o acesso às receitas produtoras de cozinha na ficha existente, sem substituir a ficha de receita. A divergência de nome da acelga citada abaixo foi corrigida para exibição; as demais decisões desta seção não são automaticamente dadas como entregues.

## Objetivo e limite

Uma ficha só, a do item. A ficha da receita deixa de ser tela.

## Situação atual

Conferido no código e no catálogo (`mvp-0.8.0`):

- `src/ui/item-sheet.tsx`: a ficha do item mostra os usos em que o item é ingrediente. Cada uso abre a ficha da receita (`onOpenRecipe`), com o texto atual "Abre a receita".
- `src/service/get-item.ts`: `usesFor` monta só os usos em que o item é ingrediente, pelo nome ou como membro de grupo genérico. Não há campo com a receita que produz o item.
- `src/types/catalog.ts`: `ItemSheet` tem `uses` e `artisanUses`; não tem a receita produtora. `RecipeSheet` é um tipo separado, da ficha da receita.
- `src/ui/RecipesScreen.tsx`: escolher uma receita na lista abre a ficha da receita.
- Catálogo `mvp-0.8.8`: 1.095 itens. Contando o membro de grupo como ingrediente, 392 itens são só ingrediente, 353 só produto, 147 são os dois e 203 não são nenhum dos dois. Há 15 itens com mais de uma receita de produção e 1 receita cujo nome é diferente do nome do item produzido (`recipe-sauteed-chard`, em pt-BR).
- Dos 203 sem papel em receita, 173 pertencem aos grupos candidatos à duplicação citados na seção 7 de [`refatoracao-catalogo.md`](../data/refatoracao-catalogo.md), incluindo `any-bar` por inferência, a confirmar. `any-monster-essence` não aparece na página da Gosma e não entra nessa conta.

## Decidido

- Produto mostra a receita que o produz. Ingrediente mostra os usos. Item que é os dois mostra os dois blocos. Várias receitas de produção aparecem todas. Nome diferente mostra o item e a receita.
- Na lista Receitas, escolher uma receita abre a ficha do item produzido. Cada uso abre a ficha do item produzido.
- Voltar devolve a origem. Os textos de voltar à busca, ao inventário e às receitas permanecem os atuais.
- Estoque, museu, oferta e preferência permanecem na ficha. Ingrediente específico continua editável. Grupo genérico continua grupo.

## Proposta

Item membro de grupo aceito pela Gosma de Replicação mostra a linha "Pode ser duplicado na Gosma de Replicação", em texto. Essa linha não entra em "Como obter" nem em "Usos", porque a duplicação é fato de máquina, não receita (`refatoracao-catalogo.md`, seção 7). O aviso "Este item não entra em receitas..." aparece só quando o item também não tem duplicação. Este ponto é proposta. Texto proposto: "Pode ser duplicado na Gosma de Replicação." / "Can be duplicated in the Slime of Replication."

## Textos aprovados

| Uso | pt-BR | English |
|---|---|---|
| Bloco da receita que produz o item | Como obter | How to obtain |
| Bloco das receitas que usam o item | Usos | Uses |
| Apoio da ficha de produto | Esta ficha mostra o item e a receita que o produz. | This sheet shows the item and the recipe that produces it. |
| Nome da receita, quando difere do item | Receita | Recipe |
| Mais de uma receita de produção | Este item pode ser obtido por mais de uma receita. | This item can be obtained from more than one recipe. |
| Item sem uso em receita | Este item não entra em receitas de cozinha, Criação ou processamento. | This item is not used in cooking, crafting or processing recipes. |
| Voltar à ficha de onde o item foi aberto | Voltar à ficha | Back to item sheet |
| Abrir a ficha do item produzido | Abre a ficha do item | Opens the item sheet |

Permanecem: "Voltar à busca" / "Back to search"; "Voltar ao inventário" / "Back to inventory"; "Voltar às receitas" / "Back to recipes".

"Abre a receita" e "Voltar à receita" deixam de servir. Hoje os dois textos ainda existem em `src/ui/copy.ts` e são usados nas telas atuais.

## Critérios de aceite derivados (CA-REC)

Derivados das decisões acima. Não são os CA-FU originais (ver Rastreabilidade).

- CA-REC.9: abrir um item que só é produto mostra o bloco "Como obter" com a receita que o produz, e não mostra o bloco "Usos" vazio sem explicação.
- CA-REC.10: abrir um item que só é ingrediente mostra o bloco "Usos" e não mostra "Como obter".
- CA-REC.11: abrir um item que é produto e ingrediente mostra os dois blocos. Um dos itens com mais de uma receita de produção (17 hoje; 15 depois da correção dos grupos) mostra todas as suas receitas no bloco "Como obter", com o apoio "Este item pode ser obtido por mais de uma receita."
- CA-REC.12: na receita cujo nome difere do item produzido (`recipe-sauteed-chard`, Acelga Refogada e Acelga salteada), a ficha mostra o item e a linha "Receita" com o nome da receita. Hoje são 9 receitas com nome diferente; depois da correção dos grupos, uma.
- CA-REC.13: na lista Receitas, escolher uma receita abre a ficha do item produzido, não uma ficha de receita. A partir de um uso na ficha do item, o clique abre a ficha do item produzido.
- CA-REC.14: voltar da ficha do item devolve a origem: a busca, o inventário, as receitas ou a ficha anterior, conforme de onde o item foi aberto. Estoque, museu, oferta e preferência continuam editáveis na ficha única.

## Dados necessários

- Para cada item, as receitas em que ele é produto (`outputItemId`), além das que já são montadas como usos.
- O bloco Presentes de NPC da ficha do item permanece como está e não é alterado por este assunto.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O Service anexa a receita produtora ao dado da ficha. A UI não monta a relação item–receita nem escolhe a ficha pelo id da receita.

## Dependências

- Independente de PM-05 e do filtro de tipo (assunto 3).
- Cruza com o passo 1 de receitas desbloqueadas (assunto 1) no bloco de usos, como descrito ali.

## Perguntas abertas

Nenhuma.

---

# 3. Filtro de tipo na aba Receitas

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-FT.1 a RF-FT.18, CA-FT.1 a CA-FT.22 (ver Rastreabilidade); CA-REC.15 a CA-REC.18 (derivados)

## Objetivo e limite

Filtrar a lista de Receitas por um tipo de receita por vez.

## Situação atual

Conferido no código e no catálogo (`mvp-0.8.0`):

- `src/ui/RecipesScreen.tsx`: a tela tem só a busca por nome. Não há filtro por tipo.
- `src/types/catalog.ts`: `RecipeKind` já é `'cooking' | 'crafting' | 'processing'`, e cada receita do catálogo traz o seu tipo.
- Catálogo `mvp-0.8.8`: 516 receitas — 106 de cozinha, 108 de Criação e 302 de processamento.

## Decidido

- Um tipo por vez, com "Todas". Abre em "Todas". Não grava a escolha. Ao reabrir a tela, volta a "Todas".
- Tipos do catálogo: `cooking`, `crafting`, `processing`. Rótulos iguais aos da ficha da receita: Cozinha, Criação, Processamento.
- Combina com a busca por nome e com o filtro já aprovado de receitas que ela tem (assunto 1).
- Não muda a prontidão. Mantém os três blocos.

## Proposta

Nenhuma neste assunto.

## Textos aprovados

| Uso | pt-BR | English |
|---|---|---|
| Rótulo do filtro de tipo | Tipo | Type |
| Opção do filtro | Todas | All |
| Tipo `cooking` | Cozinha | Cooking |
| Tipo `crafting` | Criação | Crafting |
| Tipo `processing` | Processamento | Processing |
| Apoio do filtro | Escolha Todas ou um tipo de receita. A lista mostra um tipo por vez. | Choose All or one recipe type. The list shows one type at a time. |
| Filtro sem receita | Nenhuma receita desse tipo com esse filtro. | No recipe of that type with this filter. |

## Critérios de aceite derivados (CA-REC)

Derivados das decisões acima. Não são os CA-FT originais (ver Rastreabilidade).

- CA-REC.15: abrir Receitas mostra o tipo "Todas" selecionado e os três blocos com as 516 receitas do catálogo distribuídas na prontidão de cada uma.
- CA-REC.16: escolher "Cozinha" mostra só as 106 receitas de cozinha, ainda separadas em Prontas, Quase prontas e Bloqueadas. Escolher "Criação" mostra só as 108; "Processamento", só as 302.
- CA-REC.17: busca por nome e filtro de tipo juntos restringem a mesma lista. Sem resultado, aparece "Nenhuma receita desse tipo com esse filtro."
- CA-REC.18: fechar e reabrir Receitas volta o filtro para "Todas". A escolha do filtro não entra no estado pessoal nem na exportação.

## Dados necessários

Nenhum dado novo. O tipo já está no catálogo em cada receita.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O filtro por tipo é escolha de tela e não se grava. A UI não classifica o tipo: ela mostra o tipo que o Service já resolveu para cada receita.

## Dependências

- Independente de presentes, de PM-05 e da ficha única.
- Combina com o passo 1 de receitas desbloqueadas (assunto 1) quando os dois estiverem no aplicativo.

## Perguntas abertas

Nenhuma.

---

# 4. Grupo de ingrediente na ficha (entregue pela T-54)

**Classificação:** feature
**Estado:** entregue pela T-54 (issue 156), na ficha da receita, conforme esta seção aprovada pela usuária em 28/12/2026.
**IDs:** RF-REC.1 a RF-REC.6, CA-REC.19 a CA-REC.24

## Objetivo e limite

Na receita, clicar no grupo que aparece entre os ingredientes e ver todos os itens do grupo. Com a ficha única, a receita aparece na ficha do item produzido; antes dela, o mesmo vale na ficha da receita. Não depende de scrape: a lista mostra os membros que o catálogo tem. Os membros que faltam entram pela correção dos grupos (`refatoracao-catalogo.md`, seção 7).

## Situação atual

Conferido em `interface.md` (receitas) e no catálogo `mvp-0.8.1`:

- Antes da T-54, na receita, um ingrediente de grupo aparecia com o nome do grupo e o estoque somado dos membros, sem lista dos itens. Depois da T-54, o nome do grupo abre a lista.
- O catálogo tem 32 grupos. Qualquer Peixe tem 69 membros. Qualquer Ingrediente Comestível tem 0.

## Decidido

- Grupo "Qualquer…" é grupo de itens que pode ser usado em uma receita. Nunca é receita. O item cadastrado no grupo aparece nas receitas que pedem o grupo.

## Entregue

- Na lista de ingredientes da receita, o nome do grupo é um botão que abre a lista de todos os itens do grupo. Cada item tem ícone, nome, estoque e link para a ficha do item.
- A lista abre na própria ficha, como bloco. Abrir um membro leva à ficha dele. Voltar devolve à ficha de origem, a do item que mostrou o grupo (CA-REC.14).
- Exemplo: Sushi, Qualquer Peixe, Bacalhau. Na ficha do Sushi, o grupo Qualquer Peixe abre a lista com 69 itens, entre eles o Bacalhau. O Bacalhau abre a ficha dele, que mostra o Sushi em "Usos". Voltar da ficha do Bacalhau devolve à ficha do Sushi.

## Textos

| Uso | pt-BR | English |
|---|---|---|
| Título da lista | Itens do grupo | Group items |
| Grupo sem membro | Nenhum item cadastrado neste grupo. | No item is registered in this group. |
| Coluna de estoque | Estoque | Stock |
| Nome do grupo | Texto do jogo em pt-BR, quando confirmado (ex.: Qualquer Peixe) | Nome original (ex.: Any fish) |

## Requisitos

- RF-REC.1: na lista de ingredientes da receita, o nome do grupo abre a lista dos membros do grupo.
- RF-REC.2: cada membro mostra ícone, nome no idioma atual e estoque, e abre a ficha do item.
- RF-REC.3: voltar da ficha do membro devolve à ficha de origem, onde a lista foi aberta.
- RF-REC.4: grupo sem membro cadastrado mostra o nome do grupo e "Nenhum item cadastrado neste grupo.", sem lista vazia e sem item inventado.
- RF-REC.5: o nome do grupo segue o idioma. Texto do jogo em pt-BR quando confirmado; sem confirmação, inglês com aviso.
- RF-REC.6: o Service devolve os membros e o estoque já resolvidos. A UI não monta a lista e não escolhe ícone pelo id.

## Critérios de aceite

- CA-REC.19: Sushi mostra Qualquer Peixe como ingrediente. Abrir o grupo lista os 69 membros do catálogo `mvp-0.8.1`, com Bacalhau, ícone, nome, estoque e link.
- CA-REC.20: abrir o Bacalhau a partir da lista mostra o Sushi em "Usos". Voltar da ficha do Bacalhau devolve à ficha do Sushi.
- CA-REC.21: Qualquer Ingrediente Comestível, sem membro cadastrado, mostra o nome e "Nenhum item cadastrado neste grupo.", sem lista e sem item inventado.
- CA-REC.22: item do grupo com estoque mostra a quantidade; item sem estoque mostra zero.
- CA-REC.23: em pt-BR, o grupo aparece como "Qualquer Peixe"; em inglês, como "Any fish".
- CA-REC.24: a lista é o que o catálogo tem. Ela não consulta a wiki em tempo de uso.

## Dados necessários

- Membros e nome de cada grupo, já publicados em `ingredientGroupMembers` e no termo do grupo.
- Membros que faltam: correção dos grupos (`refatoracao-catalogo.md`, seção 7).

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O Service monta os membros do grupo com o estoque. O Runtime repassa. A UI mostra a lista e os links. Nenhum campo novo no estado pessoal.

## Dependências

- Sem dependência de scrape.
- Entra na mesma ficha do item que a ficha única (seção 2).
- Os membros de `any-edible-ingredient` dependem da correção dos grupos.

## Perguntas abertas

Nenhuma.

---

# 5. Um produto por linha em Receitas (issue 197)

- A lista e a busca exibem uma linha por item produzido. Para produtos com vários métodos, a busca considera tanto o nome do produto quanto os nomes dos métodos. Saídas que não identificam um item individual mantêm uma linha por receita.
- O produto entra no melhor dos blocos de disponibilidade que um método completo alcança. Em caso de empate, a linha usa o método com menos faltas; persistindo o empate, mantém a ordem do catálogo.
- A ficha de receita aberta pela lista ou por um vínculo de Usos mostra todos os métodos do produto. Métodos completos de um ingrediente podem compartilhar um bloco quando máquina, utensílio, rendimento, tempo e desbloqueio são iguais. Cada alternativa mantém sua quantidade e seu estoque. Conjuntos de vários ingredientes ficam separados.
- Voltar restaura o foco na origem mesmo quando uma alteração de estoque muda o método que representa o produto na lista.

## Acesso à produção de cozinha e nome da acelga (issue 213)

- A ficha do item oferece em "Produção na cozinha" / "Cooking production" um único acesso à ficha do produto individual de cozinha, sem duplicar vínculos. Se houver várias receitas, o acesso avisa "Este item pode ser obtido por mais de uma receita." / "This item can be obtained from more than one recipe.", e a ficha de produto reúne os métodos válidos.
- "Usos" continua reservado às receitas em que o item é ingrediente, inclusive por grupo; o caminho da receita para o item produzido permanece. O bloco de produção não amplia esse acesso a receitas de Criação ou processamento.
- Para `recipe-sauteed-chard`, Busca, Receitas e ficha da receita exibem e encontram **Acelga salteada** em pt-BR; o nome canônico em inglês é preservado. O nome anterior "Acelga Refogada" não precisa ser alternativa de busca. Os registros anteriores deste documento e de `refatoracao-catalogo.md` conservam o contexto histórico, não o nome atual de exibição.
- A substituição do termo de receita pelo do item limita-se ao par de acelga aprovado, identificado pelos termos e nomes esperados; não é uma regra geral para receitas de cozinha. Produtos distintos não devem ser fundidos; nomes legitimamente distintos de receitas e métodos devem continuar identificáveis. A proveniência original dos termos permanece no catálogo.

## Produção por tipo e Usos unificado (issue 216)

Esta decisão atualiza o acesso limitado à cozinha da issue 213, preservado acima como histórico. A ficha agrupa a produção do item individual em cozinha, processamento e Criação, exibindo por método ingredientes, quantidades, grupos, alternativas e equipamento aplicável disponível. O acesso à ficha de receita não se repete para o mesmo destino e a volta retorna ao item. Métodos distintos não são misturados e produtos homônimos com IDs diferentes não se fundem.

Usos reúne receitas nas quais o item é ingrediente, inclusive por grupo, e substitui o bloco separado de Uso artesanal. Fatos de processamento sem receita correspondente permanecem como texto, sem link inventado; os estados de fonte não informada e de ausência conhecida devem continuar distinguíveis. Os blocos têm superfície neutra, sem indicar prontidão, posse ou estoque; a aba Receitas conserva sua prontidão. O contrato contempla itens que são produto e ingrediente, ausência de receita e estados vazios, nos dois idiomas e em 360, 640 e 1280 px.

Exemplos de aceite: Kimchi de Abóbora mostra Abóbora em Conserva e Barril de envelhecimento em Processamento; Apiário mostra Madeira e Minério de bronze em Criação; Acelga salteada mostra ingredientes e utensílio em Produção na cozinha. Abóbora em Conserva leva a Kimchi de Abóbora uma única vez em Usos.

## Rastreabilidade

Os textos completos de RF-RD.1 a RF-RD.22, CA-RD.1 a CA-RD.22, RF-FU.1 a RF-FU.21, CA-FU.1 a CA-FU.20, RF-FT.1 a RF-FT.18 e CA-FT.1 a CA-FT.22 estavam em documentos de origem que não foram encontrados nesta migração. Este arquivo preserva as decisões e os textos aprovados que esses documentos declaram, e **não inventa** o texto dos requisitos e critérios originais.

Os critérios CA-REC.1 a CA-REC.18 deste arquivo são **derivados** das decisões aprovadas acima. Os CA-REC.19 a CA-REC.24 são da seção 4 e estão entregues pela T-54. Eles servem de critério observável até os originais serem recuperados ou substituídos. Quando os originais voltarem, eles prevalecem sobre os derivados.
