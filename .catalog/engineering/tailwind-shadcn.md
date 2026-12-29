# Fundação Tailwind CSS e shadcn/ui

**Classificação:** chore
**Estado:** proposta
**IDs:** RF-TW, CA-TW

Adoção incremental. A fundação entra depois da coleta de dados e de uma refatoração de dados que faça sentido, e antes das melhorias visuais. Não é migração integral de uma vez. O desenho concreto de versões fica como verificação pendente onde a documentação oficial consultada não confirma a combinação exata.

## Objetivo e limite

Dar base técnica reutilizável às melhorias visuais (`../features/interface-visual.md`): classes utilitárias, primitivos de botão, campo, interruptor e grupo segmentado e tokens do design system num lugar só. Limite: esta fundação não reescreve as telas, não troca regra de domínio, não muda persistência e não move lógica para componente de UI.

## Situação atual

Conferido no código em 28/12/2026:

- `package.json`: `react` e `react-dom` em `^19.3.1`; `vite` em `^8.4.5`; `@vitejs/plugin-react` em `^6.3.1`; `typescript` em `~6.0.3`; `@types/node` em `^26.6.12` já presente nas devDependencies.
- Não há `tailwindcss`, `@tailwindcss/vite` nem qualquer pacote shadcn instalado.
- O estilo é um CSS único, `src/ui/index.css` (939 linhas), importado em `src/ui/main.tsx` depois de `App`. Tokens em `:root` com os nomes que o design system publica (`--mist`, `--paper`, `--ink`, `--muted`, `--line`, `--sky`, `--sky-deep`, `--sky-soft`, `--cream`, `--rose`, `--rose-deep`, `--rose-soft`, `--mark-pending-*`, `--mark-complete-*`, `--coral-start`, `--coral-end`, espaços e raios).
- O `vite.config.ts` já resolve a base `/coral-compass/` para build, preview e GitHub Pages (função `resolveBase`, `pagesBasePath`), e `/` em desenvolvimento. Os plugins atuais são `react()` e um plugin próprio do catálogo. Não há alias `@/` em `tsconfig.app.json` nem em `vite.config.ts`.
- `tsconfig.json` só referencia `tsconfig.app.json` e `tsconfig.node.json`, como a documentação atual do shadcn/ui para Vite pressupõe.
- O lint de camadas vive em `eslint.config.js` (regras `no-restricted-imports` por pasta de camada) com uma conferência em `scripts/check-layer-lint.mjs`, chamado ao final de `npm run lint`.
- A stack já registra Tailwind CSS + shadcn/ui como escolha de estilo e primitivos (`.catalog/stack.md`), pela cobertura da instalação em Vite. O código, porém, ainda usa CSS próprio.

## Decidido

Adoção incremental, como base técnica das melhorias visuais, depois da ingestão e refatoração de dados e antes das melhorias visuais. Não é migração integral de uma vez.

## Proposta

### 1. Convivência com `src/ui/index.css`

A documentação oficial atual do shadcn/ui para projeto Vite existente manda substituir todo o conteúdo de `src/index.css` por um import do Tailwind. **Não seguir essa parte.** Para este projeto, o caminho proposto:

1. Adicionar o plugin oficial do Tailwind para Vite ao `vite.config.ts`, ao lado de `react()` e do plugin do catálogo, sem mexer em `resolveBase` nem na publicação (ver seção 3).
2. Criar um arquivo de entrada do Tailwind separado, por exemplo `src/ui/tailwind.css`, com o import oficial, a declaração dos tokens mapeados (seção 2) e, se a conferência de componentes pedir, o import de estilos do shadcn.
3. Importar esse arquivo em `main.tsx` **antes** de `index.css`, para o CSS próprio atual continuar valendo onde ele já define a regra. A convivência vale só enquanto as telas não migrarem: ao migrar um componente, a regra antiga correspondente sai de `index.css` no mesmo passo, para não haver duas definições brigando pela mesma classe.
4. Não importar o Tailwind no meio de `index.css`.

Risco conhecido, a conferir no primeiro passo: o preflight do Tailwind zera margens, fundos de botão e estilos de lista. Como `index.css` define comportamento por classe na maioria dos casos, o efeito tende a ficar contido; qualquer mudança visível em tela não migrada reprova o passo e volta atrás.

### 2. Tokens do design system como fonte única

Os valores de `.catalog/design-system.md` são a fonte. Nada de paleta padrão nova (neutros em OKLCH dos exemplos oficiais). Mapeamento proposto para os nomes semânticos que os componentes shadcn consomem, sempre apontando para as variáveis já existentes:

| Nome do componente (shadcn) | Aponta para | Valor atual |
|---|---|---|
| `--background` | `--mist` | `#f4fcfb` |
| `--foreground` | `--ink` | `#325d5b` |
| `--card` / `--popover` | `--paper` | `#fffaf4` |
| `--primary` | `--sky-deep` | `#3e7976` |
| `--primary-foreground` | `--paper` | contraste 4,82:1 |
| `--muted` (fundo) | `--sky-soft` | `#e5faf8` |
| `--muted-foreground` | `--muted` | `#407c78` (4,63:1 sobre `--paper`) |
| `--border` / `--input` | `--line` | `#c7eeea` |
| `--ring` | `--sky-deep` | `#3e7976` |
| `--destructive` | `--rose-deep` | `#b5475b` (5,04:1 sobre `--paper`) |
| `--radius` | `--radius-control` | 12px |
| bloco/painel | `--radius-block` | 16px, fora da escala do shadcn |

Atenção ao nome `--muted`: no vocabulário atual ele é a cor do texto de apoio (`#407c78`); no shadcn ele é cor de fundo. O mapeamento acima mantém os dois sem renomear o token antigo: o nome antigo continua sendo texto, e o fundo novo aponta para `--sky-soft`. Os tokens `--mark-pending-bg`, `--mark-complete-bg` e suas bordas continuam existindo para os estados suaves de Museu e Templo; eles não viram `--destructive` nem verde saturado.

Tipografia não muda: Trebuchet MS continua a pilha única, declarada no CSS, sem fonte nova baixada.

### 3. Base `/coral-compass/`

- A base continua resolvida por `resolveBase()` em `vite.config.ts`: `/coral-compass/` em build, preview e GitHub Pages; `/` no desenvolvimento local.
- O plugin do Tailwind não conhece a base e não a altera. Nenhum caminho de asset novo entra por URL absoluta com `/`. Assets públicos seguem por `publicAssetUrl()` (que usa `PUBLIC_BASE_URL` vindo de `import.meta.env.BASE_URL`), como já vale para `logo-mark.png` e `concept-cena.png`.
- Critério: `npm run build` e `npm run check:dist` continuam verdes, e o `dist/index.html` gerado aponta os bundles para `/coral-compass/`.

### 4. Primeiros componentes

Nesta ordem, cada um substituindo o equivalente atual na mesma entrega, sem tela migrada inteira:

1. **Button** — substitui `.button` nos usos migrados (voltar, preferências). Raio de controle, altura mínima de 40px, primário em `--sky-deep`, secundário em `--paper`, estado pressionado via `aria-pressed`, como o design system já descreve.
2. **Input e Select nativo** — substitui o tratamento comum de campo. O Select continua o elemento nativo do navegador (`<select>`), com o mesmo visual; o Select customizado do shadcn fica fora desta fundação (ver "o que não migrar").
3. **Switch (interruptor)** — para Museu e Templo, com o texto de estado à direita (`../features/interface-visual.md`). Recebe `checked`, rótulo acessível e `onClick` já resolvidos; quem grava continua sendo o Runtime.
4. **ToggleGroup segmentado** — para Vender, Manter e Sem preferência, exclusivo, com um marcado por vez e o estado marcado legível sem depender só de cor.
5. **Card/Surface** — só quando uma caixinha da ficha migrar; antes disso, nenhum componente novo entra sem uso.

Utilitário `cn` (junção de classes) mora na UI, num arquivo curto e próprio. Os componentes gerados ficam dentro de `src/ui/` (proposta: `src/ui/components/ui/`), e os imports internos seguem relativos, como todo o código atual. Sem pasta nova fora da camada de UI.

### 5. Efeito no tamanho do build

- O Tailwind deste projeto é gerado por varredura: só entram no CSS as classes encontradas no código-fonte. CSS sem uso não vai para o pacote.
- Cada componente shadcn traz o seu JavaScript; componente não importado não entra.
- O CSS próprio atual não sai nesta fundação; ele encolhe componente a componente, à medida que as telas migram.
- Medição obrigatória no primeiro passo e em cada componente novo: rodar o build e `npm run check:dist`, anotar o tamanho dos bundles CSS e JS do `dist` antes e depois. Aumento de CSS e JS entra no registro da entrega; aumento sem explicação reprova o passo. Não há meta numérica fechada nesta proposta, porque o tamanho inicial conferido ainda não foi medido.

### 6. Lint de camadas

- Os componentes novos ficam em `src/ui/`, então a regra atual de `eslint.config.js` para a UI (bloquear import de `repository`, `service` e `config`) já vale para eles.
- Nenhum componente pode importar Runtime, Service, Repository ou Config: recebe estado e callbacks já resolvidos. `cn` é função pura, sem import de camada.
- Não introduzir o alias `@/` nesta fundação. Um alias global (`@/*` para `./src/*`) deixaria um import como `@/repository/...` fora do padrão de caminho que a regra atual enxerga com folga, e exigiria alargar o lint ao mesmo tempo. Import relativo elimina o risco sem tocar na regra.
- Acrescentar uma fixture de conferência ao espírito de `scripts/check-layer-lint.mjs`: um arquivo sob `src/ui/` tentando importar de Repository deve continuar bloqueado depois da fundação. O script atual já cobre esse caso; ele continua no `npm run lint` sem alteração.

### 7. O que não migrar

- Não reescrever `index.css` inteiro nem apagar classes ainda em uso.
- Não migrar tela inteira de uma vez; cada tela migra componente a componente, quando a melhoria visual correspondente pedir.
- Não adotar modo escuro, paleta padrão do shadcn, fonte nova nem escala de raio nova.
- Não trocar o `<select>` nativo pelo Select customizado nesta fundação.
- Não usar o gerador de projeto do shadcn (que recria o projeto) nem o comando que substitui o CSS inteiro.
- Não mover regra de domínio, cálculo de preço, classificação de receita ou decisão de plantio para componente.
- Não escolher ícone do jogo em componente: ícone continua vindo do catálogo pela consulta do Runtime.

## Requisitos

- RF-TW.1: o build continua gerando o aplicativo com base `/coral-compass/`, e `npm run build` e `npm run check:dist` passam.
- RF-TW.2: os tokens consumidos pelos componentes apontam para os valores de `.catalog/design-system.md`, sem cor nova de texto e sem fonte nova.
- RF-TW.3: `src/ui/index.css` continua importado e válido durante a convivência; nenhuma tela não migrada muda de aparência por causa da fundação.
- RF-TW.4: cada componente novo entra dentro de `src/ui/`, só com estado e callbacks já resolvidos, sem importar outra camada.
- RF-TW.5: todo componente novo é usado por pelo menos um controle real na entrega em que entra; componente sem uso não é instalado.
- RF-TW.6: o lint de camadas continua bloqueando import da UI para Repository, e `npm run lint` roda a conferência existente.
- RF-TW.7: cada passo registra o tamanho dos bundles CSS e JS antes e depois.

## Critérios de aceite

- CA-TW.1: com a fundação instalada e nenhum componente migrado, `npm run lint`, `npm run typecheck`, `npm run test:unit` e `npm run build` passam, e as telas aparecem iguais às de antes.
- CA-TW.2: o CSS gerado contém só as classes em uso; conferir no `dist` que não há pacote do catálogo duplicado nem caminho absoluto fora da base `/coral-compass/`.
- CA-TW.3: um botão migrado mostra o mesmo foco visível, a mesma altura mínima de 40px e o mesmo estado pressionado de antes.
- CA-TW.4: importar Repository de dentro de `src/ui/` com um componente novo continua bloqueado pelo lint, com a mensagem de remediação atual.
- CA-TW.5: o registro de tamanho de cada passo acompanha a entrega; bundle que cresce sem componente correspondente reprova o passo.

## Verificações pendentes

As páginas oficiais consultadas em 28/12/2026 (`https://tailwindcss.com/docs/installation/using-vite`, `https://ui.shadcn.com/docs/installation/vite` e `https://ui.shadcn.com/docs/installation/manual`) descrevem o caminho genérico para Vite atual, sem tabela de versões. Portanto, fica como **verificação pendente** para a tarefa de implementação, antes de qualquer instalação:

- **VP-TW1.** A combinação exata instalada hoje — React `^19.3.1`, Vite `^8.4.5`, `@vitejs/plugin-react` `^6.3.1`, TypeScript `~6.0.3` — com Tailwind CSS v4 via `@tailwindcss/vite` e com os pacotes atuais do shadcn/ui para Vite. Não confirmar por memória.
- **VP-TW2.** As dependências reais de cada componente candidato (Button, Switch, ToggleGroup, Input): nome do pacote, origem (Radix, Base UI ou outro) e versão. A página manual consultada lista pacotes de apoio (`class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`); o que cada componente puxa precisa da página oficial do componente.
- **VP-TW3.** Se a folha de entrada atual do shadcn (`shadcn/tailwind.css`, `@custom-variant`, `@theme inline`) é exigida pelos componentes escolhidos, ou se basta `@import "tailwindcss"` com as variáveis mapeadas na seção 2.
- **VP-TW4.** Efeito do preflight do Tailwind v4 sobre `index.css` neste projeto específico (botões, listas, títulos), medido em tela não migrada antes de seguir.

## Dados necessários

Nenhum dado de catálogo nem de estado pessoal. A fundação não cria campo, não muda schema e não toca em `catalog/`.

## Camadas e estado pessoal

Types, Config, Repository, Service e Runtime não mudam. Tudo entra na camada de UI (`src/ui/`), inclusive o arquivo de entrada do Tailwind e o utilitário `cn`. O plugin entra em `vite.config.ts` sem alterar a resolução de base. Estado pessoal e exportação não ganham campo.

## Dependências

- Depois da coleta de dados e de eventual refatoração de catálogo; antes das melhorias visuais em `../features/interface-visual.md`.
- VP-TW1 a VP-TW4 precisam estar respondidas com a documentação oficial antes do primeiro pull request de fundação.

## Perguntas abertas

**P-TW1. A fundação instala só o plugin do Tailwind e os tokens, deixando os componentes para as entregas visuais?**
**Recomendação:** sim. Fundação mínima primeiro (plugin, tokens, medição de tamanho, prova de que nada muda em tela); Button, Switch e ToggleGroup entram um por vez, nas entregas visuais que os usam.

**P-TW2. O Select continua nativo mesmo depois da fundação?**
**Recomendação:** sim, nesta fundação. O `<select>` nativo já atende teclado, celular e leitor de tela; trocar por um customizado é decisão própria, com testes próprios.

**P-TW3. Vale introduzir o alias `@/` para importar os componentes novos?**
**Recomendação:** não, nesta fundação. Import relativo mantém o lint de camadas simples e no padrão do código atual. O alias pode voltar como decisão própria, junto do ajuste correspondente no lint.
