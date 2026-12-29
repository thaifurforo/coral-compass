# Epic: MVP — Coral Compass

Status: aprovado. A implementação começa por T-01 e T-02, cada uma na própria branch e no próprio pull request.
Criado: 2026-12-26
Branch de integração: `main`
PRD: [.catalog/PRD.md](../PRD.md)
Arquitetura: [.catalog/architecture.md](../architecture.md)
Interface: [.catalog/interface.md](../interface.md)
Solução técnica: [.catalog/tech-solution.md](../tech-solution.md)

Tracking: `project_tracking.tool: github`, repositório `thaifurforo/coral-compass`. Release: `github-auto-release`.

As issues abaixo são o registro das stories e das tasks. Elas estão no milestone [MVP](https://github.com/thaifurforo/coral-compass/milestone/1) e no quadro [Coral Compass](https://github.com/users/thaifurforo/projects/4). As stories são sub-issues do PRD, e cada task é sub-issue da sua story. O markdown continua como texto de especificação.

| Item | Issue |
|---|---|
| PRD | [#3](https://github.com/thaifurforo/coral-compass/issues/3) |
| Arquitetura e solução técnica | [#4](https://github.com/thaifurforo/coral-compass/issues/4) |
| US-01 | [#5](https://github.com/thaifurforo/coral-compass/issues/5) |
| US-02 | [#6](https://github.com/thaifurforo/coral-compass/issues/6) |
| US-03 | [#7](https://github.com/thaifurforo/coral-compass/issues/7) |
| US-04 | [#8](https://github.com/thaifurforo/coral-compass/issues/8) |
| US-05 | [#9](https://github.com/thaifurforo/coral-compass/issues/9) |
| US-06 | [#10](https://github.com/thaifurforo/coral-compass/issues/10) |
| T-01 | [#11](https://github.com/thaifurforo/coral-compass/issues/11) |
| T-02 | [#12](https://github.com/thaifurforo/coral-compass/issues/12) |
| T-03 | [#13](https://github.com/thaifurforo/coral-compass/issues/13) |
| T-04 | [#14](https://github.com/thaifurforo/coral-compass/issues/14) |
| T-05 | [#15](https://github.com/thaifurforo/coral-compass/issues/15) |
| T-06 | [#16](https://github.com/thaifurforo/coral-compass/issues/16) |
| T-07 | [#17](https://github.com/thaifurforo/coral-compass/issues/17) |
| T-08 | [#18](https://github.com/thaifurforo/coral-compass/issues/18) |
| T-09 | [#19](https://github.com/thaifurforo/coral-compass/issues/19) |
| T-10 | [#20](https://github.com/thaifurforo/coral-compass/issues/20) |
| T-11 | [#21](https://github.com/thaifurforo/coral-compass/issues/21) |
| T-12 | [#22](https://github.com/thaifurforo/coral-compass/issues/22) |
| T-13 | [#23](https://github.com/thaifurforo/coral-compass/issues/23) |
| T-14 | [#24](https://github.com/thaifurforo/coral-compass/issues/24) |
| T-15 | [#25](https://github.com/thaifurforo/coral-compass/issues/25) |
| US-07 | [#46](https://github.com/thaifurforo/coral-compass/issues/46) |
| T-16 | [#47](https://github.com/thaifurforo/coral-compass/issues/47) |
| T-17 | [#48](https://github.com/thaifurforo/coral-compass/issues/48) |
| T-18 | [#49](https://github.com/thaifurforo/coral-compass/issues/49) |
| T-19 | [#50](https://github.com/thaifurforo/coral-compass/issues/50) |
| T-20 | [#51](https://github.com/thaifurforo/coral-compass/issues/51) |
| T-21 | [#52](https://github.com/thaifurforo/coral-compass/issues/52) |
| US-08 | [#59](https://github.com/thaifurforo/coral-compass/issues/59) |
| T-22 | [#60](https://github.com/thaifurforo/coral-compass/issues/60) |
| T-23 | [#61](https://github.com/thaifurforo/coral-compass/issues/61) |
| T-24 | [#62](https://github.com/thaifurforo/coral-compass/issues/62) |

## Decisões deste breakdown

- Catálogo: primeiro um conjunto semente validado, com fonte e ícone. A ampliação para a cobertura do MVP vem depois dessa validação.
- Stories: agrupadas por tela. Fundação e catálogo ficam em stories próprias, porque não são telas.
- Implementação: uma branch e um pull request por task. A base é `main`, ou a branch da task da qual ela depende, enquanto essa dependência não estiver em `main`.
- Cada pull request fecha a issue da task, usa branch `{tipo}/{numero-da-issue}-{slug}` e roda o CI e o gate descritos em [cicd.md](../cicd.md). O merge em `main` publica o GitHub Pages de produção e a GitHub Release só se esses sensores passarem. O ambiente de teste publica à mão o pull request escolhido.
- Nome da branch: `{tipo}/{numero-da-issue}-{slug}`, em minúsculas. Tipos: `feature`, `fix`, `hotfix`, `chore`, `refactor`, `docs` e `release`.
- Estimativa: o tamanho relativo fica em P, M ou G, sem prazo em dias.

## Catálogo semente

O semente cobre o conjunto pedido pelo PRD antes de ampliar a ingestão:

- Os 9 utensílios de partida, com o texto do jogo em pt-BR quando confirmado
- Turnip, com preço, uso, museu, oferta Spring Sesajen e ícone
- Fish soup, com Sake, Any fish, Any vegetable e Pot
- Shrimp, como membro de Any fish, para o KPI-03
- Um item doável no museu
- Uma cultura de 4 dias e uma de 10 dias da mesma estação, para o exemplo do dia 20
- Qualidade, estação e Classificação da Cidade usados por esse conjunto

Nome em pt-BR só entra como confirmado quando a fonte for o texto do jogo. Ícone entra com arquivo local e URL da wiki. Fixture inventado não substitui esse semente.

## User stories

- [ ] US-01: Casco e carga do catálogo (T-01, T-03, T-05)
- [ ] US-02: Busca e ficha do item (T-04, T-06, T-07, T-08)
- [ ] US-03: Receitas e inventário (T-09, T-10)
- [ ] US-04: Calendário de plantio (T-11)
- [ ] US-05: Idioma e estado pessoal (T-12, T-13, T-14)
- [ ] US-06: Catálogo semente e ampliação (T-02, T-15)
- [ ] US-07: Itens de consulta e crafting, Criação e processamento (T-16, T-17, T-18, T-19, T-20, T-21)
- [ ] US-08: Busca no inventário e vínculo com as fichas (T-22, T-23, T-24)

## Rastreio RF → story

| RF | Story |
|---|---|
| RF-01, RF-02, RF-03, RF-04, RF-05, RF-06 | US-02 |
| RF-07, RF-08, RF-09 | US-03 |
| RF-10, RF-11 | US-04 |
| RF-12, RF-13, RF-14 | US-05 |
| Cobertura do catálogo, RNF-03, RNF-09 | US-06 |
| Consulta e crafting, RF-03, RF-07, RF-08, RF-09, RF-12, RF-13 | US-07 |
| Casco, RNF-01, RNF-04, RNF-07 | US-01 |
| CA-100 a CA-106 | US-08 |

RF-14 começa no casco, com padrão pt-BR, e fecha na US-05. RF-12 atravessa as telas que gravam estado e fecha na US-05.

## Tasks

| Task | Story | Descrição | Depende | Paralela |
|---|---|---|---|---|
| T-01 | US-01 | Scaffold Vite, camadas e lint | nenhuma | sim, com T-02 |
| T-02 | US-06 | Ingerir o catálogo semente | nenhuma | sim, com T-01 |
| T-03 | US-01 | Repositório do catálogo e `startApp` | T-01, T-02 | não |
| T-04 | US-02 | Resolver nome e ícone | T-03 | não |
| T-05 | US-01 | Casco, abas e estados de carga | T-01, T-04 | não |
| T-06 | US-02 | Busca de item | T-04, T-05 | não |
| T-07 | US-02 | Ficha: preço e usos | T-06 | não |
| T-08 | US-02 | Museu, templo e preferência | T-07, T-12 | não |
| T-09 | US-03 | Inventário e utensílios | T-04, T-05, T-12 | não |
| T-10 | US-03 | Receitas, ficha e prontidão | T-09 | não |
| T-11 | US-04 | Data e listas de plantio | T-04, T-05, T-12 | sim, com T-09 e T-10 depois de T-12 |
| T-12 | US-05 | Persistir estado pessoal | T-03 | não |
| T-13 | US-05 | Exportar, importar e limpar | T-12 | não |
| T-14 | US-05 | Troca de idioma nas telas | T-04, T-12 | não |
| T-15 | US-06 | Ampliar o catálogo do MVP | T-02, T-07, T-10, T-11 | não |
| T-16 | US-07 | Revisar contrato do catálogo, da Criação e do processamento | T-15 | não |
| T-17 | US-07 | Ingerir itens de consulta e crafting | T-16 | não |
| T-18 | US-07 | Ingerir receitas do menu Criação | T-17 | sim, com T-19, depois de T-17 |
| T-19 | US-07 | Ingerir receitas de processamento | T-17 | sim, com T-18, depois de T-17 |
| T-20 | US-07 | Gravar máquinas possuídas e níveis de Domínio | T-16, T-17 | não |
| T-21 | US-07 | Prontidão, ficha e inventário com o catálogo ampliado | T-18, T-19, T-20 | não |
| T-22 | US-08 | Contrato da busca e do vínculo | T-21 | não |
| T-23 | US-08 | Busca no inventário | T-22 | sim, com T-24 |
| T-24 | US-08 | Vínculo entre inventário, ficha e receita | T-22 | sim, com T-23 |

T-12 pode começar depois de T-03, em paralelo com as telas, desde que a branch parta da dependência correta. T-09 e T-11 precisam de T-12 para gravar quantidade, utensílio e data.

## Mapa de dependências

```mermaid
graph TD
  T01[T-01 scaffold] --> T03[T-03 carga]
  T02[T-02 semente] --> T03
  T03 --> T04[T-04 nome e ícone]
  T01 --> T05[T-05 casco]
  T04 --> T05
  T04 --> T06[T-06 busca]
  T05 --> T06
  T06 --> T07[T-07 ficha]
  T07 --> T08[T-08 museu templo preferência]
  T12 --> T08
  T03 --> T12[T-12 persistência]
  T04 --> T09[T-09 inventário]
  T05 --> T09
  T12 --> T09
  T09 --> T10[T-10 receitas]
  T04 --> T11[T-11 calendário]
  T05 --> T11
  T12 --> T11
  T12 --> T13[T-13 arquivo]
  T04 --> T14[T-14 idioma]
  T12 --> T14
  T02 --> T15[T-15 ampliação]
  T07 --> T15
  T10 --> T15
  T11 --> T15
  T15 --> T16[T-16 contrato]
  T16 --> T17[T-17 itens]
  T17 --> T18[T-18 Criação]
  T17 --> T19[T-19 processamento]
  T16 --> T20[T-20 máquinas e Domínio]
  T17 --> T20
  T18 --> T21[T-21 prontidão]
  T19 --> T21
  T20 --> T21
  T21 --> T22[T-22 contrato inventário]
  T22 --> T23[T-23 busca inventário]
  T22 --> T24[T-24 vínculo fichas]
```

## Ordem de execução

1. Paralelo: T-01 e T-02
2. T-03, T-04, T-05
3. T-12
4. T-06, T-07, T-08
5. Paralelo depois de T-12 e T-05: T-09 e T-11. T-10 depois de T-09
6. T-13 e T-14
7. T-15, depois da validação do semente nas telas
8. T-16, depois do merge de T-15
9. T-17
10. Paralelo: T-18 e T-19. T-20 depois de T-16 e T-17
11. T-21
12. T-22
13. Paralelo: T-23 e T-24

Uma task por vez na implementação, salvo quando duas tasks paralelas tiverem branches separadas.

A T-21 já entrou em `main` com busca a partir de duas letras e lista vazia no campo vazio. A T-23 ajusta essa busca ao contrato da US-08: campo vazio lista o catálogo e o filtro começa na primeira letra.

## Fora deste MVP

Lucro, ranking de plantio, save, conta, wiki durante o uso, tradução inventada de nome do jogo, o que cada máquina está processando e catálogo de roupa, móvel, recado e cosmético.

Filtro por tipo, ordenação e Inventário só com o estoque também ficaram fora do MVP e foram entregues depois, no épico Consulta e progresso. O trabalho futuro está no [roadmap](../roadmap.md).
