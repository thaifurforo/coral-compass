# Melhorias visuais da interface

**Classificação:** enhancement
**Estado:** banner da seção 1 implementado na issue #203. Os demais itens seguem em proposta, com P-UX1 decidida em 28/12/2026.
**IDs:** RF-UX, CA-UX

Este módulo reúne cinco entregas separáveis. Cada uma pode entrar sozinha, em pull request próprio. A intenção foi definida pela usuária em 28/12/2026.

Contraste mínimo de texto e de ícone informativo: 4,5:1. Pares já conferidos nos tokens atuais: `--ink` `#325d5b` sobre `--paper` `#fffaf4` = 7,09:1; `--muted` `#407c78` sobre `--paper` = 4,63:1; `--sky-deep` `#3e7976` sobre `--paper` = 4,82:1 e sobre `--sky-soft` `#e5faf8` = 4,61:1. Nenhuma proposta abaixo cria cor nova de texto. Foco visível continua o atual: `:focus-visible` com contorno de 3px em `--sky-deep` e deslocamento de 2px (`src/ui/index.css`). Alvo de toque mínimo mantém `min-height: 40px` dos controles atuais.

## Objetivo e limite

Deixar o casco e a ficha do item mais legíveis: banner, barra superior, ícones das caixinhas, Museu e Templo com interruptor, e botões de preferência mais diferentes entre si. Não muda regra de domínio, preço, dado do catálogo nem persistência. A UI continua sem calcular, classificar, traduzir ou escolher ícone do jogo pelo id.

Ordem: esta melhoria visual vem depois da fundação incremental de Tailwind e shadcn/ui (ver `../engineering/tailwind-shadcn.md`). Se a fundação atrasar, cada entrega pode ser feita só com CSS próprio, sem mudar o desenho proposto.

---

## 1. Banner do topo

### Situação anterior ao PR (histórico)

- O banner era uma imagem só: `<img className="scene">` com `concept-cena.png`, `alt=""` (decorativa), em `src/ui/App.tsx`.
- No CSS, `.scene` tinha altura fixa de 120px, largura total e `object-fit: cover` (`src/ui/index.css`). A imagem era cortada no centro em qualquer largura.
- A imagem anterior era uma faixa de formas simples em turquesa, sem coral, bússola ou elemento do jogo. Em telas largas ela esticava por corte; em telas estreitas o corte central podia esconder o sol e as formas das pontas.
- Ela ficava entre o cabeçalho e as abas, sem relação visual com a marca. A marca está 56px, circular, acima dela.

### Implementação (issue #203)

- Alternativa C aprovada: banner decorativo (`alt=""`, fora da leitura de tela), sem texto, botão nem informação exclusiva.
- Asset público JPEG `public/banner-c.jpg`, referenciado por `publicAssetUrl('banner-c.jpg')` em `<img className="scene">` dentro de `.scene-band`, entre o cabeçalho e as abas (`src/ui/App.tsx`).
- Altura de 72px no desktop e 48px no celular (até 640px); as cinco abas continuam logo abaixo do banner. No desktop, o JPEG fica centralizado com até 480px de largura sobre um fundo decorativo de largura total em degradê de céu e mar, sem cortar o sol nem a silhueta principal dos corais; no celular, a imagem mantém a largura total e 48px de altura.
- Recorte CSS: `.scene` usa `object-fit: cover`, `object-position: 50% 49.3%` e máscara lateral (12px no desktop e 24px no celular); `.scene-band` aplica o degradê de céu e mar no desktop e degradês de `--paper` no topo e na base em `src/ui/index.css`.

### Decidido

Melhorar o banner de cenário genérico no topo. Decidido em 28/12/2026 (P-UX2, mudou): o banner ganha arte nova, original, que converse com a logo, com o estilo de arte geral do jogo e com a identidade visual do aplicativo. A usuária escolhe entre opções antes de aplicar. A arte não copia arte do jogo. Altura e corte continuam no escopo. A arte pode sair como entrega separada, para não travar o resto.

### Aprovado para esta entrega

Manter uma faixa ilustrada, mais baixa e com papel claro: cenário como pano de fundo decorativo, sem texto e sem informação. A alternativa C aprovada aplica três mudanças concretas:

1. Altura de 72px no desktop e de 48px no celular, para o conteúdo útil subir.
2. Composição ancorada com recorte CSS para manter o sol e as formas principais visíveis. A arte C segue a paleta aprovada do logo (`--coral-start`, `--coral-end`, `--sky`, `--cream`).
3. Transição suave entre o fundo do cabeçalho (`--paper`) e a faixa, sem borda dura nova, com fundo em degradê de céu e mar no desktop e degradês no topo e na base de `.scene-band`.

Esboço em texto:

```text
ANTES (anterior ao PR, histórico)
[logo 56px] Coral Compass ............ [Idioma] [Dia 20 · ...] [Config.] [Exportar]
[ faixa turquesa de 120px, corte central, formas cortadas nas pontas          ]
[ Busca | Presentes | Receitas | Inventário | Calendário                     ]

DEPOIS (alternativa C aprovada)
[logo 56px] Coral Compass ............ [Idioma] [Dia 20 · ...] [Config.] [Exportar]
[ faixa decorativa de 72px (48px no celular), recorte CSS ancorado            ]
[ Busca | Presentes | Receitas | Inventário | Calendário                     ]
```

### Requisitos

- RF-UX.1: o banner continua decorativo (`alt=""`, fora da leitura de tela) e não carrega texto, botão nem informação exclusiva.
- RF-UX.2: a altura do banner é menor que os 120px anteriores ao PR nos dois tamanhos de tela, sem empurrar as abas para fora da primeira dobra no celular.
- RF-UX.18 (aprovada, P-UX2 decidida): a arte nova é original, não copia arte do jogo e foi aprovada pela usuária na alternativa C.
- RF-UX.19 (aprovada, P-UX2 decidida): altura e corte continuam no escopo. A arte nova pode sair separada, em PR próprio, sem travar a altura e o corte; nesta entrega, a alternativa C sai junto com a altura e o recorte.

### Critérios de aceite

- CA-UX.1: em desktop e em celular, o banner ocupa no máximo 72px e 48px, respectivamente, e as cinco abas aparecem logo abaixo dele sem rolagem.
- CA-UX.2: o banner não tem texto nem controle; leitor de tela não anuncia a imagem.
- CA-UX.16 (aprovada, P-UX2 decidida): antes de aplicar a arte nova, a usuária vê as opções e escolhe uma; sem essa escolha, o banner não muda.
- CA-UX.17 (aprovada, P-UX2 decidida): a arte aplicada usa a paleta aprovada do logo (`--coral-start`, `--coral-end`, `--sky`, `--cream`) e não reproduz imagem do jogo.

### Dados necessários

Nenhum dado novo do catálogo. A arte C aprovada entra como asset público JPEG versionado em `public/banner-c.jpg`, com a mesma paleta do design system.

### Camadas e estado pessoal

Só UI (`src/ui/App.tsx`, `src/ui/index.css` e `public/banner-c.jpg`). Sem mudança de Runtime, Service ou estado pessoal.

---

## 2. Barra superior

### Situação atual

A barra é `.site-header` em `src/ui/App.tsx` e `src/ui/index.css`. Problemas conferidos no código:

- Alturas diferentes na mesma linha: `.brand` alinha ao centro; `.header-tools` alinha pelo fim (`align-items: flex-end`). O seletor de idioma tem rótulo acima do campo, a data é uma pílula de 40px e os botões têm 40px. O conjunto fica desalinhado: o topo do seletor sobe acima dos botões.
- A data usa uma classe própria (`.date-summary`) com fundo `--sky-soft` e texto `--sky-deep`, sem ser botão nem campo. Parece clicável, mas não é.
- No celular, `.site-header` muda para `align-items: flex-start` e `.header-tools` ocupa a largura toda, mas os itens internos continuam desalinhados entre si.
- As abas ficam em outra faixa, abaixo do banner, com grade de cinco colunas. No celular o rótulo cai para 10px. A relação entre "menus" da barra superior e a faixa de abas não é clara: são duas navegações separadas, sem um alinhamento comum de margens quando a tela estreita (o cabeçalho usa `--space-screen` de 24px; as abas caem para 8px no celular).

### Decidido

Melhorar a barra superior: logo, texto e desalinhamento da barra e dos menus.

### Proposta

1. Uma só linha de referência: marca, ferramentas e data alinhados pela base dos controles de 40px. O rótulo "Idioma" fica sobre o seletor, mas reserva a mesma altura dos demais itens, para nada subir ou descer.
2. A marca mantém o logo circular de 56px e o par nome/subtítulo. O nome continua em `--rose-deep` (5,04:1 sobre `--paper`), o subtítulo em `--muted`.
3. A data deixa de parecer botão: vira texto simples com ícone decorativo, sem fundo de pílula, ou mantém a pílula mas sem aparência de botão. Proposta: texto em `--ink` com ponto separador, sem caixa.
4. Margens laterais iguais entre cabeçalho e abas em cada tamanho de tela: mesmo valor de `--space-screen` no desktop e mesma redução no celular.

Esboço em texto:

```text
ANTES (desktop)
[logo] Coral Compass            Idioma              [Dia 20 · Spring · Ano 1] [Configurações] [Exportar]
      Consulta de Coral Island  [Português    v]   <- alturas diferentes na linha

DEPOIS (desktop)
[logo] Coral Compass ............ Idioma .......... Dia 20 · Spring · Ano 1 · [Configurações] [Exportar]
      Consulta de Coral Island    [Português    v]   <- base dos controles na mesma linha

ANTES (celular)
[logo] Coral Compass
Idioma [Português v]  [Dia 20 ...]      <- itens quebrado
[Config.] [Exportar]

DEPOIS (celular)
[logo] Coral Compass
Idioma [Português v]   Dia 20 · Spring · Ano 1
[Configurações] [Exportar]              <- duas linhas retas, mesma altura interna
```

### Requisitos

- RF-UX.3: marca, seletor de idioma, data, Configurações e Exportar ficam alinhados pela base dos controles, sem item acima ou abaixo dos demais na mesma linha.
- RF-UX.4: a data não tem aparência de botão: não recebe foco, não muda com hover e não usa fundo e borda de botão.
- RF-UX.5: cabeçalho e faixa de abas compartilham a mesma margem lateral em cada tamanho de tela.
- RF-UX.6: o logo, o nome "Coral Compass" e o subtítulo no idioma atual permanecem nos textos já publicados em `copy.ts`; esta entrega não cria texto novo.

### Critérios de aceite

- CA-UX.3: em desktop, a base do seletor, da data e dos dois botões fica na mesma linha; nada passa do topo da marca.
- CA-UX.4: a data aparece como texto, sem caixa de botão.
- CA-UX.5: no celular, cabeçalho e abas têm a mesma margem lateral; as cinco abas continuam em uma faixa só.

### Dados necessários

Nenhum. Usa os textos e a data atuais, já resolvidos em `copy.ts` e `date-summary.ts`.

### Camadas e estado pessoal

Só UI. A ordem de foco por teclado continua: cabeçalho, abas, conteúdo. Sem mudança de idioma persistido nem de ação dos botões.

---

## 3. Ícones das caixinhas da ficha do item

### Situação atual

Na ficha do item (`src/ui/item-sheet.tsx`), cada bloco é uma `section.sheet-block` com título `h2` em texto puro: Inventário, Preço de venda, Usos, Uso artesanal, Museu, Templo, Presentes de NPC e Preferência. Nenhum título tem ícone. O mockup aprovado (`assets/interface/mockup-ficha.png`) mostrava ícones pequenos ao lado de alguns títulos (preço, usos, museu, templo), mas o código não os implementou.

O ícone do jogo do item aparece só no cabeçalho da ficha e nas linhas de uso. Os títulos das caixinhas, sem ícone, ficam iguais entre si; a jogadora precisa ler cada título para reconhecer o bloco.

### Decidido

Ícones minimalistas nas caixinhas da ficha do item, por exemplo presente em "Presentes de NPC" e museu em "Museu".

### Proposta

Um ícone de cromo da interface ao lado de cada título `h2`, em traço fino, um só tom (`--sky-deep`, 4,82:1 sobre `--paper`), tamanho de 18px, como os ícones de aba e de marcação que já existem. Ícone do jogo continua sendo só o do item, da receita e do ingrediente; ícone de título nunca representa item.

Mapa proposto (desenho de traço, não é ícone do jogo nem vem do catálogo):

| Caixinha | Ícone de cromo proposto |
|---|---|
| Inventário | caixa/mochila simples |
| Preço de venda | moeda com cifrão ou etiqueta |
| Usos | livro de receitas ou panela simples |
| Uso artesanal | pote com tampa |
| Museu | prédio com colunas |
| Templo | arco/porta simples |
| Presentes de NPC | presente com laço |
| Preferência | coração ou marca simples |

Esboço em texto:

```text
ANTES
[ Museu                                            ]
[ Este item pode ser doado no museu.               ]
[ Ainda não doado no museu                         ]
[ [x Marcar como doado]                            ]

DEPOIS
[ [ícone prédio] Museu                             ]
[ Este item pode ser doado no museu.               ]
[ Ainda não doado no museu                         ]
[ [x Marcar como doado]                            ]
```

### Requisitos

- RF-UX.7: cada título de caixinha da ficha do item tem um ícone de cromo minimalista ao lado do texto, com `aria-hidden="true"`.
- RF-UX.8: o ícone é da interface, desenhado em traço com um tom; nunca é o ícone do jogo, nunca vem do catálogo e nunca é escolhido pelo id do item.

### Critérios de aceite

- CA-UX.6: abrir a ficha mostra ícone ao lado de cada título; o leitor de tela anuncia só o título, sem repetir o ícone.
- CA-UX.7: item sem ícone do jogo no catálogo continua mostrando o aviso atual, sem trocar o ícone do título por arte substituta.

### Dados necessários

Nenhum dado do catálogo. Os desenhos são SVG da própria UI, no mesmo padrão dos ícones de aba em `App.tsx` e de `MarkStateButton.tsx`.

### Camadas e estado pessoal

Só UI (`item-sheet.tsx`, `index.css`). Sem contrato novo. Se a mesma caixinha aparecer em outra tela depois, o desenho se repete; esta entrega cobre só a ficha do item.

---

## 4. Museu e Templo com interruptor

### Situação atual

- Hoje, Museu e Templo usam `MarkStateButton` (`src/ui/MarkStateButton.tsx`): um botão com ícone X ou check e um rótulo de ação que muda ("Marcar como doado" vira "Desmarcar doação").
- No Museu, antes do botão há duas linhas de texto quase iguais: "Este item pode ser doado no museu." e "Já doado no museu" ou "Ainda não doado no museu" (`item-sheet.tsx`). As três frases têm o mesmo peso visual; o estado real se perde entre elas.
- No Templo, cada oferta mostra o nome, o altar, a quantidade e depois o mesmo botão, em coluna própria. Itens com várias ofertas repetem o botão sem uma leitura rápida de quantas estão concluídas.
- As cores atuais ajudam pouco: pendente é fundo rosado suave (`--mark-pending-bg`) com X; concluído é fundo verde suave (`--mark-complete-bg`) com check. O texto e o ícone ficam nos dois casos em `--ink`, o que mantém o contraste. Mesmo assim, a diferença entre os estados é só a cor suave e o ícone dentro do botão; o texto da página não muda de peso.

### Decidido

Museu e Templo: o texto base e o de doado ou não estão muito iguais. Sugestão da usuária: interruptor (toggle), com o texto à direita.

Decidido em 28/12/2026 (P-UX1): o interruptor mostra o estado e substitui o rótulo de ação. No Templo, os textos de estado são "Oferta pendente" e "Oferta concluída".

### Proposta

Trocar o botão de ação por um interruptor com o estado escrito à direita, no mesmo traço das caixinhas:

- Interruptor desligado: trilho claro, botão à esquerda, texto à direita no estado pendente.
- Interruptor ligado: trilho em `--sky-deep` (ou verde suave concluído já tokenizado), botão à direita, texto à direita no estado concluído.
- O texto à direita diz o estado, não a ação: no Museu, reaproveita os textos já publicados "Já doado no museu" / "Ainda não doado no museu". No Templo, texto de estado equivalente (rascunho na tabela de textos; precisa de ok).
- A frase base continua, mas uma vez só e com menos peso: no Museu, "Este item pode ser doado no museu." fica como apoio; a linha "Ainda não doado..." sai de cima do botão e vai para a direita do interruptor.
- Item não doável no Museu e item sem oferta no Templo continuam sem interruptor, só com o texto informativo atual.

Esboço em texto:

```text
ANTES (Museu, pendente)
[ Museu ]
Este item pode ser doado no museu.
Ainda não doado no museu
[ x  Marcar como doado          ]

DEPOIS (Museu, pendente)
[ [<ícone museu>] Museu ]
Este item pode ser doado no museu.
Desligado  (o).......   Ainda não doado no museu

DEPOIS (Museu, doado)
[ [<ícone museu>] Museu ]
Este item pode ser doado no museu.
Ligado     .......(o)   Já doado no museu

ANTES (Templo, uma oferta)
[ Templo ]
Spring Sesajen · altar · Quantidade 1
[ x  Marcar oferta ]

DEPOIS (Templo, uma oferta)
[ [<ícone templo>] Templo ]
Spring Sesajen · altar · Quantidade 1
Desligado  (o).......   Oferta pendente     <- texto de estado proposto

Templo com 3 ofertas mostraria os três interruptores, um por linha, cada um com seu texto à direita.
```

Estados:

| Estado | Interruptor | Texto à direita | Foco |
|---|---|---|---|
| Desligado (pendente) | botão à esquerda, trilho `--paper` com borda `--line` | estado pendente em `--ink` | contorno atual de 3px quando focado |
| Ligado (concluído) | botão à direita, trilho `--sky-deep` ou `--mark-complete-bg` com borda `--mark-complete-border` | estado concluído em `--ink` com peso 600 | idem |
| Foco por teclado | sem mudança de estado ao receber foco | sem mudança | contorno visível fora do trilho |
| Teclado | Espaço alterna; Enter também alterna se for botão nativo com `role="switch"` | texto muda junto | foco permanece no interruptor depois de alternar |

Recomendação de implementação: manter botão nativo com `aria-checked` (papel de interruptor), acionável por Espaço e Enter, na ordem de foco normal da página. Não usar setas do teclado para alternar: as abas e os controles atuais não usam esse padrão, e uma seta que muda o estado sem querer é um risco dentro de uma ficha longa.

### Requisitos

- RF-UX.9 (decidido, P-UX1): Museu e cada oferta do Templo mostram um interruptor com o texto de estado à direita, em vez do botão de ação atual.
- RF-UX.10 (decidido, P-UX1): o texto à direita diz o estado atual (doado ou não; oferta concluída ou pendente) e muda no mesmo acionamento que grava o estado.
- RF-UX.11: o interruptor é um controle só, focável, com nome acessível que diz o que ele alterna, e estado exposto a leitor de tela.
- RF-UX.12: alternar Museu não altera oferta do Templo, e alternar uma oferta não altera as demais, como já vale hoje.
- RF-UX.13: item não doável e item sem oferta continuam sem interruptor, com o texto informativo atual.

### Critérios de aceite

- CA-UX.8: item doável não doado mostra interruptor desligado com "Ainda não doado no museu" à direita; ao ligar, o texto vira "Já doado no museu" sem sair da ficha.
- CA-UX.9: item com duas ofertas mostra dois interruptores independentes; ligar um não liga o outro; recarregar mantém os dois estados.
- CA-UX.10: com o teclado, Tab chega ao interruptor, Espaço alterna, e o foco continua nele com contorno visível.
- CA-UX.11: com o interruptor ligado, o texto à direita mantém contraste de pelo menos 4,5:1 sobre o fundo da caixinha.

### Textos (aprovados em 28/12/2026, P-UX1)

| Uso | pt-BR | English | Estado |
|---|---|---|---|
| Estado da oferta, pendente | Oferta pendente | Offering pending | aprovado |
| Estado da oferta, concluída | Oferta concluída | Offering completed | aprovado |

Os textos de Museu reaproveitam os já publicados. Os rótulos de ação atuais ("Marcar como doado", "Marcar oferta" e pares) saem da tela, porque o interruptor mostra o estado (P-UX1).

### Dados necessários

Nenhum dado novo. O estado continua vindo das ações atuais `setMuseumDonated` e `setOfferingCompleted` no Runtime. A UI não decide doação nem conclusão.

### Camadas e estado pessoal

Só UI (`MarkStateButton.tsx` ou componente sucessor em `src/ui/`, `item-sheet.tsx`, `index.css`). Persistência, schema e exportação não mudam. O desenho do interruptor, se vier da fundação Tailwind/shadcn, mora na UI e recebe só `checked`, rótulo e `onClick` já resolvidos.

### Celular

No celular a linha do interruptor não quebra em duas: trilho à esquerda, texto à direita na mesma linha. O alvo de toque do interruptor mantém pelo menos 40px de altura; o texto à direita pode quebrar para duas linhas em telas muito estreitas, sem empurrar o trilho.

---

## 5. Botões de preferência (Vender, Manter, Sem preferência)

### Situação atual

Na ficha do item, os três botões usam a classe `button` comum, com `aria-pressed` (`item-sheet.tsx`). No CSS, o botão pressionado ganha borda `--sky-deep` e fundo `--sky-soft` (`.button[aria-pressed='true']`). O mesmo tratamento vale para qualquer um dos três: olhando a caixinha, não dá para saber de imediato qual dos três está marcado sem ler a borda fina. "Sem preferência" marcado tem o mesmo visual de "Vender" marcado.

A busca mostra a preferência como texto simples quando existe; o controle em si só aparece na ficha.

### Decidido

Os botões Vender, Manter e Sem preferência estão muito iguais; diferenciar o marcado.

### Proposta

Grupo segmentado: os três botões juntos, encostados um no outro, dentro de uma caixa só. O marcado ganha preenchimento forte e um sinal:

- Marcação: fundo `--sky-deep` com texto `--paper` (4,82:1) e peso 700, mais um check pequeno à esquerda do rótulo.
- Não marcados: fundo `--paper`, texto `--ink` (7,09:1), peso 400.
- "Sem preferência" marcado recebe o mesmo preenchimento só quando ele é a escolha atual (o estado `null` continua sendo um dos três valores, como hoje). O check é o sinal principal; a cor nunca é o único sinal.

Esboço em texto:

```text
ANTES
Preferência
[ Vender        ] [ Manter        ] [ Sem preferência ]   <- todos iguais; só a borda muda

DEPOIS (marcado: Vender)
Preferência
[ v Vender (fundo forte) ][ Manter ][ Sem preferência ]   <- grupo encostado, fundo nos dois tons
```

Estados:

| Estado | Visual |
|---|---|
| Marcado | fundo `--sky-deep`, texto `--paper`, check à esquerda, peso 700 |
| Não marcado | fundo `--paper`, texto `--ink`, sem check |
| Foco | contorno atual de 3px, fora do grupo, sem cobrir o check do vizinho |
| Teclado | Tab entra no grupo; cada opção é focável na ordem Vender, Manter, Sem preferência; Espaço ou Enter escolhe |

### Requisitos

- RF-UX.14: exatamente um dos três botões aparece marcado em qualquer momento, como já vale hoje com `aria-pressed`.
- RF-UX.15: o botão marcado se diferencia dos outros por preenchimento, peso e check, nunca só pela cor da borda.
- RF-UX.16: os rótulos atuais Vender, Manter e Sem preferência (e os pares em inglês) permanecem; esta entrega não cria texto novo.
- RF-UX.17: o grupo mantém altura mínima de 40px por opção e aparece em uma linha no desktop.

### Critérios de aceite

- CA-UX.12: com preferência "Vender" gravada, abrir a ficha mostra Vender preenchido com check e os outros dois esvaziados; trocar para "Manter" move o preenchimento e o check no mesmo instante.
- CA-UX.13: com "Sem preferência" gravada, ele é o botão preenchido; os outros dois ficam esvaziados.
- CA-UX.14: recarregar a página mantém o mesmo botão marcado; a busca continua mostrando a preferência em texto quando ela existe.
- CA-UX.15: no celular, o grupo quebra em linhas inteiras sem encolher abaixo de 40px por botão e sem perder o check.

### Dados necessários

Nenhum. A preferência continua sendo `sell`, `keep` ou `null`, gravada pela ação atual `setPreference`.

### Camadas e estado pessoal

Só UI (`item-sheet.tsx`, `index.css`). Schema pessoal e exportação não mudam. A lista do Inventário, se um dia ganhar este mesmo controle, fica fora desta entrega.

---

## Dependências

- Fundação Tailwind/shadcn (`../engineering/tailwind-shadcn.md`): vem antes, mas nenhuma entrega visual depende dela para existir; cada uma pode sair só com CSS próprio.
- Os cinco itens são independentes entre si. Banner e barra podem sair em um PR; ícones das caixinhas em outro; Museu/Templo e Preferência podem sair juntos ou separados, porque tocam bordas diferentes da ficha.
- Textos novos de estado do Templo (seção 4) foram aprovados em 28/12/2026 (P-UX1). Os rótulos de ação saem da tela junto com a entrega da seção 4.

## Decisões de 28/12/2026

- **P-UX1 (interruptor de Museu e Templo):** o interruptor substitui os rótulos de ação e mostra o estado. Templo usa "Oferta pendente" e "Oferta concluída".
- **P-UX2 (banner):** o banner ganha arte nova, original, que converse com a logo, o estilo de arte geral do jogo e a identidade visual do aplicativo. A usuária escolhe entre opções antes de aplicar. Altura e corte continuam no escopo. Pode sair como entrega separada (RF-UX.18, RF-UX.19, CA-UX.16, CA-UX.17). Esta resposta muda a recomendação anterior, que dizia só altura e corte.

## Perguntas abertas

**P-UX3. A data da barra superior vira texto puro ou mantém a pílula sem parecer botão?**
**Recomendação:** texto puro com o separador atual. A pílula imita botão e rouba alinhamento; texto puro resolve os dois problemas de uma vez.

**P-UX4. Os ícones das caixinhas desenham objeto (presente, prédio, pote) ou só formas geométricas?**
**Recomendação:** objeto em traço fino, na linha dos ícones de aba que já existem. Forma geométrica sozinha não distingue "Museu" de "Templo" sem ler o título.
