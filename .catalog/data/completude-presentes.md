# Completude dos presentes — entrega (b)

[Issue #196](https://github.com/thaifurforo/coral-compass/issues/196) · RF-PRE.6/7 e CA-PRE.3/4 · [captura prévia](scrape-previo.md) · [regra por par](../features/npc-e-presentes.md#regra-por-par-de-presente)

Entraram **69 itens** com identidade comprovada, incluindo cinco dos seis candidatos da captura oficial. **94 lacunas** permanecem registradas com a evidência necessária para resolvê-las, incluindo Wild seeds, que segue fora do catálogo pela política de sementes.

## Evidência dos seis candidatos

| Candidato | Evidência e resultado |
|---|---|
| Feather | [Ficha rev. 22322](https://coralisland.wiki/wiki/Feather?oldid=22322) e inventário `32004`. Produto de pavão distinto de Large feather, preço básico 1.085. Gong gosta; a geral é neutra. |
| Gesha coffee bean | [Ficha rev. 22883](https://coralisland.wiki/wiki/Gesha_coffee_bean?oldid=22883) e inventário `32003`. Grão distinto da variante grande e da bebida, preço básico 430. Gong gosta pela ficha; Raj adora pela linha nominal de `Gifts`, rev. 15502. A geral oficial é neutra. |
| Large starlet milk | [Ficha rev. 29734](https://coralisland.wiki/wiki/Large_starlet_milk?oldid=29734) e inventário `31041`. Produto animal, preço básico 260. A ficha confirma uso como leite e condição de ingrediente comestível. A geral oficial é gosta, com exceções nominais como Charles (odeia), Ben (não gosta) e Betty (neutro). |
| Small starlet milk | [Ficha rev. 29736](https://coralisland.wiki/wiki/Small_starlet_milk?oldid=29736) e inventário `31039`. Produto distinto, preço básico 160. Tem os mesmos grupos comprovados e os graus da própria ficha. |
| Failed dish | [Ficha rev. 22355](https://coralisland.wiki/wiki/Failed_dish?oldid=22355), com o título de infobox `????` e descrição correspondente à chave de inventário `80084` (nome `???`, pt-BR vazio). Entra pelo nome da página, sem Type de catálogo: `food` é o tipo de infobox. A ficha informa que só a qualidade básica é obtida; registra-se a venda disponível de 1. Geral oficial: odeia. |
| Wild seeds | [Ficha rev. 27096](https://coralisland.wiki/wiki/Wild_seeds?oldid=27096), inventário `21049`, geral oficial odeia. É uma lacuna de cobertura de presentes por [P-REF2](refatoracao-catalogo.md#decisões-de-28122026), que mantém sementes fora do cadastro de itens neste recorte. |

`Fish Test/Red snapper` e `Fish Test/Snakehead` (revisões 27200 e 27205) são páginas de teste. As páginas não entram na ingestão nem na conta e não substituem os peixes do catálogo. Há outros três [descartes na Fandom](completude-presentes/descartes.csv): um rascunho genérico e dois verbetes que a fonte marca como removidos.

## Itens já publicados e linhas de Gifts

- Os [517 registros históricos](completude-presentes/historico.csv) correspondem a **516 IDs mantidos** e ao ID `brussel-sprout`, incorporado a `brussel-sprouts` pela T-61; nenhum ficou fora do catálogo. A ficha do plural é a única associação a ficha entre essas 517 linhas. Os números históricos de 379 evidências em tabelas e 138 sem ficha/tabela continuam descrevendo a cobertura original. Hoje **431** linhas do recorte têm pelo menos um grau resolvido, inclusive neutro. Não ter ficha homônima não impede aproveitar a tabela oficial, um alias comprovado ou a Fandom conforme a regra por par.
- Foram reaproveitados os títulos Fandom `Banded woollybear` (`banded-wollybear`, tabela `Insect` e inventário `134009`), `Eight-armed sea star` (`eight-armed-starfish`, tabela `Critter` e inventário `72038`) e `Green lipped mussel` (`green-lip-mussel`, `Forageable § Ocean Forageable` e grupo `Mussel`). Acentos não são descartados e o apóstrofo tipográfico de `Dragon’s tears` e `Dragon’s trisula` equivale ao apóstrofo simples dos títulos da Fandom. `C.I. Jo` e `Lily (flower)` já estavam vinculados na T-52.
- Em 1.339 linhas oficiais de 74 páginas, 34 vínculos antes pendentes foram resolvidos. Por exemplo, `Pearl` (inventário `50301`, descrição e ícone de Dinda) é distinto de White pearl (`31031`) e Black pearl (`31032`), que a ficha `Shell cluck` distingue. As linhas de Alice identificam cinco corantes, e `Ranch` identifica Temperature machine (600 é **compra**, não venda). As linhas de Aaliyah e Raj identificam Gesha coffee com o grão pequeno e o Keg; `Artisan Equipment` separa essa bebida de Coffee e Large gesha coffee. A linha de Archie continua ambígua no texto oficial; Aged beer entra pelo produto nominal do barril e pelo inventário `41278`, e para Archie vale o grau gosta da geral Fandom. Beer continua odeia para Archie, com a fonte da #194.
- As [51 linhas sem vínculo e três linhas ambíguas](completude-presentes/linhas-sem-vinculo.csv) registram NPC, grau, revisão e motivo da lacuna. Os graus confirmados na #194 foram preservados. Por exemplo, `Kiracha` não foi ligada novamente a Kiracha sauce. Publicar cinco geodos não prova que os cinco são o grupo `All geode` de Grog. Os cinco nós fósseis têm ícones diferentes na captura de `Fossil` e um nome de inventário compartilhado: falta o cruzamento de cada chave com a variante.

## Fechamento da captura

| Contagem de identidades | Captura | Publicados | Faltantes |
|---|---:|---:|---:|
| Total da união | 1.156 | 1.062 | 94 |
| Adora | 563 | 495 | 68 |
| Gosta | 977 | 897 | 80 |
| Não gosta | 464 | 458 | 6 |
| Odeia | 609 | 578 | 31 |
| Neutro | 714 | 689 | 25 |
| Sem grau | 1 | 0 | 1 |

O [fechamento por tipo e grau](completude-presentes/por-tipo-e-grau.csv) conta a união das fichas oficiais com `Gifted item`, dos fatos resolvidos das tabelas `Gifts` e das páginas Fandom com categorias de presente aplicáveis ao elenco. As **559 fichas oficiais elegíveis** são 558 itens publicados e Wild seeds. A união inclui as lacunas nominais documentadas nas tabelas e na #194. Páginas suplementares sem identidade fechada são candidatas identificadas pelo título normalizado; entram no lado faltante com a incerteza registrada. A conta não prova que todas correspondem a itens disponíveis no jogo. Não entram rótulos de grupo incertos, NPCs fora do elenco nem páginas descartadas.

A unidade é o ID de catálogo ou a identidade candidata deduplicada por nome. Cada identidade conta uma vez no total e uma vez em cada grau que prevalece para pelo menos um NPC. A geral só conta no grau em que ela vale para alguém; uma geral e 70 preferências no mesmo grau somariam um item nesse grau. Tipos múltiplos contam uma vez cada no seu recorte, sem duplicar o total global. Para o relatório, `food` pode identificar o formato da ficha, e tipos sem Type oficial podem vir da tabela nominal ou da classificação na Fandom; não viram filtros do catálogo. Graus neutros encerram a resolução mas ficam ocultos. `Sem grau` indica item candidato sem nenhum grau resolvido, mesmo neutro. Nem colunas por tipo nem linhas por grau devem ser somadas para obter o total de identidades.

O catálogo inteiro tem 1.164 itens e 71 NPCs. Foram avaliados 82.644 pares; 59.027 são visíveis (8.043 próprios, 50.984 gerais). Estes são números de pares, distintos dos totais de itens acima.

Os [94 faltantes](completude-presentes/faltantes.csv) estão individualizados por grau, tipo, fonte e NPC ou geral. Para resolver as pendências, capture a ficha ou linha nominal do produto/receita que falta; quando o nome é compartilhado ou o item pode estar indisponível, confira o inventário ou a obtenção no jogo. Por exemplo, Kombucha aparece na tabela do barril e em seis fichas de NPC, mas não tem entrada de inventário na captura do jogo. Coconut oil tem chave `41432`, porém a captura de `Oil press` não mostra a linha nominal, e a #194 não registrou um grau próprio para esse par. Continua como sem grau, até confirmar o vínculo do produto direto. Os itens faltantes não entram na aba Presentes nem na ficha. A completude final continua aberta.

## Reprodução offline

Use `node scripts/complete-npc-gifts.mjs --capture <pasta-da-captura> --catalog <cópia-do-catálogo> --report <pasta-do-relatório>`. A ingestão lê `wiki-pages.json` (oficial, 29/12 UTC), `fandom-gift-categories.json` (28/12) e `game-locres/entries.json` (texto de inventário apenas para identidade, variantes e fila de revisão). As três capturas são somente leitura. A lista de inclusões registra página e revisão no seed; o [índice nominal](completude-presentes/inclusoes.csv) registra a linha de origem. Os nomes localizados e ícones dos novos itens ainda precisam de conferência; o app mostra o original e sinaliza as lacunas.

O inventário de apoio também inclui a captura de fichas anterior (`item-wiki-ficha.json`, 1.097 entradas; parcial com 577 HTMLs de itens já procurados), `item-type-wiki.json`, as tabelas de ingestão de peixes, insetos, criaturas, grupos, artesanato, receitas e ofertas e a captura de imagens de NPC (`assets/manifest.json`). Nenhuma dessas fontes de apoio substitui a captura oficial consolidada na regra por par. As cópias parciais, os relatórios exploratórios da Fandom e o dump de localização não entram no repositório.
