# Coral Compass — Stack Técnica

## Stack recomendada

| Camada | Tecnologia | Justificativa | RNF atendido |
|---|---|---|---|
| UI | React + TypeScript | Telas de busca, ficha, receitas, inventário e calendário, com estado de interação separado das regras | RNF-02, RNF-04, RNF-07 |
| Build | Vite, template `react-ts` | O MVP é aplicativo web estático. Vite gera HTML, CSS e JS sem servidor de aplicação | RNF-01 |
| Estilo e primitivos | Tailwind CSS + shadcn/ui | A documentação oficial do shadcn/ui cobre instalação em Vite. Os primitivos ficam na UI | RNF-04, RNF-07 |
| Domínio | TypeScript strict | Preço, busca, receitas, calendário e idioma ficam em funções tipadas e testáveis | RNF-02, RNF-03, RNF-06, RNF-09 |
| Catálogo | JSON versionado e arquivos de ícone no repositório | O catálogo fica separado da interface, com versão, fonte, data e o ícone do jogo já ingerido | RNF-03, RNF-09 |
| Estado pessoal | `localStorage` | Marcações, inventário, data e idioma são um documento pequeno. A MDN indica Web Storage para dado pequeno e persistente no navegador | RNF-01, RNF-05 |
| Arquivo pessoal | JSON local de exportação e importação | Recupera o estado se o navegador limpar os dados. O arquivo não entra no repositório | RNF-05, RNF-08 |
| Testes | Vitest | Runner nativo do Vite para as regras de domínio e para o contrato do estado pessoal | RNF-02, RNF-06 |
| Limite de camadas | TypeScript strict + ESLint com regra de import | Impede a UI de importar repositório ou regra de domínio | RNF-03, RNF-09 |
| Publicação | GitHub Pages, via GitHub Actions | Um site por repositório. Produção na raiz. Teste em `/preview/`, publicado pela pipe manual | RNF-01, RNF-08 |
| CI | GitHub Actions em cada pull request e push para `main` | Em PR, sensores classificados pelo diff rodam antes do merge. Em `main`, T-42 seleciona sensores pelo diff completo e pendências desde a última produção verificada; sem histórico ou evidência confiável, executa sensores integrais e deploy com smoke. A release ocorre em todo merge. O Pages de teste publica só pela pipe manual | RNF-01, RNF-08 |

## Direção geral

- Aplicativo web estático, usável em desktop e celular.
- Publicação de produção no GitHub Pages em `https://thaifurforo.github.io/coral-compass/`.
- Ambiente de teste no GitHub Pages em `https://thaifurforo.github.io/coral-compass/preview/`, publicado à mão a partir de um pull request.
- Sem conta, sem API e sem servidor que guarde dado da jogadora.
- Catálogo lido de arquivos versionados. Progresso pessoal só no navegador e no arquivo de exportação.
- Ingestão do catálogo acontece antes do uso, fora do aplicativo. O MVP não lê a wiki durante a consulta.
- Nomes do jogo ficam no catálogo em inglês e em pt-BR. A UI só escolhe o texto já confirmado.
- Ícones de item, receita, grupo e utensílio ficam no catálogo, com a fonte da wiki. A consulta devolve a referência do arquivo. A UI não busca a wiki.

## Alternativas descartadas

### Next.js
- É o padrão comum para aplicativo web com servidor, rotas e renderização no servidor.
- Descartado no MVP porque o PRD não pede servidor, conta nem dado remoto. Exportação estática do Next.js resolveria, mas acrescenta modelo de servidor sem uso.

### Tauri + React + sidecar, no estilo FOM Oracle
- Serve para ler save e instalação local do jogo.
- Descartado porque o Coral Compass é aplicativo web e o MVP não lê save.

### IndexedDB
- Adequado para catálogo grande ou consulta indexada no navegador.
- Descartado no MVP: o catálogo vem versionado com o aplicativo, e o estado pessoal cabe em `localStorage`. Se o inventário crescer além desse limite, a persistência pode migrar sem mudar as regras de domínio.

### Backend com banco
- Facilitaria sincronizar aparelhos.
- Descartado porque o PRD deixa conta e sincronização fora do MVP e proíbe servidor que guarde dado da jogadora.

### Publicar a partir da branch `gh-pages` ou da pasta `/docs`
- O GitHub Pages também publica arquivos já commitados.
- Descartado porque o Vite precisa de build, e o artefato gerado não deve entrar no repositório. A publicação sai do workflow, depois dos sensores do pull request.
