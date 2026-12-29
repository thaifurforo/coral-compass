# Inventário e busca

**Estado:** (a) entregue pela T-51 (issue 148). (b), (c) e (d) seguem em proposta: nada delas está aprovado para código.
**IDs:** RF-INV.1 a RF-INV.23, CA-INV.1 a CA-INV.23, P-INV-1 a P-INV-9. P-INV-1, P-INV-2 e P-INV-3 foram respondidas em 28/12/2026 (ver as seções (b) e (c)); P-INV-4 a P-INV-9 seguem abertas. PM-07 mantém o ID.

Quatro entregas separáveis, nesta ordem: (a) busca sem acento; (b) preferência na lista e filtro por preferência; (c) filtros de pendentes do museu e do templo; (d) PM-07, inventário por qualidade. Cada uma pode sair em pull request próprio.

Fatos do catálogo conferidos em `catalog/catalog.json` em 28/12/2026.

---

## (a) Busca sem acento

**Classificação:** enhancement · **Estado:** entregue pela T-51 (issue 148) · **IDs:** RF-INV.1 a RF-INV.4, CA-INV.1 a CA-INV.4

### Objetivo e limite

Achar item, item do estoque e receita sem digitar acento. Muda só a comparação de texto. Não muda a regra de nome nem a busca por trecho.

### Situação antes da T-51

- A mesma comparação estava copiada em `src/service/search-items.ts`, `src/service/inventory.ts` e `src/service/recipes.ts`. Todas faziam `trim()` e `toLocaleLowerCase()` e testavam trecho no nome em inglês e no pt-BR de `resolvedPtBrName` (`src/service/display-name.ts`).
- Nenhuma cópia tirava acento. "abo" não contém "abó", então Abóbora não aparecia. Antes da T-51, "abo" retornava 16 itens, todos por causa de Nabo, Quiabo, Naborinho ou "rabo" em nomes de borboleta e de cavalo-marinho.
- A ordenação alfabética já ignora acento (`compareAlphabeticOrder` em `src/service/item-list.ts`).
- Catálogo: 1.097 itens; 329 têm acento no nome pt-BR. Todos têm nome pt-BR resolvido (1.059 confirmados e 38 `game-shows-english`). Os 95 sem resolução são de NPC (73), grau (4), grupo de ingrediente (4) e tipo de item (14).

### Decidido

- "abo" exibe "Abóbora" (pedido da usuária).
- Busca em pt-BR só usa nome resolvido pela regra vigente. O nome em inglês continua pesquisável.

### Entregue

Uma função única no Service, em `src/service/search-text.ts`, entregue pela T-51:

- `normalizeSearchText(value)`: `trim()`, `toLocaleLowerCase()`, decomposição NFD e remoção das marcas de acento (`\p{M}`).
- `termMatchesSearch(term, query)`: compara a busca normalizada com o nome em inglês e com `resolvedPtBrName(term)`, ambos normalizados, por trecho.
- `searchItems`, `listInventory` e `searchRecipes` usam essa função. As três cópias locais saíram.

Efeito: "abo" passou de 16 para 21 itens. Entraram Abóbora, Abóbora-do-mar, Abóbora em Conserva, Kimchi de Abóbora e Torta de abóbora. "abobora" sem acento acha esses cinco itens.

### Requisitos

- RF-INV.1: busca de item, de estoque e de receita ignora acento e maiúscula, no nome em inglês e no nome pt-BR resolvido.
- RF-INV.2: a busca continua por trecho. "abo" continua achando Nabo.
- RF-INV.3: a normalização fica em um só módulo do Service. A UI não normaliza.
- RF-INV.4: nome pt-BR sem resolução segue fora da busca em pt-BR.

### Critérios de aceite

- CA-INV.1: na Busca, com "abo", a lista inclui Abóbora, Nabo e Quiabo.
- CA-INV.2: "abobora" e "ABÓBORA" retornam os mesmos cinco itens.
- CA-INV.3: na aba Receitas, "abobora" acha "Torta de abóbora" (cozinha) e "Kimchi de Abóbora" (processamento).
- CA-INV.4: no Inventário, "abo" lista só itens com quantidade maior que zero.

### Dados necessários

Nenhum. Usa `nameEn`, `namePtBr` e `ptBrStatus` já publicados.

### Camadas e estado pessoal

Service (função única) → Runtime → UI. Não grava estado pessoal.

### Dependências

Nenhuma.

### Perguntas abertas

Nenhuma.

---

## (b) Preferência na lista e filtro por preferência

**Classificação:** enhancement · **Estado:** proposta, com P-INV-1 e P-INV-2 decididas em 28/12/2026 · **IDs:** RF-INV.5 a RF-INV.9, CA-INV.5 a CA-INV.9

### Objetivo e limite

Trocar vender, manter ou sem preferência direto na lista do Inventário, e filtrar a lista pela preferência. Não muda regra de preço nem dado do catálogo.

### Situação atual

- A preferência só muda na ficha (`src/ui/item-sheet.tsx`), em três botões com `aria-pressed`. A Busca mostra o texto da preferência (`src/ui/search-screen.tsx`). O Inventário não mostra nada.
- Gravada em `PlayerState.preferences` e alterada por `applyPreference` (`src/service/personal-marks.ts`). Ausência significa sem preferência.
- Filtros atuais: `typeFilter`, `groupFilter` e `sort` em `ItemListControls` (`src/types/catalog.ts`). Ficam na sessão do Runtime (`src/runtime/item-list-controls.ts`), não persistem e voltam a Todos ao reabrir.
- O bloco de selects (`src/ui/ItemListControlsPanel.tsx`) é o mesmo na Busca e no Inventário.

### Decidido

- Na lista do Inventário, controle de vender, manter ou sem preferência por item. Decidido em 28/12/2026: o controle fica só no Inventário (P-INV-2). A forma (A, B ou C, abaixo) segue em proposta, com recomendação A.
- Filtro com Vender, Manter, Sem preferência e Todos, com seleção múltipla. Todos é único. Decidido em 28/12/2026: o filtro também vale na Busca (P-INV-1).
- Os botões da ficha precisam diferenciar o marcado (`interface-visual.md`, seção 5).

### Proposta

**Forma do controle por item.** Três opções:

A. Três botões compactos, um por valor (grupo segmentado):

```
Abóbora   [Vender] [Manter] [Sem preferência]   [−] 12 [+]
```

B. Botão único que alterna (sem preferência → vender → manter → sem preferência):

```
Abóbora   [Preferência: Sem preferência]   [−] 12 [+]
```

C. Menu (select nativo) por linha:

```
Abóbora   [Preferência ▾ Vender]   [−] 12 [+]
```

**Recomendação: A.** O estado aparece de relance e um toque troca o valor. Usa o mesmo grupo da ficha e o ToggleGroup previsto em `../engineering/tailwind-shadcn.md`. B esconde o estado no texto e pode exigir dois toques. C esconde as opções atrás de um toque e repete um select em cada linha.

*Acessibilidade e celular (A):* `role="group"` com o nome do item no `aria-label`; `aria-pressed` em cada botão; exatamente um marcado; 40px no mínimo. Em 360px, o grupo ocupa a linha abaixo do nome. O marcado usa preenchimento, peso 700 e check, nunca só cor.

*Filtro:*

- Todos é exclusivo: marcar Todos limpa os outros; marcar qualquer valor desmarca Todos.
- Valores marcados se combinam com OU. Vender + Sem preferência lista itens com preferência vender ou sem preferência.
- Desmarcar o último valor marcado volta a Todos.
- Entre filtros diferentes vale E: preferência, tipo, grupo, nome e pendentes.
- Modelo: `preferenceFilter: Array<'sell' | 'keep' | 'none'>` em `ItemListControls`; lista vazia equivale a Todos.
- Não persiste e não entra na exportação, como os filtros atuais.

Vale também na Busca: decidido (P-INV-1). O bloco é compartilhado e o filtro só lê `preferences`.

### Requisitos

- RF-INV.5: cada linha do Inventário mostra o grupo Vender, Manter e Sem preferência, com exatamente um marcado. Só o Inventário tem esse controle por linha (decidido, P-INV-2); a Busca mostra só o texto da preferência.
- RF-INV.6: trocar o valor usa `applyPreference`; sem preferência grava ausência; a troca vale na hora e persiste.
- RF-INV.7: o marcado se diferencia por preenchimento, peso e check. Rótulos atuais, sem texto novo.
- RF-INV.8: filtro de preferência com seleção múltipla; Todos exclusivo. O filtro vale no Inventário e na Busca (decidido, P-INV-1).
- RF-INV.9: o filtro é de sessão e não grava no estado pessoal nem no arquivo.

### Critérios de aceite

- CA-INV.5: Abóbora com Vender gravada: Vender marcado com check, os outros dois não. Clicar Manter move o marcado na hora. Recarregar mantém Manter.
- CA-INV.6: com Vender no filtro, a lista mostra só itens com Vender. Somar Sem preferência mostra os dois grupos. Desmarcar os dois volta a Todos e à lista completa. O mesmo filtro funciona na Busca (P-INV-1), sem o controle por linha.
- CA-INV.7: com Todos marcado, clicar Manter tira Todos. Clicar Todos com outros marcados deixa só Todos.
- CA-INV.8: Vender com um tipo publicado mostra só itens que atendem aos dois.
- CA-INV.9: no celular de 360px, o grupo ocupa a linha, cada botão tem pelo menos 40px de altura e o check continua visível.

### Dados necessários

Nenhum dado novo. Usa `preferences`.

### Camadas e estado pessoal

Types: `ItemListControls.preferenceFilter`. Service: `matchesPreferenceFilter`, usado em `listInventory` e em `searchItems`. Runtime: `setItemListControls` já cobre. UI: grupo na linha do Inventário e um bloco de filtro com Todos. Estado pessoal não muda.

### Dependências

A base Tailwind/shadcn é opcional: sem ela, o grupo sai com CSS próprio, como em `interface-visual.md`.

### Decisões de 28/12/2026

- **P-INV-1 (filtro de preferência na Busca):** sim. O filtro vale na Busca e no Inventário.
- **P-INV-2 (controle por linha na Busca):** não. O controle por linha fica só no Inventário. A Busca segue com texto e ficha.

### Perguntas abertas

Nenhuma nesta seção.

---

## (c) Filtros de pendentes do museu e do templo

**Classificação:** feature · **Estado:** proposta, com P-INV-3 decidida em 28/12/2026 · **IDs:** RF-INV.10 a RF-INV.14 e RF-INV.22 a RF-INV.23; CA-INV.10 a CA-INV.14 e CA-INV.20 a CA-INV.23

### Objetivo e limite

Mostrar o que falta no museu e no templo. Na Busca, a lista cobre todo o catálogo. No Inventário, cobre só o estoque, para lembrar o que a jogadora já tem e ainda não doou ou ofertou. Não muda marcação, catálogo nem exportação.

### Situação atual

- Museu: `museumMarks` e `museumDonatable`. A Busca devolve `museum` só para doáveis. Não há filtro.
- Templo: `offeringMarks` (uma marca por oferta). A ficha lista as ofertas de cada item. Não há visão de pendentes.
- O Inventário lista só quantidade maior que zero (PM-02). Um filtro ali cobriria só o estoque.
- Catálogo: 340 itens doáveis; 124 itens distintos em 25 ofertas (126 vínculos). Dos 340 doáveis, 29 estão em oferta; dos 124, 95 não são doáveis.
- Dois itens estão em duas ofertas: Manga (Planta frutífera, prata; Oferenda ao Rei Tan, ósmio) e Galanthus (Sesajen de Inverno; Plantações Raras, ósmio).
- Três das 28 ofertas não têm item no catálogo: Artesanato Básico, Gemas Preciosas e Oferenda ao Mestre das Gosmas.

### Decidido

Visualização que filtre itens doáveis ao museu ainda não doados, e itens ofertáveis no templo ainda não ofertados.

Decidido em 28/12/2026 (P-INV-3, mudou): os dois filtros ficam na Busca e no Inventário.

- Busca: mostra o catálogo inteiro, com ou sem estoque.
- Inventário: mostra só os itens com quantidade maior que zero. Serve para lembrar o que já está em estoque e ainda não foi doado ou ofertado.
- A tela deixa claro o alcance (RF-INV.22).

### Proposta

- **Museu pendente:** item com `museumDonatable` e sem marca de doação. Hoje: 340.
- **Templo pendente:** item que aparece em pelo menos uma oferta com marca não concluída. A marca é por oferta. Item em várias ofertas segue pendente enquanto uma delas estiver aberta e só fica concluído quando todas estiverem marcadas. Hoje: 124.
- **Onde fica:** na Busca, com campo vazio, que já lista o catálogo inteiro. No Inventário, os mesmos dois filtros, com alcance só do estoque (quantidade maior que zero). Dois filtros separados, "Museu: pendentes" e "Templo: pendentes", combinados entre si e com os demais filtros.
- **Quantidade (proposta):** o item aparece com qualquer quantidade maior que zero. A quantidade exigida pela oferta aparece como texto na linha, por exemplo "Oferta pede 8 de Ósmio". A UI não compara essa quantidade com o estoque.
- **Contagens:** o Service calcula e devolve. A UI só mostra.
- **Exemplos:**
  - Âmbar (Amber) é doável e não está em oferta: entra no museu pendente e fica fora do templo.
  - Carpa koi é doável e está em Peixes de Água Doce: entra nos dois filtros. Marcar a doação tira só do museu.
  - Manga sai do templo pendente só quando Planta frutífera e Oferenda ao Rei Tan estiverem concluídas.
- As três ofertas sem item ficam fora dos filtros, porque não têm item para marcar (P-INV-4).

### Requisitos

- RF-INV.10: "Museu: pendentes" lista só itens doáveis sem marca de doação.
- RF-INV.11: "Templo: pendentes" lista itens com pelo menos uma oferta não concluída.
- RF-INV.12: na Busca, os dois filtros cobrem o catálogo inteiro, com ou sem estoque. No Inventário, cobrem só itens com quantidade maior que zero (decidido, P-INV-3).
- RF-INV.13: os filtros combinam entre si e com nome, tipo, grupo, preferência e ordenação. Não persistem.
- RF-INV.14: a regra de pendente é do Service. A UI não decide doação nem oferta.
- RF-INV.22 (decidido, P-INV-3): cada tela de pendentes mostra o alcance em texto: "Mostrando todo o catálogo." na Busca e "Mostrando só itens do seu estoque." no Inventário.
- RF-INV.23 (proposta, P-INV-3): no filtro de templo, cada linha mostra a quantidade exigida por cada oferta aberta como texto. A UI não compara com o estoque.

### Critérios de aceite

- CA-INV.10: sem marcas, "Museu: pendentes" com campo vazio, na Busca, lista 340 itens. Marcar Âmbar como doado tira Âmbar desse filtro; sem filtro, Âmbar segue na lista com a marca de doado.
- CA-INV.11: Manga só sai de "Templo: pendentes" depois de marcar as duas ofertas. Marcar uma só mantém Manga pendente.
- CA-INV.12: Carpa koi aparece nos dois filtros. Marcar a doação tira só do museu.
- CA-INV.13: na Busca, Âmbar com quantidade zero aparece no filtro de museu. No Inventário, o mesmo item com quantidade zero não aparece (CA-INV.21).
- CA-INV.14: "Museu: pendentes" com Vender lista só doáveis com preferência vender e sem marca.
- CA-INV.20 (proposta, P-INV-3): no Inventário, "Templo: pendentes" lista Manga se a quantidade for maior que zero. A linha mostra "Oferta pede 8 de Ósmio" como texto e não compara com o estoque.
- CA-INV.21 (proposta, P-INV-3): no Inventário, "Museu: pendentes" não lista Âmbar com quantidade zero; com quantidade 4, lista.
- CA-INV.22 (proposta, P-INV-3): na Busca, o mesmo filtro lista Âmbar com quantidade zero e mostra "Mostrando todo o catálogo."; no Inventário, mostra "Mostrando só itens do seu estoque.".
- CA-INV.23 (proposta, P-INV-3): no Inventário, Manga com quantidade maior que zero e as duas ofertas concluídas não aparece em "Templo: pendentes".

### Dados necessários

Nenhum dado novo. `museumDonatable`, `templeOfferings` e `offeringRequirements` já existem. Marcas em `museumMarks` e `offeringMarks`.

### Camadas e estado pessoal

Service: regra de pendente e contagem, em `src/service/personal-marks.ts` ou módulo próprio. Runtime: flags de sessão em `ItemListControls`. UI: dois checkboxes no bloco de filtros, na Busca e no Inventário, com o texto de alcance. Estado pessoal e exportação não mudam.

### Dependências

Marcas de museu e de templo já existem (PRD, RF-04 e RF-05). Não depende de PM-05 nem de PM-07.

### Decisões de 28/12/2026

- **P-INV-3 (onde ficam os filtros de pendentes):** na Busca e no Inventário. Na Busca, o catálogo inteiro; no Inventário, só o estoque. A tela deixa claro o alcance (RF-INV.12 e RF-INV.22). Esta resposta muda a recomendação anterior, que dizia só Busca.

### Textos (rascunho)

| Uso | pt-BR | English |
|---|---|---|
| Alcance na Busca | Mostrando todo o catálogo. | Showing the whole catalog. |
| Alcance no Inventário | Mostrando só itens do seu estoque. | Showing only items in your stock. |
| Exigência da oferta | Oferta pede {quantidade} de {qualidade}. | Offer needs {quantity} {quality}. |

### Pendência futura (feature, sem requisito detalhado)

Um alerta de que há item no estoque que pode ser doado ao museu ou ofertado no templo e ainda não foi marcado. Fica registrado como pendência. Não tem RF nem CA até ser aprovado.

### Perguntas abertas

- **P-INV-4.** As três ofertas sem item. Recomendação: a ingestão confere na wiki se faltam itens. Até lá, essas ofertas ficam fora dos filtros e das contagens, e a tela não mostra zero pendente para elas.

---

## (d) PM-07 — Inventário por qualidade

**Classificação:** feature · **Estado:** proposta, depende de acordo com PM-05 sobre a quantidade gravada · **IDs:** PM-07, RF-INV.15 a RF-INV.21, CA-INV.15 a CA-INV.19

### Objetivo e limite

Separar o estoque de itens com qualidade em Básico, Bronze, Prata, Ouro e Ósmio, com total e subdivisão. Não calcula oferta, não marca oferta sozinho e não muda preço.

### Situação atual

- `PlayerState.inventory` é `Record<string, number>`: um inteiro por item (`src/types/player-state.ts`). Lido com `readNumberRecord` (`src/repository/player-state-store.ts`). `PERSONAL_SCHEMA_VERSION` é 2 (`src/config/app.ts`).
- O estoque é lido em `stockOf` (`src/service/recipes.ts`), `listInventory` (`src/service/inventory.ts`), `searchItems` (`src/service/search-items.ts`) e `applyInventoryQuantity`.
- Catálogo: 265 itens com qualidade, todos vendáveis, com preço em Basic, Bronze, Silver, Gold e Osmium. 832 sem qualidade, dos quais 204 vendáveis com preço único.
- Qualidades em pt-BR: Básico, Bronze (o jogo mostra em inglês), Prata, Ouro e Ósmio.
- Ofertas que exigem qualidade: 27 linhas (Ósmio 13, Prata 11, Bronze 3) em 26 itens. Sete delas são de itens sem qualidade: Geleia de durião, Geleia de mangostim, Leite grande, Leite de búfala grande, Queijo redondo de búfala fermentado, Ovo de avestruz centenário grande e Maionese grande de avestruz.
- `RecipeIngredient` não tem qualidade. Exportação (`src/service/personal-file.ts`) copia `inventory`; importação aceita schemas 1, 2 e o atual.

### Decidido

- Inventário por qualidade: bronze, prata, ouro e ósmio.
- Visão geral que soma todas e subdivisão com a quantidade de cada uma.
- Básico faz parte do modelo.

### Proposta

1. **Item com qualidade (265):** seis parcelas: Básico, Bronze, Prata, Ouro, Ósmio e **Sem qualidade informada**. A parcela "Sem qualidade informada" recebe o total antigo. O total antigo nunca vira Básico.
2. **Item sem qualidade (832):** campo único, como hoje.
3. **Total:** soma das parcelas. Não é gravado separado.
4. **Schema 3:** `inventory` continua com a quantidade sem qualidade. Novo `inventoryByQuality`, só para itens com qualidade, com as chaves basic, bronze, silver, gold e osmium. Assim a importação do schema 2 não converte nada: o valor antigo já fica em `inventory`.
5. **Validação:** chave fora das cinco, valor que não seja inteiro maior ou igual a zero, ou parcela em item sem qualidade: arquivo recusado e estado atual mantido.
6. **Efeitos:**
   - Receitas: o estoque de um item é o total. Prontas, quase prontas e bloqueadas não mudam nos casos atuais.
   - Ofertas: a marca continua manual. A exigência de qualidade aparece como texto, junto com a quantidade por qualidade.
   - Ordenação por quantidade e aba Presentes usam o total. Valor de venda não muda.
   - PM-05: a soma do save entra em "Sem qualidade informada" (P-INV-5). RF-PM-05.8 diz que o schema "permanece um inteiro por item"; passa a valer só para essa parcela.
   - Se aprovado, mudam PRD (§2 e §9), RF-08, CA-43, `domain.md` e `interface.md`.

**Linha do Inventário, fechada (item com qualidade):**

```
[ícone] Abóbora · Total 12                                 [Ver qualidades]
        [Vender] [Manter] [Sem preferência]
```

**Linha aberta:**

```
[ícone] Abóbora · Total 12                                 [Fechar]
  Básico  [−] 5 [+]    Bronze [−] 3 [+]    Prata [−] 2 [+]
  Ouro    [−] 1 [+]    Ósmio  [−] 0 [+]
  Sem qualidade informada [−] 1 [+]
        [Vender] [Manter] [Sem preferência]
```

No celular, as parcelas ficam uma por linha, cada uma com a sua caixa de quantidade. O total é texto, sem campo: a quantidade muda por parcela.

**Item sem qualidade (como hoje):**

```
[ícone] Âmbar                                              [−] 4 [+]
        [Vender] [Manter] [Sem preferência]
```

**Ficha do item:** mesmo total e subdivisão, com a visão geral. **Ficha da receita:** o ingrediente com qualidade mostra o total em texto e um link para a ficha do item, onde a quantidade é editada. Isso altera CA-101 (ver P-INV-9).

### Requisitos

- RF-INV.15: item com qualidade mostra seis parcelas e o total, que é a soma delas.
- RF-INV.16: item sem qualidade mostra um campo, como hoje.
- RF-INV.17: a migração do schema 2 grava o valor antigo em "Sem qualidade informada" e nunca em Básico.
- RF-INV.18: receitas, busca, ordenação por quantidade e aba Presentes usam o total.
- RF-INV.19: a quantidade por qualidade não marca oferta.
- RF-INV.20: exportação inclui `inventoryByQuality`. Importação aceita schemas 1, 2 e 3, e recusa arquivo inválido.
- RF-INV.21: a exigência de qualidade de oferta aparece como texto. A UI não compara qualidades.

### Critérios de aceite

- CA-INV.15: Abóbora com 12 no estoque antigo. Após importar schema 2, mostra Total 12 e "Sem qualidade informada" 12; Básico 0.
- CA-INV.16: Abóbora com Básico 5, Bronze 3, Prata 2, Ouro 1, Ósmio 0 e sem qualidade 1 mostra Total 12. Uma receita que pede 10 de Abóbora conta 12 em estoque.
- CA-INV.17: Âmbar, sem qualidade, com 4: uma caixa de quantidade, sem parcelas.
- CA-INV.18: Manga com Ósmio 3 e Prata 5 mostra Total 8. A oferta Oferenda ao Rei Tan pede 8 de Ósmio; a tela mostra a exigência e Ósmio 3; a marca da oferta continua desmarcada até a jogadora marcar.
- CA-INV.19: arquivo schema 3 com parcela de qualidade em Âmbar é recusado; o estado atual permanece.

### Dados necessários

- Qualidades pt-BR (`kind` quality), já publicadas.
- Confirmação das sete linhas de oferta sem qualidade (P-INV-7).
- Formato do save por qualidade (P-INV-5).

### Camadas e estado pessoal

Types: `PlayerState.inventoryByQuality`, com `QualityId` já existente. Config: `PERSONAL_SCHEMA_VERSION` 3 e leitura do schema 2. Repository: leitura e gravação. Service: total, parcelas e validação em `inventory.ts`. Runtime: `applyInventoryQuantity` recebe qualidade. UI: linha do Inventário, ficha do item e ficha da receita. Exportação: `personal-file.ts`.

### Dependências

- Acordo com PM-05 antes de qualquer código (`roadmap.md`, ordem 5). PM-05 está aprovada e ainda não entregue.

### Perguntas abertas

- **P-INV-5.** Como o save grava a quantidade por qualidade? Recomendação: se o save não separar qualidade, a sincronização grava em "Sem qualidade informada" a soma do save menos as parcelas manuais (mínimo zero), para o total bater com o save. Se separar, cada parcela recebe o seu valor. Precisa de ok.
- **P-INV-6.** A oferta que pede Prata aceita Ouro e Ósmio? Recomendação: não comparar por enquanto. A exigência fica como texto até o jogo ou a wiki confirmar a regra.
- **P-INV-7.** Sete linhas de oferta pedem qualidade em item sem qualidade. Recomendação: validar na ingestão antes de PM-07. Até lá, o item mostra campo único e a exigência como texto.
- **P-INV-8.** A visão geral é por item ou um panorama de todo o estoque? Recomendação: por item, na linha aberta e na ficha. Panorama fica para depois.
- **P-INV-9.** A ficha da receita edita parcela? Recomendação: não. Mostra o total e leva à ficha do item. Altera CA-101.
