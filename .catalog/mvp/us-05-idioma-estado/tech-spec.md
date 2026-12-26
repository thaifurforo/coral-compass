# Spec técnica — US-05 Idioma e estado pessoal

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

O estado pessoal fica em `localStorage`. A exportação é um JSON local com `schemaVersion`. Importação inválida não grava.

## Solução

`setLanguage`, `exportPlayerState`, `importPlayerState` e `clearPlayerState`. A tela de estado pessoal tem Baixar cópia, escolha de arquivo e Limpar estado com confirmação. O botão de demonstração do protótipo não entra.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| `localStorage` | IndexedDB | Volume pequeno, ADR-03 |
| `schemaVersion` obrigatória | Aceitar qualquer JSON | Importação não pode corromper marcações |

## Tarefas

### T-12 — Persistir estado pessoal
**Descrição:** Gravar e restaurar idioma, data, desbloqueios, inventário, utensílios, museu, ofertas e preferências. Quota estourada aparece como erro e não apaga o catálogo.
**Critérios de aceite relacionados:** CA-76, CA-77, CA-89, KPI-02
**Where:** `src/repository`, `src/runtime`
**Done when:** teste grava o estado, recria o repositório e lê o mesmo documento.
**Gate:** `npm test`
**Depends:** T-03
**Reuses:** Config da chave e da versão do schema
**Parallel:** sim, depois de T-03, com as telas que ainda não gravam
**Branch:** `cursor/t-12-persistencia-dba7`
**Tamanho:** M

### T-13 — Exportar, importar e limpar
**Descrição:** Baixar o JSON, importar arquivo válido, recusar inválido e limpar o estado pessoal. Idioma volta a pt-BR ao limpar. Catálogo permanece.
**Critérios de aceite relacionados:** CA-78 a CA-82, CA-91, KPI-05
**Where:** `src/service`, `src/repository`, `src/ui`
**Done when:** exportar, limpar e importar restaura marcações, inventário e idioma; arquivo inválido mostra “Arquivo inválido. O estado atual foi mantido.”
**Gate:** `npm test` e conferência com [mockup-estado.png](../../assets/interface/mockup-estado.png)
**Depends:** T-12
**Reuses:** persistência
**Parallel:** não
**Branch:** `cursor/t-13-arquivo-dba7`
**Tamanho:** M

### T-14 — Troca de idioma nas telas
**Descrição:** Seletor de idioma no cabeçalho. Textos da interface e nomes do jogo acompanham a escolha. Trocar idioma não muda ids gravados.
**Critérios de aceite relacionados:** CA-85, CA-86, CA-87, CA-88, CA-90, CA-92
**Where:** `src/service`, `src/ui`
**Done when:** com pt-BR, um nome confirmado aparece com o texto do jogo; com inglês, aparece o nome original; nome não confirmado continua em inglês com aviso nos dois idiomas de tela, e o aviso só aparece quando o idioma pedido é pt-BR.
**Gate:** `npm test`
**Depends:** T-04, T-12
**Reuses:** resolução de nome
**Parallel:** não
**Branch:** `cursor/t-14-idioma-dba7`
**Tamanho:** M

## Impactos

Nenhum contrato novo. A UI continua sem ler `localStorage` direto.

## Referências

- User story: `./user-story.md`
- Arquitetura: [architecture.md](../../architecture.md)
