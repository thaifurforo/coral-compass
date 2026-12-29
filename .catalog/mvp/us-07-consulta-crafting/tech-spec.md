# Spec técnica — US-07 Itens de consulta e crafting, Criação e processamento

**Agrupamento:** MVP
**Status:** Pendente

## Contexto

T-15 ampliou o catálogo até a cobertura anterior do PRD e deixou de fora as receitas de crafting, porque o dump da wiki não trouxe rendimento. Recurso, minério, sucata e máquina de recurso também ficaram de fora. A jogadora pediu esses itens, as receitas do menu Criação, o processamento em máquina, a marcação de máquina possuída e o nível de Domínio.

T-16 muda o contrato. As tasks seguintes implementam ingestão, estado e telas.

## Solução

O catálogo passa a publicar item de consulta e crafting, receita `crafting` com `unlock` e receita `processing` com `machineId`. O estado pessoal sobe para `schemaVersion` 2, com `ownedMachines` e `masteryLevels`. Nome em pt-BR continua saindo do `Game.locres` da instalação local. A wiki preferida continua `coralisland.wiki`, com a Fandom como conferência.

### Decisões técnicas

| Decisão | Alternativas consideradas | Motivo da escolha |
|---|---|---|
| Recorte de consulta e crafting | Todos os nomes de `DT_InventoryItems` | Escolha aprovada: recurso, minério, espólio, máquina e o que a receita pede; roupa, móvel, recado e cosmético ficam de fora |
| `processing` separado de `crafting` | Um único kind com máquina opcional | Menu Criação é instantâneo e pede desbloqueio; máquina processa depois e pede posse |
| Domínio no estado, sem rastreador de missão | Registrar laboratório, missão, DLC e amizade | O MVP já registra fazenda subaquática; o restante aparece na ficha |
| Schema 2 com migração do schema 1 | Recusar arquivo antigo | Exportação anterior não pode perder inventário e marcações |
| Busca no inventário | Listar o catálogo inteiro | O catálogo ampliado precisa continuar usável no celular |

## Tarefas

### T-16 — Revisar contrato do catálogo, da Criação e do processamento
**Descrição:** Atualizar PRD, domínio, arquitetura, interface e specs para a cobertura de consulta e crafting, kinds de receita, máquinas, Domínio, schema 2 e busca do inventário.
**Critérios de aceite relacionados:** cobertura, CA-39, CA-47 a CA-54, CA-93 a CA-99
**Where:** `.catalog/`
**Done when:** os documentos fecham o contrato novo e as tasks seguintes não precisam inventar campo.
**Gate:** revisão dos documentos contra o recorte aprovado
**Depends:** T-15
**Reuses:** contrato atual de receita, utensílio e estado pessoal
**Parallel:** não
**Branch:** `cursor/t-16-contrato-crafting-dba7`
**Tamanho:** M

### T-17 — Ingerir itens de consulta e crafting
**Descrição:** Publicar os itens que faltam no recorte, com nome do jogo, ícone quando houver e preço só se a wiki tiver.
**Critérios de aceite relacionados:** cobertura, CA-90, RNF-06, RNF-09
**Where:** `catalog/`, `scripts/`
**Done when:** o README lista critério, o que entrou e o que ficou de fora; pt-BR confirmado só com texto do jogo.
**Gate:** teste de fonte, versão, ícone e cobertura
**Depends:** T-16
**Reuses:** ingestão de T-15 e o fluxo de `Game.locres`
**Parallel:** não
**Branch:** `cursor/t-17-itens-consulta-dba7`
**Tamanho:** G

### T-18 — Ingerir receitas do menu Criação
**Descrição:** Publicar receitas do menu Criação com rendimento, ingredientes, grupos e desbloqueio.
**Critérios de aceite relacionados:** CA-12, CA-39, CA-97, CA-98
**Where:** `catalog/`, `scripts/`
**Done when:** receita publicada tem rendimento, fonte e unlock; receita sem item casado fica no README.
**Gate:** teste do catálogo e conferência de receita inicial, de Domínio e de laboratório ou oráculo
**Depends:** T-17
**Reuses:** ingestão de itens e grupos
**Parallel:** sim, com T-19, depois de T-17
**Branch:** `cursor/t-18-receitas-criacao-dba7`
**Tamanho:** G

### T-19 — Ingerir receitas de processamento
**Descrição:** Publicar receitas de processamento com máquina, quantidade, rendimento e tempo quando a fonte tiver.
**Critérios de aceite relacionados:** CA-12, CA-16, CA-93
**Where:** `catalog/`, `scripts/`
**Done when:** cada receita de processamento aponta para máquina e o uso artesanal na ficha continua. A T-55 retirou as receitas de grupo da Gosma de Replicação; a máquina e a receita de Criação permanecem.
**Gate:** teste do catálogo e conferência de Furnace, Mason jar e Dehydrator
**Depends:** T-17
**Reuses:** usos artesanais de T-15
**Parallel:** sim, com T-18, depois de T-17
**Branch:** `cursor/t-19-processamento-dba7`
**Tamanho:** G

### T-20 — Gravar máquinas possuídas e níveis de Domínio
**Descrição:** Persistir máquinas e Domínio, com schema 2, exportação, importação e migração do arquivo 1.
**Critérios de aceite relacionados:** CA-46, CA-94, CA-95, CA-76, CA-79, CA-99
**Where:** `src/types`, `src/repository`, `src/service`, `src/runtime`, `src/ui`
**Done when:** máquina e Domínio continuam depois de recarregar; exportar e importar restaura; schema 1 importa sem apagar o restante.
**Gate:** `npm test`
**Depends:** T-16, T-17
**Reuses:** marcação de utensílio e persistência
**Parallel:** não
**Branch:** `cursor/t-20-maquinas-dominio-dba7`
**Tamanho:** M

### T-21 — Prontidão, ficha e inventário com o catálogo ampliado
**Descrição:** Atualizar carga, busca, fichas, prontidão e inventário com busca para Criação e processamento.
**Critérios de aceite relacionados:** CA-12, CA-39, CA-47 a CA-54, CA-93, CA-96 a CA-98
**Where:** `src/service`, `src/runtime`, `src/ui`
**Done when:** Criação e processamento classificam com ingrediente, máquina e Domínio; a ficha mostra desbloqueio e máquina; o inventário busca pelo nome.
**Gate:** `npm test` e conferência no navegador em desktop e celular
**Depends:** T-18, T-19, T-20
**Reuses:** prontidão de T-10
**Parallel:** não
**Branch:** `cursor/t-21-prontidao-crafting-dba7`
**Tamanho:** G

## Impactos

A carga do catálogo deixa de rejeitar crafting com requisito novo e passa a aceitar processamento com máquina. A prontidão deixa de tratar crafting como receita só de ingrediente. O inventário ganha busca. O schema pessoal sobe para 2.

## Referências

- User story: `./user-story.md`
- PRD: [PRD.md](../../PRD.md)
- Domínio: [domain.md](../../domain.md)
- Arquitetura: [architecture.md](../../architecture.md)
