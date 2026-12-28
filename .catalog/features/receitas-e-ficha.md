# Receitas desbloqueadas (passo 1), ficha única do item e filtro de tipo nas Receitas

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-RD, CA-RD (passo 1); RF-FU, CA-FU (ficha única); RF-FT, CA-FT (filtro de tipo); CA-REC (novos, derivados — ver Rastreabilidade)

Este arquivo reúne três assuntos aprovados. Cada assunto repete as seções próprias.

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
- `src/types/player-state.ts`: o estado pessoal não tem campo de receitas desbloqueadas. Já existem inventário, utensílios possuídos, máquinas possuídas, níveis de Domínio e fazenda submarina.
- Catálogo: 524 receitas — 106 de cozinha (`cooking`), 108 de Criação (`crafting`), 310 de processamento (`processing`).

## Decidido

- Filtro da tela Receitas: "Apenas receitas que eu tenho" ou "Todas". Abre em "Todas". Combina com a busca por nome. Não grava a escolha. Ao reabrir a tela, volta a "Todas".
- Cozinha se marca na ficha da receita e na lista de Receitas. Sem marca, a receita conta como não possuída.
- O craft de laboratório, colheita, mina e missão usa a mesma marcação manual.
- Critério de "receita que ela tem":
  - Craft inicial conta como receita que ela tem.
  - Fazenda submarina conta quando já marcada.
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
- Nível de Domínio, fazenda submarina e máquinas possuídas, que já existem no estado pessoal.
- O catálogo já traz o tipo e o desbloqueio de cada receita (`kind`, `unlockKind` quando informado). Onde o catálogo não informa o desbloqueio, vale a marcação manual.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. A marca é dado pessoal e persiste pelo Repository. Quem decide se a receita conta como possuída é o Service. A UI mostra a marca e o filtro, sem classificar. Nada disso lê save no passo 1.

## Dependências

- A classificação de prontidão já publicada sustenta Prontas, Quase prontas e Bloqueadas.
- Cruza com a ficha única (assunto 2): se as duas entrarem, a lista de usos da ficha única herda a separação "tenho / não tenho".
- Independente de presentes e de PM-05.

## Perguntas abertas

Nenhuma no passo 1.

---

# 2. Ficha única do item

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-FU.1 a RF-FU.21, CA-FU.1 a CA-FU.20 (ver Rastreabilidade); CA-REC.9 a CA-REC.14 (derivados)

## Objetivo e limite

Uma ficha só, a do item. A ficha da receita deixa de ser tela.

## Situação atual

Conferido no código e no catálogo (`mvp-0.8.0`):

- `src/ui/item-sheet.tsx`: a ficha do item mostra os usos em que o item é ingrediente. Cada uso abre a ficha da receita (`onOpenRecipe`), com o texto atual "Abre a receita".
- `src/service/get-item.ts`: `usesFor` monta só os usos em que o item é ingrediente, pelo nome ou como membro de grupo genérico. Não há campo com a receita que produz o item.
- `src/types/catalog.ts`: `ItemSheet` tem `uses` e `artisanUses`; não tem a receita produtora. `RecipeSheet` é um tipo separado, da ficha da receita.
- `src/ui/RecipesScreen.tsx`: escolher uma receita na lista abre a ficha da receita.
- Catálogo: 1.097 itens. Contando o membro de grupo como ingrediente: 563 itens só são ingrediente, 353 só são produto, 153 são os dois e 28 não são nenhum dos dois. Há 17 itens com mais de uma receita de produção e 9 receitas cujo nome é diferente do nome do item produzido (em inglês ou em português).

## Decidido

- Produto mostra a receita que o produz. Ingrediente mostra os usos. Item que é os dois mostra os dois blocos. Várias receitas de produção aparecem todas. Nome diferente mostra o item e a receita.
- Na lista Receitas, escolher uma receita abre a ficha do item produzido. Cada uso abre a ficha do item produzido.
- Voltar devolve a origem. Os textos de voltar à busca, ao inventário e às receitas permanecem os atuais.
- Estoque, museu, oferta e preferência permanecem na ficha. Ingrediente específico continua editável. Grupo genérico continua grupo.

## Proposta

Nenhuma neste assunto.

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
- CA-REC.11: abrir um item que é produto e ingrediente mostra os dois blocos. Um dos 17 itens com mais de uma receita de produção mostra todas as suas receitas no bloco "Como obter", com o apoio "Este item pode ser obtido por mais de uma receita."
- CA-REC.12: numa das 9 receitas cujo nome difere do item produzido, a ficha mostra o item e a linha "Receita" com o nome da receita.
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
- Catálogo: 524 receitas — 106 de cozinha, 108 de Criação, 310 de processamento.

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

- CA-REC.15: abrir Receitas mostra o tipo "Todas" selecionado e os três blocos com as 524 receitas do catálogo distribuídas na prontidão de cada uma.
- CA-REC.16: escolher "Cozinha" mostra só as 106 receitas de cozinha, ainda separadas em Prontas, Quase prontas e Bloqueadas. Escolher "Criação" mostra só as 108; "Processamento", só as 310.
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

## Rastreabilidade

Os textos completos de RF-RD.1 a RF-RD.22, CA-RD.1 a CA-RD.22, RF-FU.1 a RF-FU.21, CA-FU.1 a CA-FU.20, RF-FT.1 a RF-FT.18 e CA-FT.1 a CA-FT.22 estavam em documentos de origem que não foram encontrados nesta migração. Este arquivo preserva as decisões e os textos aprovados que esses documentos declaram, e **não inventa** o texto dos requisitos e critérios originais.

Os critérios CA-REC.1 a CA-REC.18 deste arquivo são **derivados** das decisões aprovadas acima. Eles servem de critério observável até os originais serem recuperados ou substituídos. Quando os originais voltarem, eles prevalecem sobre os derivados.
