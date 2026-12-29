# Scrape prévio de dados e assets da wiki

**Classificação:** data
**Estado:** proposta (captura não executada; nenhum dado novo publicado)
**IDs:** RF-SCR.1 a RF-SCR.18, CA-SCR.1 a CA-SCR.18, P-SCR1 (aberta). P-SCR2 foi decidida em 28/12/2026 e está em Decidido. Preserva os IDs PM, RF e CA existentes.

## Objetivo e limite

Definir a captura prévia de dados e assets da wiki oficial em `.ingest/` antes da ingestão, sem alterar o catálogo publicado, rodar no aplicativo ou consultar a wiki em uso. Cobre presentes nos quatro graus (inclusive fora do catálogo e universais), namorável, aniversário e ilustração de NPC, membros dos grupos "Qualquer…" e grupos aceitos pela Gosma de Replicação, semente (vínculo, custo, loja, rank), rendimento, crescimento, rebrota, estações, preços por qualidade, museu, templo (quantidade e qualidade), assets e a explicação de por que itens ou categorias ficaram de fora.

Fora: publicar dados, traduzir nomes, escolher ícone na UI, ler save/exportação pessoal, baixar a wiki inteira sem relação com as features e contornar o Cloudflare. A wiki oficial rege os fatos; a Fandom só confere divergência; pt-BR só com texto do jogo; `.ingest/` fica fora do Git.

## Situação atual

Conferido no código e em `catalog/catalog.json` (`mvp-0.8.0`) em 28/12/2026:

- Catálogo: 1.097 itens, 14 tipos, 570 vínculos item-tipo, 73 NPCs e 1.645 preferências (601 ama, 191 gosta, 340 não gosta, 513 odeia), 394 itens distintos, sem par duplicado nem grau neutro. Termos de 73 NPCs e 4 graus com `ptBrStatus: 'unconfirmed'` e `namePtBr` nulo; `CatalogNpc` é `{ id, termId }`. `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED = false`; leitura de save é de outra frente de trabalho. `catalog/README.md` exclui roupa, móvel, recado e cosmético, salvo receita publicada; tradução e ícones são das issues 132 e 135–138 (outra frente).
- Captura local (`item-wiki-ficha.json`): 1.097 páginas, 577 capturadas e 520 ausentes; das capturadas, 550 têm algum grau de presente, 5 têm o bloco `Gifting` vazio e 22 não têm o bloco; 570 tipos, 569 preços de venda, 545 `How to obtain`. O final guarda wikitext e `ficha` (tipos, infobox, preços, `unlockRequirements`, `growthTime`, `season`, `howToObtain`, `gifting`); o HTML renderizado fica só no parcial `officialHtml` (apagá-lo perde prosa e lojas). Os 89 itens de plantio têm `seed`, `seed_price` e `growth`; 46 têm `regrowth`. O HTML traz prosa e loja (Banana: rendimento de duas frutas, Sam's General Store no rank E), mas `extractOfficialFicha` não promove rendimento, loja, vínculo de semente nem tipo de página. O scrape usa `connectOverCDP` em `http://127.0.0.1:9222` e `/w/api.php` (sem `launch()`), parte de `catalog.items` e não tem páginas de NPC, `Gifting`, namoráveis nem ilustração. Na VM em 28/12/2026, `coralisland.wiki/wiki/Villagers` deu HTTP 403 do Cloudflare e a Fandom `Villagers` deu 404; nada de namorável é afirmado. Colisão: `Lily` lida como personagem e `Lily_(flower)` como item; o catálogo usa o override `Lily_(flower)` e o scrape precisa validar o tipo de página.

### Medição dos presentes universais

Recontado em `.ingest/item-wiki-ficha.json`, sem scrape novo:

- `universal` aparece 512 vezes: gosta 381, neutro 71, não gosta 57, odeia 3, ama 0.
- São 441 itens distintos nos três graus visíveis (381+57+3), todos em `catalog.items`; nenhum item tem universal em mais de um grau visível.
- Desses 441, 137 (121 gosta + 13 não gosta + 3 odeia) não têm nenhuma preferência no catálogo.
- Dos 381 universais de gosta, 261 também citam NPCs em outro grau, isto é, têm exceções.
- Há 329 exceções explícitas neutras em itens com universal visível; o universal neutro (71) continua oculto.

Os 441 itens já saem da captura local existente, sem scrape novo. O scrape novo é necessário para as 520 páginas ausentes, a conferência das 27 capturadas sem grau de presente, itens fora do catálogo, páginas de NPC, conferência da regra na página `Gifting` e demais campos e assets.

### Por que os presentes ficam de fora hoje

1. **Causa principal comprovada — universal descartado.** `scripts/wiki-npc-gift-utils.mjs` tem `SKIP_NPC_TOKENS = ['universal', 'everyone', 'all', 'every villager', 'every character']`; `resolveNpcId` devolve nulo para eles, descartando a preferência universal dos 441 itens visíveis e deixando 137 sem preferência. `collectGiftPreferencesFromGifting` devolve `[]` sem `gifting` ou quando `!itemIds.has(itemId)`.
2. **Neutro descartado.** `parseGifting` lê `neutral`, mas `GIFT_GRADES = ['love', 'like', 'dislike', 'hate']` só aceita os quatro graus nomeados.
3. **Recorte de catálogo.** `fetch-item-type-scrape.mjs` e `ingest-npc-gifts.mjs` percorrem só `catalog.items`; item fora do catálogo não é capturado nem ingerido.
4. **Sem páginas de NPC nem `Gifting`.** A ingestão lê só o campo `Gifting` do item e grava `{ id, termId }` para NPC, sem namorável nem ilustração; o que só existe nas outras páginas não é visto.
5. **Validação e consulta.** `validate-seed.mjs`, `catalog-load.ts` e `gift-consult.ts` exigem item conhecido, grau em um dos quatro nomes e par `npcId:itemId` único; conflito de par falha na ingestão.
6. **Categorias fora do recorte.** Roupa, móvel, recado, cosmético e outros não estão em `catalog.items`; presentes desses tipos são invisíveis nas duas pontas. A captura precisa medir a categoria, não supor.

Outros limites: 527 itens sem tipo (520 páginas ausentes + 7 capturadas sem `Type`); `ingest-mvp-catalog.mjs` fixa planta frutífera em 10 dias e 4 de rebrota e árvore frutífera em 28 dias e 4 de rebrota, com 89 fatos de `growthDays`, 46 `regrows` verdadeiros e 15 sem `townRankRequired`; `PlantingFact` não tem rendimento, custo da semente, loja nem vínculo de semente, e `seasons` é texto com vírgulas.

## Decidido

Decisões de 28/12/2026 que afetam a captura:

- Captura prévia antes da refatoração; refatoração só no recorte que fizer sentido.
- Presentes: todos os itens dos quatro graus, validar tudo, carregar o que falta e achar categoria inteira ausente e o motivo. Preferência universal publicada para todos os NPCs do catálogo, exceto exceção explícita do mesmo item em outro grau, inclusive neutra (precedência proposta, a conferir em `Gifting` no scrape); universal neutro oculto. Aba Presentes no padrão da Busca, com filtro namorável, ficha do NPC e ilustração; RF-PN e CA-PN proposta.
- Calendário e colheita: lucro mínimo = valor base × rendimento, inclusive rebrota, menos custo da semente; árvore frutífera em uma estação de fruta inteira (P-CAL.1). Rendimento sem fonte conta como 1, com indicação na tela (P-SCR2). A PM-04 foi incorporada e substitui a CA-74. A ficha de colheita mostra estações de plantio e produção, tempo até a primeira e a próxima colheita e tipo.
- Wiki oficial rege fatos, Fandom só confere divergência, pt-BR só com texto do jogo, UI não calcula, classifica, traduz nem escolhe ícone pelo id, dado não é inventado e `.ingest/` não entra no Git.
- Aniversário de NPC: entra na captura das páginas de NPC, com estação, dia, status e fonte. Sem dado, "não informado".
- Grupos "Qualquer…": conferir a lista de membros de cada grupo na wiki, com prioridade para `any-edible-ingredient` (0 membros hoje). Membro sem fonte não é inventado. A lista de grupos aceitos pela Gosma e o tempo também são conferidos na wiki.
- Sementes não viram itens agora (P-REF2). O vínculo, o custo, a loja e o rank ficam no fato de plantio.
- Rendimento sem fonte: o catálogo guarda o dado como ausente (`missing`). O Service conta 1 unidade no lucro mínimo, com indicação na tela. Pendência: validar com a usuária os rendimentos reais e depois atualizar os dados. Custo da semente ausente continua sem lucro calculado.

## Proposta

Os 441 itens universais visíveis saem da extração local existente, sem scrape novo. O scrape novo cobre o restante, sem espelhar a wiki inteira: 520 páginas ausentes, as 27 capturadas sem grau de presente, itens fora do catálogo, páginas de NPC, página `Gifting` para conferir precedência e tokens, plantio/sementes dos 89 fatos, páginas faltantes e assets.

- `Gifting`: página inteira com graus nomeados, neutro e universais no bruto.
- NPCs: todos os de `Gifting` e das listas, inclusive fora do catálogo; nome em inglês, namorável, aniversário (estação e dia), imagem, wikitext e HTML.
- Itens: todos os citados nos quatro graus, inclusive fora do catálogo; páginas faltantes ou com campo ausente; sementes dos 89 fatos e itens do relatório; wikitext e HTML.
- Plantio: tabelas de cultura, planta e árvore frutíferas e páginas de produto e semente; por produto, semente, custo, lojas e requisito, rank, rendimento, crescimento, rebrota e estações (plantio e produção separadas quando publicadas).
- Grupos "Qualquer…" e Gosma: lista de membros de cada grupo, com prioridade para `any-edible-ingredient`; grupos aceitos pela Gosma e o tempo, conferidos na wiki.
- Assets: ilustração de cada NPC e imagens de itens, sementes e ilustrações novos; não baixar a wiki inteira nem refazer ícone existente (issues 135–138).

### Arquivos em `.ingest/`

Fora do Git; a captura não altera `catalog/catalog.json`, `catalog/icons/` nem arquivo versionado.

| Arquivo | Conteúdo |
|---|---|
| `coverage-manifest.json` | Alvos com origem, título, tipo, status, campos, URL, data e erro/HTTP; atualizado por lote. |
| `wiki-gifting.partial.json` / `wiki-gifting.json` | `Gifting` e páginas de NPC em bruto (wikitext, HTML); parcial retomável; alimenta NPCs, presentes, namorável e ilustração. |
| `item-wiki-ficha.partial.json` / `item-wiki-ficha.json` | Formato atual, alvo ampliado (presentes fora do catálogo, páginas faltantes, sementes, itens novos); alimenta presentes, tipos e preços. |
| `wiki-planting.partial.json` / `wiki-planting.json` | Cultura, fruta e semente com linhas normalizadas (semente, custo, lojas, rank, rendimento, crescimento, rebrota, estações). |
| `assets/` e `assets/manifest.json` | Imagens e manifesto (URL, página, campo, data, tipo, dimensões, hash). |
| `missing-items-report.json` | Itens das listas fora do catálogo (tipo, grau, NPC, fonte, motivo), lacunas por tipo e conferência universal/exceções. |
| `scrape-report.json` | Planejados, capturados, ausentes, bloqueados, ignorados, totais por fonte, HTTP do bloqueio e fechamento. |

### Manifesto, lotes, Cloudflare e Chrome real

O manifesto nasce antes da primeira requisição com catálogo, nomes dos quatro graus em `Gifting` e NPCs, NPCs encontrados, 89 produtos com sementes e assets. Cada alvo tem origem (`catalog`, `gifting-page`, `npc-page`, `gift-*`, `planting`, `asset`), título resolvido com redirecionamento, tipo esperado, status (`planned`, `captured`, `missing-page`, `mismatch`, `blocked`, `skipped`), campos, URL, data e erro; fecha em `planejados = capturados + ausentes + bloqueados + ignorados`, com motivo explícito. Página sem ficha, campo não publicado e universal não viram lista vazia silenciosa.

Lotes usam `connectOverCDP` e `/w/api.php` (`action=query`, `prop=revisions`, `action=parse`, `prop=text`), sem `launch()` nem HTTP direto à wiki: 40 títulos e pausa de 700 ms, configuráveis; erro transitório tem tentativa limitada crescente. Parcial atômico após cada lote; a retomada valida o esquema por página e usa o título canônico; mudar a data não apaga página válida e só se refaz o que falta, falhou ou está velho. Título ausente vira `missing-page` com motivo; redirecionamento é resolvido e registrado. Tipo é validado por infobox e tipo declarado; colisão usa o override e, se persistir, vira `mismatch`. HTTP 403 do Cloudflare interrompe lote e execução: preserva o parcial, marca restantes `blocked` com HTTP 403, página e horário e mostra mensagem em português pedindo verificação no Chrome; sem retentativa agressiva nem contorno; na VM, registra o motivo e pula a captura ao vivo.

A usuária abre o Chrome real com `--remote-debugging-port=9222` e perfil dedicado, fora do repositório e do dia a dia; abre `https://coralisland.wiki`, passa pelo Cloudflare e confirma; mantém a janela e repete a verificação se o desafio voltar; se confirmar pt-BR, fornece pak, chave AES e DLL Oodle por variável de ambiente ou argumento local, nunca no repositório. O agente roda scripts, conecta ao Chrome, lê `/w/api.php`, controla lotes, pausas, retomada e parciais; monta manifesto, extrai campos do bruto, baixa e valida assets, confere contagens e gera relatórios; confere a Fandom quando responder, sem bloquear a wiki oficial; para e pede ajuda no bloqueio, sem passar pelo Cloudflare por conta própria.

### Relatórios, assets e extração local

O relatório de faltantes cruza a união dos presentes e universais com o catálogo e fecha itens distintos e pares (conflito de grau é listado, não sobrescrito), agrupando por tipo, grau e lacuna de campo; categoria inteira fora só com evidência, e os 441 universais da captura local entram com 137 sem preferência e 261 com exceção no gosta. Assets vão em `.ingest/assets/<tipo>/<slug>.<ext>`, com URL, página, campo, data, tipo, dimensões e hash; validar imagem real, não apontar para a wiki e levar na ingestão ao catálogo versionado com fonte; ausente não é substituída. A extração gera campos normalizados e status (`informed`/`missing`) do bruto salvo, sem nova ida à wiki; plantio confere os 89 fatos contra ficha e tabelas, inclusive os valores fixos; sem página de NPC, namorável fica desconhecido; pt-BR depende do `Game.locres`, sem tradução na UI.

## Requisitos

Proposta RF-SCR.1 a RF-SCR.16:

- RF-SCR.1: montar antes da primeira requisição o manifesto com catálogo, `Gifting`, NPCs, itens dos quatro graus (inclusive fora do catálogo), plantio e sementes dos 89 fatos, páginas faltantes e assets.
- RF-SCR.2: ler a wiki oficial pelo Chrome real com sessão aberta, via `connectOverCDP` e `/w/api.php`; sem `launch()`, HTTP direto à wiki nem contorno do Cloudflare; Fandom só por requisição comum.
- RF-SCR.3: guardar wikitext, HTML, URL, data e tipo de página em `.ingest/`, fora do Git; não alterar arquivo versionado do catálogo.
- RF-SCR.4: ler `Gifting`, todas as páginas de NPC e todos os itens das listas, inclusive fora do catálogo; o bruto preserva quatro graus, neutro e universais. Publicar o fato universal dos três graus visíveis por item e grau: vale para todos os NPCs do catálogo, exceto exceção explícita do mesmo item em outro grau, inclusive neutra; universal neutro fica oculto. Precedência da exceção a conferir em `Gifting`; divergência vai para relatório.
- RF-SCR.5: validar tipo de página; colisão de título, redirecionamento e tipo divergente viram `mismatch` no manifesto, sem personagem ingerido como item nem o contrário.
- RF-SCR.6: lotes configuráveis (padrão 40 e 700 ms), parcial atômico por lote e retomada sem refazer página válida; mudar a data não apaga cache válido; ausência, falha e bloqueio têm motivo.
- RF-SCR.7: HTTP 403 do Cloudflare interrompe, preserva o parcial, marca restantes `blocked` com HTTP, página e horário e mostra mensagem em português; na VM, registra o bloqueio e pula a captura ao vivo.
- RF-SCR.8: a usuária abre o Chrome real, passa pelo Cloudflare e mantém a janela; o agente roda scripts, lê a API, salva, valida, gera relatórios e para no bloqueio.
- RF-SCR.9: o manifesto tem status e campos por alvo e fecha em `planejados = capturados + ausentes + bloqueados + ignorados`; nenhum alvo some sem motivo.
- RF-SCR.10: relatório de faltantes por tipo e grau, com NPC, fonte, motivo e fechamento; categoria inteira fora só com evidência; inclui a conferência universal dos 441 itens da captura local.
- RF-SCR.11: assets em `.ingest/assets/` com manifesto (origem, data, tipo, dimensões, hash), imagem validada, sem baixar a wiki inteira, usar hotlink ou inventar ilustração.
- RF-SCR.12: todo campo extraído tem valor e status `informed`/`missing`, com fonte e data; rendimento, loja, custo, namorável, aniversário e ilustração não são inferidos. Sem dado, ficam `missing`, sem padrão no catálogo. O 1 do lucro mínimo é regra do Service, com indicação (P-SCR2).
- RF-SCR.13: guardar só o inglês; pt-BR depende do `Game.locres` e da regra vigente; a captura não traduz, não cria nome editorial e não altera as issues de tradução.
- RF-SCR.14: aplicativo e ingestão publicada não consultam a wiki em uso; a captura não lê save, exportação, inventário pessoal nem dado pessoal.
- RF-SCR.15: registrar divergência da Fandom quando disponível; 404, bloqueio ou falha não impedem a captura oficial, que prevalece.
- RF-SCR.16: `.ingest/` e relatórios não contêm cookie, token, chave AES, DLL Oodle, caminho local, nome de usuário nem dado pessoal; o `.gitignore` cobre `.ingest/`.
- RF-SCR.17 (decidido): ler o aniversário de cada NPC nas páginas de NPC, com estação e dia, status e fonte. Sem dado, fica `missing` e o aplicativo mostra "não informado". Nenhum dia é inferido.
- RF-SCR.18 (decidido): conferir na wiki a lista de membros de cada grupo "Qualquer…", com prioridade para `any-edible-ingredient`, e a lista de grupos aceitos pela Gosma de Replicação, com o tempo. Membro sem fonte não entra.

## Critérios de aceite

Proposta CA-SCR.1 a CA-SCR.16:

- CA-SCR.1: o manifesto lista todos os alvos da união com origem e tipo, fecha sem alvo órfão e inclui itens fora do catálogo citados em `Gifting` ou em página de NPC, não só os 1.097 atuais.
- CA-SCR.2: a execução captura `Gifting` e todas as páginas de NPC; o bruto preserva quatro graus, neutro e universais; a saída publica o fato universal dos graus visíveis por item e grau e não exibe universal neutro.
- CA-SCR.3: por NPC, o relatório mostra namorável e ilustração encontrados, ausentes ou bloqueados; sem página capturada, o campo fica desconhecido e nenhuma lista de namoráveis é afirmada com a wiki bloqueada.
- CA-SCR.4: itens de presente fora do catálogo aparecem no relatório com tipo ou `sem tipo`, grau, NPCs, título e motivo; categoria inteira fora é nomeada com a causa apurada.
- CA-SCR.5: as 520 páginas ausentes e as 27 capturadas sem grau de presente (22 sem o bloco `Gifting` e 5 com o bloco vazio) ficam classificadas por motivo; após nova execução, cada uma fica capturada, ausente na API ou bloqueada, nunca ficha vazia silenciosa.
- CA-SCR.6: retomar no meio de um lote não refaz páginas salvas nem corrompe o parcial; mudar a data não descarta cache válido; só falta, falha ou desatualizado é buscado.
- CA-SCR.7: teste com HTTP 403 interrompe, mantém o parcial, marca restantes bloqueados com HTTP 403 e horário e mostra mensagem em português, sem contorno nem retentativa agressiva.
- CA-SCR.8: o caso `Lily` resolve `Lily_(flower)` como item e a página de personagem como NPC; tipo divergente vira `mismatch` no manifesto.
- CA-SCR.9: para os 89 produtos, registra semente, custo, loja, rank, crescimento, rebrota, estações e rendimento com status. Banana resolve `Banana seedling`, 800, Sam's General Store, rank E e rendimento 2; rendimento não informado fica `missing` no catálogo e não vira 1 como fato. O lucro mínimo usa 1 com indicação (P-SCR2).
- CA-SCR.10: cada asset baixado existe em `.ingest/assets/`, é imagem válida e tem manifesto com origem, data, tipo, dimensões e hash; asset ausente fica ausente, sem substituto inventado.
- CA-SCR.11: a captura não altera `catalog/catalog.json`; os 73 NPCs, 1.645 preferências e nomes em pt-BR continuam iguais; `.gitignore` impede `.ingest/` no diff.
- CA-SCR.12: na VM com Cloudflare, o relatório registra HTTP 403, motivo e captura pulada; a captura real só ocorre na máquina da usuária após abrir o Chrome e passar pela verificação.
- CA-SCR.13: relatórios separam bruto de campo normalizado e não contêm cookie, token, chave, DLL, caminho local, nome de usuário ou dado pessoal.
- CA-SCR.14: a conferência da Fandom, quando responder, registra divergência sem trocar o valor oficial; 404 ou falha não interrompe a captura oficial.
- CA-SCR.15: toda linha da matriz tem veredito conferido contra catálogo e captura local (existe no catálogo, já capturado, só bruto ou ausente); campo só em prosa/wikitext não é declarado capturado.
- CA-SCR.16: pela regra proposta, Almond flour (gosta = universal, sem outro grau) aparece como gosta para todos os 73 NPCs; Artichoke (gosta = universal; Jack ama, Leah/Raj/Scott não gostam, Macy/Pablo neutro) aparece como gosta para os outros 67, mantém as exceções explícitas e oculta Macy/Pablo. A precedência da exceção é conferida em `Gifting` no scrape e divergência é reportada.
- CA-SCR.17 (decidido): para cada NPC capturado, o aniversário fica informado (estação e dia, com fonte) ou `missing`. NPC sem fonte não recebe data, e a ficha mostra "não informado".
- CA-SCR.18 (decidido): a lista de membros de `any-edible-ingredient` é conferida na wiki. Se a fonte não confirmar membro, o grupo segue sem membro, e nenhum item entra sem fonte.

## Dados necessários

“Existe no catálogo?” olha o modelo e o JSON de `mvp-0.8.0`; “Já capturado?” olha a captura local e os scripts atuais.

| Feature/uso | Campo | Existe no catálogo? | Já capturado? | Fonte e observação |
|---|---|---|---|---|
| Presentes explícitos: ama, gosta, não gosta, odeia | par `npcId` + `itemId` + grau | Sim: 1.645 pares únicos, 73 NPCs, 394 itens; sem neutro | Parcial: 550 das 577 páginas capturadas têm algum grau, só itens do catálogo | `Gifting`, páginas de NPC e campo `Gifting` do item; união sem filtro |
| Preferência universal visível | fato por item e grau (novo) | Não existe | Sim: 441 itens da captura local (381 gosta, 57 não gosta, 3 odeia); 137 sem preferência | Captura local, sem scrape novo; precedência a conferir em `Gifting` |
| Exceções de item universal | `giftPreferences` e exceção neutra (novo, oculta) | Não há universal nem exceção neutra | Sim: 261 no gosta com exceção; 329 exceções neutras | Captura local; neutra só suprime o universal, não exibe |
| Itens fora do catálogo como presente | item, termo e tipo | Não existem em `items` | Não; scrape e ingestão partem de `catalog.items` | `Gifting` e páginas de NPC; relatório de faltantes |
| Lista completa de NPCs | `npcs`, termos `npc` | Sim: 73, pt-BR não confirmado | Parcial: derivada de fichas de item; sem página de NPC capturada | `Gifting` e páginas de personagem; NPC novo no manifesto |
| Grau neutro e universal neutro | não publicado | Não, por decisão | Bruto: `parseGifting` lê `neutral`; utilitário descarta 71 universais neutros | Manter no bruto e reportar; neutro continua oculto |
| Filtro e tag de namorável | `dateable` | Não; `CatalogNpc` só tem `id` e `termId` | Não; VM em 28/12/2026: 403 e Fandom 404 para `Villagers` | Infobox do NPC; sem fato, desconhecido, fora dos recortes |
| Ilustração do NPC | asset, caminho, status, fonte | Não; só ícone do jogo | Não | Imagem da página do NPC; baixar, validar, ingerir com fonte |
| Aniversário do NPC | estação e dia, status e fonte (novo) | Não existe em `CatalogNpc` | Não; VM bloqueada em 28/12/2026 | Página do NPC; sem dado, `missing` e "não informado" na ficha |
| Membros de grupo "Qualquer…" e grupos aceitos pela Gosma | `ingredientGroupMembers` e fato de máquina (novo) | 32 grupos; `any-edible-ingredient` com 0 membros; Gosma sem fato | Não | Wiki, com prioridade para `any-edible-ingredient`; sem fonte não entra |
| Nome do NPC em pt-BR | `terms.namePtBr`, `ptBrStatus` | Campo existe; 73 NPCs e 4 graus `unconfirmed` | Só inglês; sem confirmação | `Game.locres`, fora da wiki; não traduzir |
| Tipo do item | `itemTypes`, `itemTypeMembers` | Sim: 14 tipos, 570 vínculos; 527 sem tipo | Sim para 570 itens; limitado às 577 fichas e 520 faltantes | Campo `Type`; também item novo fora do catálogo |
| Estações de plantio e produção | `plantingFacts.seasons` | Texto: 89 fatos, 10 combinações, nenhum nulo; não separa produção | Parcial: tabelas e `season` das 89 fichas | Ficha e tabelas; produção só se publicada; não inferir |
| Tempo até a primeira colheita | `growthDays` | Sim: 89 de 89 informados | Parcial: tabelas; 12 plantas e 7 árvores usam fixos 10 e 28 | Ficha (`growth`) e tabelas; conferir os 89 |
| Rebrota e intervalo | `regrows`, `regrowIntervalDays` | Sim: 46 verdadeiros com intervalo, 43 falsos | Parcial: tabelas; planta e árvore usam intervalo fixo 4 | Ficha (`regrowth`), prosa, tabelas; conferir por colheita |
| Rendimento por colheita | `yieldPerHarvest` (novo) | Não existe em `PlantingFact` | Só em prosa/HTML (Banana: duas frutas por colheita); não promovido | Item e cultura; valor e status; sem fonte, `missing` no catálogo, e o Service usa 1 com indicação (P-SCR2) |
| Custo da semente | `seedCost` (novo) | Não existe | Bruto em `infoboxParams.seed_price` nas 89 fichas e `How to obtain` | Ficha (`seed_price`) e página da semente; status e fonte |
| Onde comprar a semente | `whereToBuy` ou lojas (novo) | Não existe | Parcial: `{{Shop availability|...}}` no wikitext e lojas no HTML; `howToObtain.text` não resolve | `Shop availability` e prosa (Sam's General Store, rank E); ausência `missing` |
| Rank exigido para a semente | `plantingFacts.townRankRequired` | Sim: F=16, E=20, D=18, C=19, B=1, ausente=15 | Parcial: tabela e `unlockRequirements.townRank`; 15 sem rank | Ficha e página da semente; não supor |
| Semente ligada ao produto | vínculo explícito (novo) | Não: `PlantingFact.itemId` é o produto; 9 itens têm `seed` no id e nenhum tipo semente | Bruto em `infoboxParams.seed` nas 89 fichas (Banana → Banana seedling) | Ficha (`seed`) e página da semente; id explícito, nunca nome no Service/UI |
| Preços por qualidade e base | `itemPrices` (basic, bronze, silver, gold, osmium, single) | Sim: 1.529 linhas: 1.257 informadas, 272 ausentes; 265 com qualidade, 68 só basic; 204 single | Sim: ficha (`sellPrices`) e dumps; sem Crop Price | Ficha e dumps; reconferir só item novo/faltante; não inventar qualidade; multiplicador no Service (RF-02) |
| Museu: pode doar | `items.museumDonatable` | Sim: 340 verdadeiros | Sim: `Museum_Donation` na ingestão | Sem campo novo; pendentes cruzam fato e marca pessoal, fora da wiki |
| Templo: oferta, item, quantidade e qualidade | `templeOfferings`, `offeringRequirements` | Sim: 28 ofertas, 126 requisitos; quantidade 1, 3, 4, 5, 8 ou 10; 27 com qualidade (bronze 3, silver 11, osmium 13), 99 sem | Sim: `offerings.clean.json`, `offering-altars.json`, `groups-and-guardians.json`; genéricos `Any ...`/`File:` pulados | Lake Temple e altares; campos existem; reconferir só lacuna; genérico não vira item |
| Inventário, busca, preferência vender/manter/nenhuma, filtros, pendentes, PM-07 e botões | estado pessoal e dados publicados | Sim no modelo atual (PM-07 proposta) | Não exige scrape | Estado no navegador; PM-05/PM-14 com outra frente; PM-07 depende de acordo com PM-05 |
| Ícones de item existentes | `icons`, `catalog/icons/` | Sim: 1.662 registros, 1.532 informados, 130 ausentes (70 itens, 13 grupos, 47 receitas) | Parcial pelo pipeline das issues 132 e 135–138, em andamento | Não duplicar tradução/ícones; asset novo em `.ingest/assets/`, coordena na ingestão |

Não pedem captura nova: preços, museu, templo (quantidade e qualidade já existem), inventário/busca/filtros/pendentes/PM-07, estado pessoal e os 441 universais da captura local. O scrape resolve: páginas de NPC, namorável, ilustração, `Gifting`, itens fora do catálogo, 520 páginas ausentes, 27 capturadas sem grau de presente, 527 sem tipo, rendimento/custo/loja/vínculo de semente, conferência dos 89 fatos, regra universal e assets novos.

## Camadas e estado pessoal

- A captura é externa ao aplicativo, em scripts locais, e grava só `.ingest/`. A ingestão posterior popula Types, Config, Repository, Service e o JSON; o Service valida e resolve; o Runtime repassa; a UI só mostra, sem calcular rendimento nem lucro, classificar namorável, escolher ícone/ilustração pelo id, traduzir ou ler a wiki.
- Nome do jogo em pt-BR vem do `Game.locres` quando confirmado; sem confirmação, a tela mostra o inglês com aviso, para NPC, grau, semente, loja e qualquer termo do jogo.
- Estado pessoal não muda: inventário, preferências, doações, ofertas concluídas, escopo `wiki`/`save-known` e `knownGiftFacts` continuam no navegador e na exportação local. A leitura de save é de outra frente de trabalho; PM-05, PM-14 e o módulo de save não são alterados. A captura não lê save, exportação, inventário do jogador nem dado pessoal.

## Dependências

- Depende da usuária abrir o Chrome real, passar pelo Cloudflare e manter a sessão; sem isso a captura oficial fica bloqueada e a VM só registra o bloqueio. Depende da wiki oficial disponível e da conta de alvos fechar; Fandom é só conferência (falha não bloqueia a oficial).
- Alimenta a refatoração mínima em [`refatoracao-catalogo.md`](./refatoracao-catalogo.md) e as features de NPC, calendário, ficha e inventário. [`npc-e-presentes.md`](../features/npc-e-presentes.md) já referencia esta captura para completar os presentes.
- Issues 132 e 135–138, de traduções e ícones, estão em andamento por outra frente de trabalho; risco de conflito em `catalog/catalog.json`, `catalog/icons/`, termos/pt-BR e pipeline de ícones. Esta captura não edita esses arquivos nem duplica a auditoria; assets novos ficam em `.ingest/assets/` até a ingestão coordenada.
- PM-05 e PM-14, de leitura de save, ficam com outra frente de trabalho; `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` continua falso e `save-known` sem fatos. Produção e preview seguem `.catalog/cicd.md`; esta captura não publica nem altera catálogo ou release.
- Nome em pt-BR de NPC, semente, loja ou item novo depende do jogo, não da wiki; o acesso à instalação é da usuária; caminhos, chave e DLL não entram no repositório.

## Perguntas abertas

P-SCR1: A captura nova deve cobrir só a união necessária às features mapeadas (itens das listas fora do catálogo, 520 páginas ausentes, 27 capturadas sem grau de presente, NPCs, plantio, páginas faltantes e assets) ou tentar espelhar toda a wiki?

Recomendação: capturar a união necessária, sem espelhar a wiki inteira nem todo o acervo de imagens. O relatório mostra o que ficou fora; se surgir categoria inteira relevante, o alvo pode ser ampliado com medida. Controla custo e tempo sem perder item que as telas pedem.
