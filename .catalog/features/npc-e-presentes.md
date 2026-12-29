# NPC e presentes

**Classificação:** enhancement
**Estado:** proposta, com decisões de 28/12/2026. Os requisitos que seguem exatamente uma decisão estão marcados como decidido no texto; o restante é proposta até a usuária dar ok.
**IDs:** RF-PN.1 a RF-PN.20, CA-PN.1 a CA-PN.18 (proposta; RF-PN.7, RF-PN.20 e RF-PN.6 seguem decisões); RF-PRE, CA-PRE (novos, proposta — completude dos presentes); P-PN1, P-PN4, P-PN5, P-PN7 e P-PRE1 respondidas em 28/12/2026; P-PN2, P-PN3 e P-PN6 abertas

## Objetivo e limite

A aba Presentes segue o padrão da Busca, com lista de NPCs, busca, filtro namorável e ficha do NPC. Este arquivo também acrescenta a completude dos presentes: todo item que a wiki lista para um NPC nos quatro graus existe no catálogo e aparece na aba e na ficha do item. A completude tem duas entregas: (a) publicar as preferências universais já capturadas, sem esperar nova captura; (b) completar com a captura prévia de 28/12/2026, pela ingestão.

A captura prévia dos dados da wiki que sustenta a completude fica em `../data/scrape-previo.md`. Este módulo só referencia essa captura; ela não é repetida aqui.

## Situação atual

Conferido no código e no catálogo (`catalog/catalog.json`, versão `mvp-0.8.0`):

- `src/ui/GiftsScreen.tsx`: a aba Presentes usa um `select` com os NPCs e o placeholder "Escolha um NPC". Não há busca por nome, não há filtro namorável e os NPCs não ficam listados à vista. Depois da escolha, mostra os grupos por grau, só com itens do catálogo; grupo vazio fica oculto; item em estoque aparece em cor plena e fora de estoque em cinza. Clicar no item abre a ficha do item, e voltar devolve Presentes com o NPC ainda escolhido.
- `src/ui/item-sheet.tsx`: no bloco Presentes de NPC, cada linha é só texto "nome · grau". O nome não é botão, não há tag namorável e não há ilustração do NPC.
- `src/service/gift-consult.ts`: `listGiftNpcs` devolve só id e nome já resolvido, sem busca, sem filtro, sem fato namorável e sem ilustração. `getNpcGifts` e `giftPreferencesForItem` ignoram qualquer preferência cujo item não esteja no catálogo e qualquer grau fora dos quatro nomeados.
- `src/types/catalog.ts`: `CatalogNpc` é só `{ id, termId }`. Não há campo namorável nem campo de imagem. `GiftPreferenceGrade` é `'love' | 'like' | 'dislike' | 'hate'` — quatro graus, sem neutro.
- `src/config/gift.ts`: `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` é `false`. Com o escopo "só presentes conhecidos", a tela mostra o aviso de leitura de save e nenhuma preferência.
- Catálogo: 73 NPCs e 1.645 preferências de presente — 601 ama (`love`), 191 gosta (`like`), 340 não gosta (`dislike`), 513 odeia (`hate`). Os 394 itens distintos das preferências estão todos no catálogo. As notas do catálogo registram a regra da ingestão: grau neutro não entra, e só entra presente cujo item já está no catálogo.
- Os 73 nomes de NPC estão com nome em português não confirmado (`namePtBr` nulo nos 73 termos).
- Não há ficha do NPC aberta pela aba nem pelo bloco da ficha do item. O único destino hoje é a ficha do item.

### Completude dos presentes hoje

Causa principal encontrada na captura local: a ingestão descarta a preferência `universal`. Em `scripts/wiki-npc-gift-utils.mjs`, `SKIP_NPC_TOKENS` inclui `universal` (junto de `everyone`, `all`, `every villager`, `every character`), e `resolveNpcId` devolve nulo para esses tokens — eles nunca viram preferência no catálogo.

- Na captura de 28/12/2026 há **443 itens** com preferência universal nos graus visíveis — 381 em gosta (`like`), 58 em não gosta (`dislike`), 4 em odeia (`hate`) e 0 em ama (`love`). (A captura antiga dava 441; a diferença são `polyphemus-moth` e `silver-arowana`, que não estavam capturados antes. Ver `scrape-previo.md`.) São itens que a wiki declara para todos os NPCs (com as exceções explícitas do item, ver RF-PRE), mas que hoje não aparecem para ninguém por causa desse descarte.
- Destes 443, **139 não têm nenhuma preferência no catálogo hoje**. Os demais têm só os fatos explícitos por NPC já publicados; falta a parte universal.
- A regra "só entra presente cujo item já está no catálogo" continua como causa secundária: item fora do catálogo fica invisível nas duas telas.
- Outros **547 itens do catálogo não têm nenhum grau de presente capturado** na captura antiga (situação histórica): 520 cuja página não foi capturada, 22 com página capturada sem o bloco `Gifting` e 5 com o bloco vazio. Na captura de 28/12/2026, **517 itens do catálogo não têm página oficial de mesmo nome**; é o que resta desse problema, e a regra por par (Decidido) cobre esses itens pela Fandom. A resposta só vem com a ingestão da captura prévia (entrega b).

Na captura de 28/12/2026, o campo `dateable` foi lido em 91 páginas de personagem. No catálogo, 30 entradas têm `Yes`, mas são 29 pessoas (Miranjani e Princess Miranjani são uma só); a wiki também marca `Raina` como namorável, e ela não está no catálogo. Nenhuma página traz `No`: campo vazio é desconhecido, não "não" (RF-PN.6).

## Decidido

Intenção aprovada no pedido de 28/12/2026. Decisões de 28/12/2026 (a usuária respondeu as perguntas abaixo):

- P-PN1: clicar no NPC abre a ficha dele (lista e bloco de presentes).
- P-PN4: NPC sem o fato de namorável aparece só em Todos. "Sem informação" não é opção do filtro.
- P-PN5: a ficha do NPC tem ilustração, nome, tag de namorável, presentes e aniversário (estação e dia). Sem dado, "não informado". Aniversário entra no recorte; a frase que o excluía sai.
- P-PRE1: presentes próprios primeiro e os que valem para todos recolhidos; na ficha do item, "Todos gostam, exceto …".

Intenção aprovada, continua valendo:

- Lista de Presentes no padrão da Busca: todos os NPCs visíveis, busca pelo nome, filtro namorável ou não.
- Na ficha do item, tag só no NPC namorável, ao lado do nome, e link para a página do NPC.
- Ilustração representativa do NPC na aba Presentes, na ficha do NPC e dentro do bloco Presentes de NPC da ficha do item.
- Os quatro graus entram: ama, gosta, não gosta, odeia. O grau neutro continua oculto, como já é a regra vigente.
- Validar tudo o que está na lista de presentes dos NPCs na wiki, carregar o que falta para o catálogo e exibir. Descobrir se há categoria inteira de item que não estava sendo listada, e por quê.

### Fonte dos presentes, por par personagem × item (P-PN7, decidido em 28/12/2026)

A usuária respondeu "ok conforme recomendação". A regra vale só para presentes e é aplicada a cada par personagem × item, nesta ordem:

1. Grau próprio do personagem informado na wiki oficial: vale a oficial.
2. A oficial só tem a regra geral do item, ou nada, e a Fandom informa grau próprio do personagem: vale a Fandom. Na Fandom, "grau próprio" é um grau do personagem diferente da regra geral da Fandom para o item. A Fandom lista quase todo personagem em quase todo item (522 de 525 para o Gort), por isso uma listagem igual à regra geral não conta como próprio. Quando a Fandom não tem regra geral para o item, qualquer grau listado para o personagem conta como próprio.
3. A oficial não informa regra geral do item (por exemplo, os kimchis): vale a regra geral da Fandom.
4. As duas têm regra geral e discordam (cevada, trigo, soja): vale a oficial, e o par entra na lista de conferência no jogo.
5. Gort: só a Fandom. Vale o grau que a Fandom lista para ele; se ela não lista, vale a regra geral da Fandom; sem nenhuma das duas, fica sem informação. Não herda a regra oficial.

Quando as duas regras gerais coincidem e não há grau próprio, vale a regra geral oficial, que a Fandom confirma.

Regras ligadas:

- Cada fato guarda a fonte (`oficial` ou `fandom`) e se é grau próprio ou regra geral.
- Neutro continua oculto, mas anula o geral: se o grau escolhido for neutro, o par não recebe a regra geral.
- Conflito interno da Fandom: `fairy rose` tem gosta e ama para Miranjani. Entra na lista de conferência; até a conferência, o par não é publicado (proposta da recomendação).
- Lista de conferência no jogo: os 16 itens com regra geral discordante entre as fontes, mais `fairy rose` × Miranjani. Os 16 são amaranth, barley, barley beer, beer, coffee, daffodil, green tea, helixpur blossom honey, large gesha coffee, mango, marinethorn blossom honey, papaya juice, petalia honey, pickled eggplant, soybean e wheat.
- Os 48 itens com regra geral diferente entre as fontes são: 16 discordantes (lista de conferência), 29 com regra só na Fandom (passo 3) e 3 com regra só na oficial, porque a Fandom não tem regra geral para eles (pear juice, plum jam e sea spud jam). A tabela está em `../data/scrape-previo.md`.
- Item sem página oficial de mesmo nome segue os passos 2 e 3, porque a oficial não informa nada sobre ele. São 517 itens do catálogo nessa situação, dos quais 415 têm presente na Fandom. É a maior mudança desta regra. A captura não confirma se a ausência é real para todos; `catalog/README.md` confirma só para `Amber`. Conferir antes de publicar.
- Gort fica sem informação em 153 itens do catálogo: 150 sem nenhum dado de presente na Fandom e 3 (pear juice, plum jam e sea spud jam) em que a Fandom não lista Gort nem tem regra geral.
- Cada fato publicado guarda a fonte. Ícone, nome e tipo não mudam com esta regra.

Exemplos com dado das duas fontes:

- **Almond flour:** oficial e Fandom dão regra geral gosta, sem grau próprio na oficial. Vale gosta para todos os personagens do escopo; Gort gosta pela Fandom (passo 5).
- **Artichoke:** regra geral gosta nas duas. Oficial: Jack ama, Leah, Raj e Scott não gostam, Macy e Pablo são neutros (passo 1; neutros ocultos). Os demais gostam pela regra geral oficial. Gort gosta pela Fandom (passo 5).
- **Artichoke kimchi (kimchi):** oficial não tem regra geral; Fandom dá gosta. Oficial: Anne, Jack e Lily amam, e Aaliyah odeia (passo 1). Os demais gostam pela regra geral da Fandom (passo 3). Gort gosta pela Fandom (passo 5).
- **Barley (cevada):** oficial dá gosta; Fandom dá não gosta. As regras discordam (passo 4): vale gosta para os personagens do escopo, e o par entra na lista de conferência. Gort não gosta, pela Fandom (passo 5).
- **Giant isopod (gigante):** sem página oficial de mesmo nome (ver a regra sobre item sem página). Fandom dá regra geral não gosta. Agung e Miranjani odeiam, por grau próprio da Fandom diferente da regra geral (passo 2). Os demais não gostam (passo 3). Gort não gosta (passo 5).

Regras que continuam valendo:

- Nome do jogo em português é o texto do jogo. Sem confirmação, a tela mostra o inglês e avisa. A UI não traduz. "Namorável" só entra como texto de jogo se a fonte for o jogo; senão, fica em inglês com aviso, ou como texto de interface se a usuária escolher que a tag é rótulo da tela.
- Persistência pelo Repository. Regra no Service. A UI não decide se o NPC é namorável, não escolhe a ilustração pelo id e não monta o destino do link pelo id.
- A ilustração representativa do NPC é asset do jogo vindo da wiki preferida na ingestão, como o ícone do jogo. A consulta não lê a wiki. Sem ilustração no catálogo, o nome continua visível e a tela avisa.
- A preferência neutra continua oculta.
- O escopo wiki / save-known permanece. Esta melhoria não lê save.

## Proposta

### Lista da aba Presentes

- Campo vazio lista todos os NPCs publicados no catálogo de presentes, em A a Z pelo nome já mostrado, com desempate pelo id. O `select` deixa de ser a única forma de achar o NPC.
- Cada linha mostra a ilustração representativa e o nome do NPC, no mesmo padrão da linha da Busca (ícone + nome). A ilustração não recebe a escala de cinza de estoque; a cor plena continua só nos itens, porque a linha não é item de inventário.
- Sem ilustração ingerida, a linha mostra o nome e o aviso, sem imagem quebrada.
- Busca e filtro namorável se combinam. Um controle não descarta o outro.
- O filtro escolhe um valor por vez, com Todos: Todos, namorável, não namorável. Abre em Todos. Não grava. Ao reabrir, volta a Todos.
- NPC sem o dado de namorável na fonte aparece em Todos e não entra em namorável nem em não namorável.
- Clicar no NPC da lista abre a ficha do NPC (decidido, P-PN1). Voltar devolve Presentes, com busca e filtro ainda nesta sessão, como a Busca devolve a sua lista.
- A lista vazia por busca ou filtro mostra estado vazio e não inventa NPC.

Correção da contradição do filtro: um trecho da proposta antiga dizia três opções (Todos, namorável, não namorável) e outro listava "Sem informação" como se fosse uma quarta opção. Nesta proposta, o filtro tem **três opções**. "Sem informação" não é opção do filtro: é só o estado do fato quando a fonte não informa, e esse NPC aparece apenas em Todos (decidido, P-PN4). RF-PN.3, RF-PN.6 e CA-PN.3, CA-PN.4 já dizem isso. A linha "Sem informação" foi retirada da tabela de textos.

### Ficha do NPC

- Tela nova, no mesmo espírito da ficha do item: a UI mostra o que o Service já resolveu.
- Mostra a ilustração representativa ao lado do nome, antes da tag e dos grupos de presentes.
- Conteúdo mínimo: ilustração representativa, nome do NPC, aviso de português não confirmado, tag "Namorável" somente quando o fato for verdadeiro, aniversário (estação e dia, ou "Não informado" quando a fonte não tiver dado), e os grupos de presentes que hoje aparecem depois do `select` (graus, itens, estoque, abrir a ficha do item). Com a completude, cada NPC passa a ter centenas de itens em "gosta" pelas preferências universais: dentro de cada grau, os presentes **próprios** do NPC aparecem primeiro e os que **valem para todos** aparecem depois, recolhidos (decidido, P-PRE1).
- Sem ilustração ingerida, mantém nome, tag, aniversário e grupos, com o aviso de ilustração ausente.
- Voltar da ficha do NPC aberta em Presentes devolve Presentes. Voltar da ficha do NPC aberta pelo bloco da ficha do item devolve a ficha do item.
- Aniversário do NPC aparece na ficha do NPC (P-PN5). O aniversário é o único fato de agenda que entra neste recorte. O dia do aniversário no calendário do jogo é feature própria, em `calendario-e-colheita.md` (seção "Aniversários do dia"). Não entram agenda, rotina, coração nem missão, porque o pedido não os cita.

### Bloco Presentes de NPC na ficha do item

- Cada linha mostra a ilustração representativa, o nome, a tag (quando houver) e o grau.
- Ilustração e nome juntos viram o controle que abre a ficha do NPC. A tag e o grau ficam fora do controle clicável.
- Dentro do controle, a ilustração é decorativa para o leitor de tela não repetir o nome; na lista e na ficha do NPC, a ilustração tem texto alternativo com o nome.
- A tag namorável aparece ao lado do nome **somente** quando o Service marcar o NPC como namorável. NPC não namorável não mostra tag.
- O grau permanece ao lado, como hoje.
- Sem ilustração ingerida, a linha mostra o nome e o aviso, sem imagem quebrada, e o controle continua abrindo a ficha do NPC.
- A UI não decide namorável, não escolhe ilustração pelo id e não inventa página.
- Preferência universal publicada não vira 73 linhas neste bloco. O Service resume como "Todos gostam, exceto …" (no grau da preferência universal), seguido das exceções citadas (decidido, P-PRE1). As exceções continuam como linhas individuais, com nome, tag e grau próprios. Se não houver exceção, o resumo diz só "Todos gostam" no grau correspondente.
- A UI não expande "universal" por conta própria: ela mostra o resumo e as exceções que o Service já resolveu.

### Catálogo e camadas

- Ingerir o fato namorável e a ilustração representativa na ficha do personagem da wiki preferida. A Fandom só confere divergência.
- A ilustração entra como asset versionado no catálogo, com a fonte registrada, no mesmo modelo do ícone do jogo.
- `CatalogNpc` passa a expor o fato já resolvido, a ilustração resolvida (caminho quando informada, estado ausente quando não) e o aniversário (estação e dia, ou ausente). O Service filtra a lista e devolve a marca da tag, a ilustração e o aniversário. A UI não lê a wiki, não classifica e não escolhe ilustração pelo id.
- O Runtime devolve a ilustração e o aniversário já resolvidos em `listGiftNpcs` e na consulta da ficha do NPC.
- Nome de NPC em português continua na regra vigente. Esta melhoria não traduz nome.

### Completude dos presentes (novo, proposta)

Duas entregas, nesta ordem:

**Entrega (a) — preferências universais já capturadas, sem depender de nova captura**

- Causa principal (ver Situação atual): a ingestão descarta o token `universal` em `SKIP_NPC_TOKENS`. A entrega (a) publica essas preferências a partir da captura já existente.
- Escopo conferido na captura: 443 itens nos graus visíveis (gosta 381, não gosta 58, odeia 4, ama 0); 139 deles não têm nenhuma preferência no catálogo hoje.
- Regra da preferência universal (decidido, P-PN7; ver Decidido): ela vale para **os 71 personagens do escopo**, exceto os que o próprio item cita explicitamente em outro grau — **inclusive em neutro**. A citação explícita prevalece sobre a universal. Essa precedência foi conferida em `Module:Gifted item` (28/12/2026). O módulo lista 72 nomes; Ratih e Judge Ross ficam fora por não estarem no catálogo; Gort entra por decisão da usuária. Ver `scrape-previo.md`, Desvios.
- Exemplos com regra por par: ver Decidido, "Exemplos com dado das duas fontes". Os valores de Almond flour e Artichoke são os de lá.
- O Service resolve a expansão e a precedência; a UI não expande "universal", não classifica e não aplica exceção. O escopo wiki / save-known continua valendo sobre o resultado (RF-PN.13).

**Entrega (b) — completar com a captura prévia**

- Capturar o que falta: a captura de 28/12/2026 já trouxe as páginas de NPC, a seção `Gifting` dos itens e os 8 itens citados fora do catálogo. Falta a ingestão, e a conferência dos 517 itens do catálogo sem página de mesmo nome (motivo a apurar) antes de declarar a completude.
- A ingestão parte da captura em `../data/scrape-previo.md`, com a fonte registrada. O que falta entrar no catálogo é carregado a partir dela.
- É gerado relatório do que falta, por tipo de item e por grau: para cada item da wiki que ainda não está no catálogo, o relatório registra o item, o tipo (quando a captura informar), o NPC, o grau e a fonte. O total fecha com catálogo mais faltantes, sem sobra.
- O relatório registra a causa de cada ausência. A causa principal já apurada é o descarte de `universal`; a regra "só entra presente cujo item já está no catálogo" é a secundária. Se a captura nova mostrar um tipo inteiro fora, o relatório o nomeia com a causa, sem concluir antes da conferência.
- Item que falta não é inventado na tela. Enquanto não entrar no catálogo, ele não aparece como presente; a ausência consta do relatório, não da interface.

**Efeito na tela (proposta, ver P-PRE1)**

- Com a entrega (a), cada NPC passa a ter centenas de itens em "gosta" (são 381 itens universais nesse grau), além dos universais de "não gosta" (58) e "odeia" (4).
- Na ficha do NPC, dentro de cada grau: primeiro os presentes **próprios** do NPC; depois, recolhidos, os que **valem para todos**. Abrir o recolhido mostra esses itens com a mesma regra de estoque e de abertura da ficha do item.
- Na ficha do item, preferência universal vira o resumo "Todos gostam, exceto …" no grau correspondente, em vez de uma linha por NPC. As exceções explícitas continuam listadas individualmente, com o seu grau. Fato neutro explícito só entra na lista de exceções, sem grau exibido — o neutro continua oculto.
- Referência visual (preferência da usuária, 28/12/2026): o modelo da Fandom em `Template:Gift prefs`, com os itens próprios de cada grau e um bloco recolhido de presentes que valem para todos. Rótulos pt-BR propostos como texto de interface, a aprovar: "Todos gostam, exceto …" (gosta), "Todos não gostam, exceto …" (não gosta) e "Todos odeiam, exceto …" (odeia). São textos da interface, não nomes do jogo.

## Requisitos

Proposta RF-PN.1 a RF-PN.20 (decidido onde marcado):

- RF-PN.1: a aba Presentes, com o campo de busca vazio, lista todos os NPCs publicados com presentes.
- RF-PN.2: a busca filtra essa lista pelo nome do NPC a partir da primeira letra, em inglês e em português do jogo, sem diferenciar maiúsculas.
- RF-PN.3: existe filtro por namorável ou não, com a opção Todos. Um valor por vez.
- RF-PN.4: busca e filtro se combinam. A lista mostra só o NPC que os dois recortes incluírem.
- RF-PN.5: ao abrir o aplicativo, o filtro está em Todos e a busca está vazia. Filtro e busca não entram no estado pessoal nem na exportação.
- RF-PN.6 (decidido, P-PN4): o fato namorável vem da wiki preferida na ingestão. A UI não decide. Sem o fato na fonte, o NPC aparece só em Todos; não entra no recorte namorável nem no não namorável, e "Sem informação" não é opção do filtro.
- RF-PN.7 (decidido, P-PN1): escolher um NPC na lista abre a ficha do NPC.
- RF-PN.8: a ficha do NPC mostra a ilustração representativa e o nome já resolvido, a tag namorável somente quando o fato for verdadeiro, o aniversário (RF-PN.20), e os grupos de presentes já publicados para aquele NPC. Depois da entrega (a) da completude, os itens universais vêm separados dos próprios dentro de cada grau, como em RF-PRE.8.
- RF-PN.9: a ficha do NPC não existe hoje; esta melhoria a cria, com o conteúdo mínimo de RF-PN.8. Não acrescenta sistema de missões, agenda ou coração.
- RF-PN.10: na ficha do item, no bloco Presentes de NPC, o nome do NPC abre a ficha desse NPC. Nas linhas individuais (presentes próprios e exceções de uma preferência universal); o resumo universal de RF-PRE.9 não é uma linha por NPC.
- RF-PN.11: na mesma linha, a tag namorável aparece só quando o NPC for namorável. Sem o fato, não há tag.
- RF-PN.12: voltar da ficha do NPC devolve a origem: Presentes, ou a ficha do item.
- RF-PN.13: o escopo wiki / save-known, o estoque na lista de itens e o ocultar grupo vazio permanecem.
- RF-PN.14: a UI não traduz nome de NPC, não classifica namorável e não escolhe ícone nem ilustração de NPC pelo id.
- RF-PN.15: desktop e celular, português e inglês.
- RF-PN.16: a lista de Presentes mostra, por NPC, a ilustração representativa e o nome.
- RF-PN.17: a ficha do NPC mostra a ilustração representativa junto do nome.
- RF-PN.18: no bloco Presentes de NPC da ficha do item, cada linha individual mostra a ilustração do NPC junto do nome; ilustração e nome abrem a ficha do NPC; a tag e o grau continuam como em RF-PN.10 e RF-PN.11. Preferência universal publicada usa o resumo de RF-PRE.9, sem linha por NPC.
- RF-PN.19: ilustração ausente não esconde o NPC nem o nome; mostra aviso, sem imagem quebrada e sem arte substituta; a ilustração vem da wiki preferida na ingestão e a UI não a escolhe pelo id.
- RF-PN.20 (proposta, P-PN5 decidida): a ficha do NPC mostra o aniversário com estação e dia, vindo da página do NPC na wiki preferida. Sem dado na fonte, mostra "Não informado". A UI não infere dia nem estação.

Proposta nova RF-PRE (completude em duas entregas):

- RF-PRE.1: a entrega final é a completude: todo item que a wiki lista para um NPC nos quatro graus existe no catálogo publicado. A entrega (a) não depende dela e publica antes as preferências universais.
- RF-PRE.2 (entrega a): as preferências `universal` já capturadas são publicadas a partir da captura existente, sem esperar nova captura. Escopo conferido: 443 itens nos graus visíveis (gosta 381, não gosta 58, odeia 4, ama 0), sendo 139 sem nenhuma preferência no catálogo hoje.
- RF-PRE.3 (precedência proposta): a preferência universal vale para os 71 personagens do escopo, exceto os que o item cita explicitamente em outro grau, inclusive neutro. A citação explícita prevalece. A regra foi conferida em `Module:Gifted item` (28/12/2026). Gort entra pela decisão da usuária (Decidido); Ratih e Judge Ross ficam fora por não estarem no catálogo (`scrape-previo.md`, Desvios). O Service resolve a expansão e a precedência; a UI não expande, não classifica e não aplica exceção.
- RF-PRE.4: todo item publicado na entrega (a) ou na final aparece na aba Presentes, na ficha do NPC e na ficha do item, no grau correto, respeitando o escopo wiki / save-known vigente. Na ficha do item, a parte universal aparece como resumo (RF-PRE.9), não como uma linha por NPC.
- RF-PRE.5: o grau neutro continua oculto: nenhum fato neutro ganha linha nem grau nas telas. Um fato neutro explícito só atua como exceção à preferência universal (RF-PRE.3), sem grau exibido.
- RF-PRE.6 (entrega b): a ingestão da captura de 28/12/2026 completa os presentes: os 8 itens citados fora do catálogo, a seção `Gifting` das páginas de item e a conferência nas páginas de NPC. Antes, os 517 itens do catálogo sem página de mesmo nome são conferidos.
- RF-PRE.7: existe relatório do que falta, por tipo de item e por grau, fechando a conta captura = catálogo + faltantes, com a causa de cada ausência. A captura de referência é `../data/scrape-previo.md`.
- RF-PRE.8 (efeito na tela, decidido — P-PRE1): na ficha do NPC, dentro de cada grau, os presentes próprios vêm primeiro e os que valem para todos vêm depois, recolhidos.
- RF-PRE.9 (efeito na tela, decidido — P-PRE1): na ficha do item, a preferência universal aparece como "Todos <grau no plural>, exceto …", seguida das exceções explícitas como linhas individuais. Sem exceção, fica só o resumo.
- RF-PRE.10: item ausente do catálogo não é inventado na interface. A UI não busca a wiki na consulta.

## Critérios de aceite

Proposta CA-PN.1 a CA-PN.17:

- CA-PN.1: abrir Presentes com o campo vazio mostra todos os NPCs publicados (73 no catálogo atual), sem exigir o `select` como único caminho. Se a entrega (b) publicar NPC novo, a lista o inclui — a contagem é a do catálogo publicado, não um número fixo.
- CA-PN.2: a primeira letra já filtra. Buscar "ben" e "Ben" encontra o mesmo NPC. Nome em português confirmado encontra o mesmo id que o inglês.
- CA-PN.3: o filtro Todos mostra namorável e não namorável. O recorte namorável esconde o não namorável. O recorte não namorável esconde o namorável.
- CA-PN.4 (decidido, P-PN4): NPC sem o fato na fonte aparece com Todos e não aparece nos dois recortes estreitos.
- CA-PN.5: busca e filtro juntos restringem a mesma lista. Sem resultado, estado vazio, sem NPC inventado.
- CA-PN.6: reabrir o aplicativo devolve busca vazia e filtro Todos.
- CA-PN.7: clicar em Ben na lista abre a ficha de Ben com os grupos dos presentes próprios publicados (Love e Dislike no catálogo atual), Banana em estoque em cor plena quando a quantidade for maior que zero, e grupo vazio oculto. Se a entrega (a) já estiver publicada, os itens universais aparecem separados depois dos próprios dentro de cada grau (RF-PRE.8) — inclusive centenas em "gosta" — sem misturar com os próprios nem esconder o exemplo da Banana.
- CA-PN.8: na ficha da Banana, nas linhas individuais, Ben aparece com a tag somente se Ben for namorável no catálogo; Leah aparece com tag somente se for namorável. O nome de cada um abre a ficha daquele NPC. Se a Banana tiver preferência universal publicada, o bloco usa o resumo de RF-PRE.9 e Ben e Leah só aparecem como linhas individuais se forem exceção explícita dela.
- CA-PN.9: NPC não namorável não mostra tag na ficha do item nem na ficha do NPC.
- CA-PN.10: voltar da ficha do NPC aberta em Presentes devolve Presentes. Voltar da ficha do NPC aberta na ficha do item devolve a ficha do item.
- CA-PN.11: o fato namorável confere com a wiki preferida depois da ingestão. Divergência da Fandom fica na ingestão e não troca a tag. A tela não inventa namorável.
- CA-PN.12: nome de NPC segue o idioma, com texto do jogo em português quando confirmado. Sem confirmação, inglês e aviso.
- CA-PN.13: esta melhoria não lê save e não altera museu, oferta nem quantidade.
- CA-PN.14: abrir Presentes com o campo vazio mostra cada NPC publicado (73 no catálogo atual) com ilustração e nome; NPC sem ilustração no catálogo aparece com nome e aviso, sem imagem quebrada. As preferências universais da entrega (a) não mudam esta lista: ela é de NPCs, e nenhum NPC é duplicado por ter fato universal.
- CA-PN.15: a ficha de Ben mostra a ilustração de Ben ao lado do nome; NPC sem ilustração mantém nome e grupos.
- CA-PN.16: na ficha da Banana, no bloco Presentes de NPC, nas linhas individuais, Ben e Leah aparecem com a ilustração ao lado do nome; clicar na ilustração ou no nome abre a ficha do NPC; tag e grau não mudam; o leitor de tela não repete o nome no controle. Se a Banana tiver preferência universal, o resumo "Todos …, exceto …" (RF-PRE.9) não vira controle clicável por NPC; só as exceções listadas abrem ficha.
- CA-PN.17: a ilustração confere com a wiki preferida depois da ingestão; divergência da Fandom fica na ingestão e não troca a ilustração; a tela não inventa ilustração.
- CA-PN.18 (proposta, P-PN5 decidida): a ficha de um NPC com aniversário na fonte mostra estação e dia. A ficha de um NPC sem aniversário na fonte mostra "Não informado", sem data inventada. Divergência da Fandom fica na ingestão.

Proposta nova CA-PRE:

- CA-PRE.1 (entrega a): `Almond flour` aparece como "gosta" para os 71 personagens do escopo na ficha de cada NPC e como resumo "Todos gostam, exceto …" na ficha do item, sem depender de nova captura. Se algum NPC for citado pelo item em outro grau, esse NPC sai do resumo e aparece só no grau explícito dele.
- CA-PRE.2 (entrega a): os 443 itens universais dos graus visíveis (gosta 381, não gosta 58, odeia 4, ama 0) aparecem para os 71 personagens do escopo, ressalvadas as exceções explícitas; os 139 que hoje não têm preferência nenhuma passam a aparecer. Nenhum fato universal é aplicado à UI pela tela: quem expande é o Service (RF-PRE.3).
- CA-PRE.3 (entrega b, completude): para um NPC conferido na captura nova, cada item dos quatro graus aparece na aba Presentes e na ficha do item no mesmo grau da captura — inclusive item que hoje não aparece por não estar no catálogo, depois de ingerido. Os 517 itens do catálogo sem página oficial de mesmo nome estão cobertos por essa conferência.
- CA-PRE.4: o relatório de faltantes fecha a conta: itens da captura nos quatro graus = itens publicados no catálogo + itens listados como faltantes, por tipo e por grau, com a causa de cada ausência (a principal é o descarte de `universal`). Faltante continua fora das telas até a ingestão, sem ser inventado; sem fechar essa conta, a completude final não é declarada.
- CA-PRE.5: um item listado pela wiki só como neutro para um NPC não aparece com grau na aba Presentes nem na ficha do item desse NPC. Se houver preferência universal para o mesmo item, esse NPC entra só na lista de exceções do resumo, sem linha de grau.
- CA-PRE.6 (efeito na tela, decidido — P-PRE1): na ficha de um NPC, dentro do grau "gosta", os presentes próprios vêm antes dos universais, e os universais ficam recolhidos até abrir. Na ficha de um item universal, aparece uma linha-resumo "Todos gostam, exceto …" em vez de 71 linhas; as exceções continuam individuais e clicáveis.

## Textos (proposta / rascunho)

"Namorável" no pedido da usuária ainda **não** está confirmado como texto do jogo. Enquanto isso, a proposta usa rótulo de interface e deixa a pergunta aberta. Dateable em inglês é o termo da wiki, também não confirmado como texto do jogo.

| Uso | pt-BR | English | Estado |
|---|---|---|---|
| Apoio da aba, lista | Com o campo vazio, a lista mostra todos os NPCs. Digite o nome em português ou em inglês. A busca começa na primeira letra. | With the field empty, the list shows every NPC. Type the name in Portuguese or in English. Search starts at the first letter. | rascunho |
| Rótulo da busca | Nome do NPC | NPC name | rascunho |
| Rótulo do filtro | Namorável | Dateable | rascunho; ver P-PN2 |
| Todos | Todos | All | reutiliza texto já aprovado |
| Opção namorável | Namorável | Dateable | rascunho; ver P-PN2 |
| Opção não namorável | Não namorável | Not dateable | rascunho |
| Tag na ficha | Namorável | Dateable | rascunho; só quando verdadeiro |
| Aniversário, rótulo | Aniversário | Birthday | rascunho; P-PN5 decidida |
| Aniversário, valor | Estação e dia, por exemplo: Primavera, dia 12 | Spring, day 12 | rascunho; formato a conferir com o texto do jogo |
| Aniversário sem dado | Não informado | Not informed | rascunho; P-PN5 decidida |
| Abrir a ficha do NPC | Abre a ficha do NPC | Opens the NPC sheet | rascunho; P-PN1 decidida |
| Voltar da ficha do NPC à ficha do item | Voltar à ficha | Back to item sheet | já aprovado na ficha única; reutilizar se essa feature entrar |
| Lista vazia | Nenhum NPC com esse nome e esse filtro. | No NPC with that name and that filter. | rascunho |
| Ficha do NPC sem presentes visíveis | Nenhum presente publicado para este NPC com o filtro atual. | No gift is published for this NPC with the current filter. | rascunho |
| Texto alternativo da ilustração | Ilustração do NPC: {nome} | NPC illustration: {name} | rascunho |
| Ilustração ausente | A ilustração não está no catálogo. | The illustration is not in the catalog. | rascunho; segue o padrão de "O ícone não está no catálogo." |
| Separação dos universais na ficha do NPC | Que valem para todos | That apply to everyone | rascunho; P-PRE1 decidida |
| Resumo universal na ficha do item, exemplo em "gosta" | Todos gostam, exceto … | Everyone likes it, except … | rascunho; uma forma por grau; P-PRE1 decidida |

Permanecem os textos já aprovados de Presentes: Gifts, Configurações, os dois escopos, o pedido de leitura desta versão, Voltar aos presentes.

## Dados necessários

- Fato namorável, aniversário (estação e dia) e ilustração representativa por NPC, ingeridos da ficha do personagem na wiki preferida, com a fonte registrada; a ilustração como asset versionado no catálogo. O aniversário vem também da captura das páginas de NPC (`../data/scrape-previo.md`, RF-SCR.17).
- A lista completa de presentes por NPC e grau, a partir da captura prévia em `../data/scrape-previo.md`, com os itens que faltam no catálogo e o relatório por tipo e grau (RF-PRE.7).
- Os fatos universais já capturados (443 itens nos graus visíveis), para a entrega (a) sem nova captura. Hoje a ingestão os descarta em `SKIP_NPC_TOKENS` (`scripts/wiki-npc-gift-utils.mjs`); a entrega (a) passa a registrá-los para o Service expandir.
- Os 517 itens do catálogo sem página oficial de mesmo nome, para a entrega (b); os 520 e os 27 da captura antiga são situação histórica.
- Hoje `CatalogNpc` não tem nenhum dos campos novos (namorável, ilustração e aniversário), e a ingestão leu só o campo Gifting das fichas de item.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O fato namorável, a ilustração resolvida, a lista filtrada e a expansão da preferência universal com a sua precedência vêm do Service e do Runtime. A UI não expande `universal`, não separa próprio de universal por conta própria e não monta o resumo da ficha do item. Busca e filtro da aba não se gravam no estado pessoal. O escopo wiki / save-known continua no estado pessoal, como hoje.

## Dependências

- Padrão da Busca já publicado (campo vazio, primeira letra, estado vazio).
- Independente de PM-05 para listar, filtrar, taguear e ligar. O escopo save-known continua o atual até a leitura de save preencher o conjunto (ver `leitura-de-save.md`).
- Cruza com a ficha única (`receitas-e-ficha.md`): o bloco Presentes de NPC permanece na ficha do item; ilustração, link e tag entram nesse bloco.
- Cruza com o calendário: o aniversário do NPC alimenta a seção "Aniversários do dia" de `calendario-e-colheita.md`, que depende da ingestão do aniversário capturado (RF-SCR.17). Esta ficha não depende dela para mostrar o aniversário; sem dado, mostra "Não informado".
- A entrega (a) da completude publica as preferências universais a partir da captura já existente, sem depender de nova captura. A entrega (b) depende da ingestão da captura prévia (`../data/scrape-previo.md`), da ingestão dos itens faltantes e da conferência nas páginas de NPC e na seção `Gifting` antes de a completude final ser declarada entregue.
- Não mistura missões.

## Decisões de 28/12/2026

- **P-PN1 (clicar no NPC):** abre a ficha do NPC, no padrão da Busca. A página do NPC também é o destino do link da ficha do item.
- **P-PN4 (NPC sem o fato de namorável):** aparece só em Todos. O filtro tem três opções, e "Sem informação" não é opção (RF-PN.6, CA-PN.4).
- **P-PN5 (conteúdo da ficha do NPC):** ilustração, nome, tag de namorável, presentes e aniversário (estação e dia, ou "Não informado"). A frase que excluía aniversário saiu. Moradia e outros fatos continuam fora; cada um seria feature nova.
- **P-PRE1 (universais):** presentes próprios primeiro e os que valem para todos recolhidos na ficha do NPC; na ficha do item, "Todos gostam, exceto …" (RF-PRE.8, RF-PRE.9).
- **Gort (presentes, 28/12/2026, só para o Gort):** só a Fandom, nas condições do passo 5 de "Fonte dos presentes" em Decidido. Não herda a regra oficial.
- **P-PN7 (fonte dos presentes, 28/12/2026, ok conforme recomendação):** a regra por par está em Decidido. Vale só para presentes.

## Perguntas abertas

**P-PN2. Qual é o texto do jogo para Dateable?**

O pedido cita Dateable / Namorável. Sem conferência no jogo, "Namorável" não entra como nome confirmado. Alternativa: tratar a tag como texto de interface, não como termo do jogo.
Recomendação: tratar como rótulo de interface até haver conferência no jogo; o inglês "Dateable" fica como termo da wiki.

**P-PN3. O filtro tem três opções (Todos, namorável, não namorável), no padrão do tipo da Busca?**

Proposta: sim, um valor por vez, com Todos.
Recomendação: sim, três opções, como em RF-PN.3.

**P-PN6. Qual imagem da ficha do personagem é a ilustração representativa do NPC?**

A ilustração representativa foi pedida em 28/12/2026 e substitui a proposta anterior de deixar o NPC só com o nome. Proposta: é a arte principal do personagem na ficha da wiki preferida, registrada na ingestão com o arquivo de origem; se a página tiver mais de uma imagem (retrato, corpo inteiro, por exemplo), a captura registra qual foi escolhida. A mesma ilustração vale para a lista de Presentes, a ficha do NPC e o bloco Presentes de NPC da ficha do item.
Recomendação: arte principal da ficha do personagem, a mesma nos três lugares, com a escolha registrada na captura.
