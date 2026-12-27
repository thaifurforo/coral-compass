# US-03 — Receitas e inventário

**Agrupamento:** MVP
**Status:** Pendente
**Requisitos:** RF-07, RF-08, RF-09

## História

Como jogadora em partida,
quero registrar o que tenho e ver quais receitas já posso fazer,
para saber o que falta sem conferir ingrediente por ingrediente.

## Critérios de aceite

- **CA-35 a CA-40:** busca de receita, ingredientes, quantidade, utensílio de cozinha, rendimento, grupo genérico, alternativa e estado vazio.
- **CA-41 a CA-46:** quantidade inteira maior ou igual a zero, sem separar qualidade, utensílios possuídos e lista validada de utensílios.
- **CA-101 a CA-106:** busca no inventário, abertura da ficha e estoque na receita. O detalhe está na US-08.
- **CA-47 a CA-54:** pronta, quase pronta e bloqueada, grupo cumprido por qualquer membro, falta de quantidade, o que falta, e crafting sem utensílio.
- **KPI-03:** receita que pede Any fish fica pronta com a quantidade pedida de um peixe do grupo.
- Ícone da receita, do ingrediente e do utensílio vem do catálogo.

## Fora do escopo

Planejador de máquina artesanal e inventário por qualidade. Máquina possuída, Domínio e prontidão de Criação e processamento entram na US-07.

## Referências

- Agrupamento: `../mvp.md`
- Spec técnica: `./tech-spec.md`
- Mockups: [mockup-receitas.png](../../assets/interface/mockup-receitas.png), [mockup-receita.png](../../assets/interface/mockup-receita.png), [mockup-inventario.png](../../assets/interface/mockup-inventario.png)
