# Spec técnica — US-01 Casco e carga do catálogo

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

O aplicativo ainda não existe. Esta story cria o projeto, as camadas, a carga do catálogo semente e o casco aprovado.

## Solução

A UI chama só o Runtime. `startApp` carrega o catálogo, restaura o estado e devolve idioma, estado e versão. Catálogo ausente ou inválido vira erro de tela.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| Vite, React e TypeScript | Next.js | Arquitetura aprovada, aplicativo estático |
| Casco com quatro abas | Outras navegações do debate | Interface aprovada |
| Trebuchet MS e grade de duas colunas no celular | Outra fonte ou abas em uma linha | Decisão aprovada da interface |

## Tarefas

### T-01 — Scaffold, camadas e lint
**Descrição:** Criar o aplicativo Vite com React e TypeScript, pastas Types, Config, Repository, Service, Runtime e UI, TypeScript strict e ESLint que bloqueia import fora da ordem das camadas.
**Critérios de aceite relacionados:** RNF-01, RNF-04
**Where:** raiz do repositório, `src/`
**Done when:** `npm run build` gera o aplicativo, e um import da UI para Repository falha no lint com a mensagem de remediação.
**Gate:** `npm run build` e `npm run lint`
**Depends:** nenhuma
**Reuses:** nada
**Parallel:** sim, com T-02
**Branch:** `cursor/t-01-scaffold-dba7`
**Tamanho:** M

### T-03 — Repositório do catálogo e startApp
**Descrição:** Ler o JSON do catálogo e os arquivos de ícone. Expor `startApp` com idioma, estado e versão. Falha de catálogo não inventa item.
**Critérios de aceite relacionados:** RNF-03, RNF-07
**Where:** `src/repository`, `src/runtime`
**Done when:** teste carrega o semente e teste de catálogo inválido devolve erro.
**Gate:** `npm test`
**Depends:** T-01, T-02
**Reuses:** catálogo semente de T-02
**Parallel:** não
**Branch:** `cursor/t-03-carga-catalogo-dba7`
**Tamanho:** M

### T-05 — Casco, abas e estados de carga
**Descrição:** Montar cabeçalho, cena, quatro abas, grade de duas colunas até 640px, logo, tokens e estados de carregamento e falha do catálogo. Exportar abre o estado pessoal, ainda sem o arquivo.
**Critérios de aceite relacionados:** CA-84, RNF-04, RNF-07
**Where:** `src/ui`
**Done when:** a tela inicial mostra o casco em pt-BR, as abas trocam o conteúdo, e a falha de catálogo aparece sem lista inventada.
**Gate:** `npm test` e conferência visual contra os mockups de busca e celular
**Depends:** T-01, T-04
**Reuses:** [logo-mark.png](../../assets/interface/logo-mark.png), [mockup-busca.png](../../assets/interface/mockup-busca.png), [mockup-celular.png](../../assets/interface/mockup-celular.png), [design-system.md](../../design-system.md)
**Parallel:** não
**Branch:** `cursor/t-05-casco-dba7`
**Tamanho:** M

## Impactos

Cria o aplicativo. Não muda contrato. O catálogo lido é o semente de T-02.

## Referências

- User story: `./user-story.md`
- Arquitetura: [architecture.md](../../architecture.md)
