# US-06 — Catálogo semente e ampliação

**Agrupamento:** MVP
**Status:** Pendente
**Requisitos:** cobertura do catálogo no PRD, RNF-03, RNF-06, RNF-09, ADR-06, ADR-07

## História

Como jogadora,
quero consultar um catálogo com fonte, nome do jogo e ícone,
para confiar no preço, na receita, no museu, no templo e no plantio.

## Critérios de aceite

- O semente inclui utensílios, Turnip, o texto do jogo em pt-BR desses nomes quando confirmado, Fish soup, um peixe de Any fish, um item de museu e as culturas do exemplo do dia 20.
- Cada fato tem fonte. Divergência entre wikis fica registrada.
- Ícone de item, receita, grupo, utensílio e cultura tem arquivo local e URL da wiki, ou status `missing`.
- Nome em pt-BR sem texto do jogo fica não confirmado. A ingestão não inventa tradução.
- Depois da validação do semente, o catálogo amplia até a cobertura do MVP descrita no PRD.
- Item fora da cobertura não aparece como se estivesse completo.

## Fora do escopo

Atualização automática do catálogo quando a wiki mudar. Consulta à wiki durante o uso.

## Referências

- Agrupamento: `../mvp.md`
- Spec técnica: `./tech-spec.md`
- Domínio: [domain.md](../../domain.md)
