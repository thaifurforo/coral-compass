# US-05 — Idioma e estado pessoal

**Agrupamento:** MVP
**Status:** Pendente
**Requisitos:** RF-12, RF-13, RF-14

## História

Como jogadora,
quero que o idioma e o progresso fiquem neste navegador e possam ser copiados em arquivo,
para continuar a consulta depois de fechar o aplicativo ou se o navegador limpar os dados.

## Critérios de aceite

- **CA-76 a CA-78:** depois de recarregar, marcações, inventário, data e idioma permanecem. O catálogo não depende desse estado. Limpar o estado não apaga o catálogo.
- **CA-79 a CA-82:** exportar e importar o estado, recusar arquivo inválido sem apagar o atual, e não enviar o arquivo ao repositório.
- **CA-85 a CA-92:** trocar idioma, mostrar nome do jogo no idioma escolhido, manter textos da interface, persistir idioma, incluir idioma no arquivo e mostrar utensílio com o texto do jogo em pt-BR.
- **KPI-02 e KPI-05:** recarregar preserva o estado; exportar, limpar e importar restaura marcações e inventário.
- O arquivo exportado não inclui catálogo nem ícones.

## Fora do escopo

Conta, sincronização e leitura de save.

## Referências

- Agrupamento: `../mvp.md`
- Spec técnica: `./tech-spec.md`
- Mockup: [mockup-estado.png](../../assets/interface/mockup-estado.png)
