# Coral Compass — Design system

Status: aprovado junto com a interface. As tasks foram aprovadas. A implementação começa por T-01 e T-02.

Os tokens abaixo saíram do ícone aprovado e do protótipo com a paleta ajustada. A tipografia do produto é Trebuchet MS.

## Cores

| Token | Valor | Uso |
|---|---|---|
| `--mist` | `#f4fcfb` | Fundo da página |
| `--paper` | `#fffaf4` | Superfície de campo, painel e aba inativa |
| `--ink` | `#325d5b` | Texto principal e título de conteúdo |
| `--muted` | `#407c78` | Texto de apoio |
| `--line` | `#c7eeea` | Borda e divisor |
| `--sky` | `#6be0da` | Turquesa do ícone, faixa ilustrada e destaque |
| `--sky-deep` | `#3e7976` | Texto e ícone sobre fundo claro de turquesa |
| `--sky-soft` | `#e5faf8` | Fundo de bloco informativo |
| `--cream` | `#fdf4e2` | Creme do ícone e detalhe da cena |
| `--rose` | `#fb6c78` | Coral do ícone. Só marca e ilustração, não texto |
| `--rose-deep` | `#b5475b` | Nome da marca, aviso e texto sobre fundo rosado |
| `--rose-soft` | `#ffe8ea` | Fundo da aba ativa e do bloco do que não amadurece |
| `--mark-pending-bg` | `rgba(255, 232, 234, 0.88)` | Fundo suave do botão de marcação em estado pendente |
| `--mark-pending-border` | `#f3cdd2` | Borda do botão de marcação em estado pendente |
| `--mark-complete-bg` | `rgba(227, 246, 240, 0.92)` | Fundo suave do botão de marcação em estado concluído |
| `--mark-complete-border` | `#b8e2d6` | Borda do botão de marcação em estado concluído |
| `--gift-out-stock-opacity` | `0.35` | Opacidade do item fora do estoque na aba Presentes |
| `--coral-start` | `#fe7f68` | Início do degradê do coral no logo |
| `--coral-end` | `#fb5e7a` | Fim do degradê do coral no logo |

O logo mantém as cores originais do ícone, inclusive o degradê do coral. A interface usa a paleta acima. O coral claro `#fb6c78` não é cor de texto: o contraste com o fundo fica abaixo de 3:1.

Texto principal usa `--ink`. Texto de apoio usa `--muted`. Aviso e nome da marca usam `--rose-deep`.

Os tokens `--mark-pending-*` e `--mark-complete-*` são fundos suaves e semitransparentes para o botão de museu e de oferta. Eles não reutilizam `--rose` nem `--rose-soft` como fundo do botão, para evitar vermelho saturado de alerta. O verde concluído também fica claro e translúcido, não saturado. Ícone e rótulo do botão usam `--ink` nos dois estados, para manter contraste de pelo menos 4,5:1 sobre esses fundos.

## Tipografia

| Papel | Família | Tamanho | Peso |
|---|---|---|---|
| Marca | Trebuchet MS, Segoe UI, sans-serif | 22px | 700 |
| Título de tela | Trebuchet MS, Segoe UI, sans-serif | 28px no desktop, 26px no celular | 700 |
| Título de bloco | Trebuchet MS, Segoe UI, sans-serif | 18px | 700 |
| Corpo | Trebuchet MS, Segoe UI, sans-serif | 16px | 400 |
| Apoio | Trebuchet MS, Segoe UI, sans-serif | 14px | 400 |
| Aba | Trebuchet MS, Segoe UI, sans-serif | 14px | 700 |

Não usar fonte serifada. A pilha de fallback só entra quando Trebuchet MS não estiver instalada.

## Espaço, raio e elevação

| Token | Valor | Uso |
|---|---|---|
| Espaço base | 8px | Intervalo interno |
| Espaço de seção | 16px | Entre blocos |
| Espaço de tela | 24px | Margem do conteúdo |
| Raio de controle | 12px | Botão, campo, aba |
| Raio de bloco | 16px | Painel e estado vazio |
| Raio do logo | círculo | Marca recortada |
| Elevação | nenhuma sombra pesada | Separação por borda `--line` e fundo |

## Componentes

- **Button.** Altura mínima de 40px. Primário com fundo `--sky-deep` e texto claro. Secundário com fundo `--paper`, borda `--line` e texto `--ink`. Estado pressionado usa `aria-pressed`.
- **Botão de marcação (`MarkStateButton`).** Variante do botão secundário usada na ficha do item para museu e para cada oferta de templo. O mesmo controle alterna entre pendente e concluído. Classes: `button mark-button` mais `mark-button--pending` ou `mark-button--completed`. Layout em linha com ícone SVG de 18px (`mark-button__icon`) e rótulo em `<span>`; espaçamento de 8px entre ícone e texto; peso 600 no rótulo. Pendente: ícone em X (traço `currentColor`) e fundo `--mark-pending-bg` com borda `--mark-pending-border`. Concluído: ícone em check e fundo `--mark-complete-bg` com borda `--mark-complete-border`. Nos dois estados, cor do texto e do traço do ícone é `--ink`. O ícone decorativo fica com `aria-hidden="true"`. A prop `label` traz o texto publicado no idioma atual; a UI não inventa rótulo. A gravação continua nas ações do Runtime (`setMuseumDonated` e `setOfferingCompleted`); museu e oferta permanecem independentes.
- **Input.** Rótulo visível acima do campo. Fundo `--paper`. Foco com contorno visível em `--sky-deep`.
- **Select.** Mesmo tratamento do campo. Usado no idioma, na estação, na Classificação da Cidade e no NPC da aba Presentes.
- **Link de navegação interna.** Resultado de busca, uso de receita e linha de plantio são botões com nome acessível, não links sem rótulo.
- **Heading.** Um `h1` por tela. Blocos da ficha usam `h2`.
- **Surface.** Painel com fundo `--paper` ou `--sky-soft`, borda `--line` e raio de 16px.
- **Aba.** Cinco abas: Busca, Presentes, Receitas, Inventário e Calendário. A ativa tem fundo `--rose-soft` e texto `--ink`, para o contraste ficar em pelo menos 4,5:1. As outras têm fundo `--paper` e texto `--ink`. No celular, cinco colunas na mesma faixa, com rótulo e ícone compactos.
- **Ícone do jogo.** Imagem vinda da referência do catálogo, com texto alternativo “Ícone do jogo:” seguido do nome exibido. Se a referência vier `missing`, a tela mostra o nome e o aviso de ícone ausente.
- **Aviso.** Texto `--rose-deep` para pt-BR não confirmado, ícone ausente, dado não informado e erro.
- **Ilustração de cromo.** SVG da cena, da busca, do inventário, dos presentes e do calendário. Não substitui o ícone do jogo.
- **Lista de presente.** Cada item é um botão no mesmo padrão de resultado de busca. Classe em estoque: opacidade 1 e cor plena. Classe fora de estoque: `filter: grayscale(1)` e opacidade `--gift-out-stock-opacity`, mantendo nome e ícone legíveis.
- **Painel de configurações.** Mesmo `Surface` e campo de formulário. Fieldset com rádio para escopo de presentes. Nesta release não inclui interruptor de save nem upload de arquivo.
- **Bloco de presentes na ficha.** Lista com divisor `--line`; cada linha mostra NPC e grau. Aviso de save usa o mesmo **Aviso** `--rose-deep`.
- **Produção e Usos na ficha do item.** Os blocos compartilham superfície neutra e distinguem seus conteúdos por texto, não por cores de prontidão, posse ou estoque. Ingredientes e equipamentos usam ícones do catálogo quando disponíveis; a ausência não autoriza ícone inventado. A semântica de prontidão da aba Receitas permanece separada.

## Ícone do jogo e cromo

O ícone de item, receita, grupo de ingrediente, utensílio e cultura é o ícone do jogo, o mesmo disponível nas wikis. Ele entra no catálogo na ingestão. A UI só exibe a referência devolvida pela consulta.

Ícones de aba, seta, moeda, museu, templo e presentes são cromo da interface. Eles não representam item do jogo. O ícone da aba Presentes não substitui o ícone do item na lista.

## Movimento

A troca de aba e de tela é imediata. Não há animação obrigatória. Se alguma transição for adicionada depois, ela deve respeitar `prefers-reduced-motion`.
