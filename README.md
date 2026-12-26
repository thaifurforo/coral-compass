# Coral Compass

Guia de consulta para Coral Island. O MVP cataloga itens, receitas, museu, templo e o que ainda dá para plantar na data informada. O idioma padrão é pt-BR, com opção de inglês. Em pt-BR, todo nome do jogo, inclusive utensílio de cozinha, deve ser o texto do jogo.

O PRD está em [.catalog/PRD.md](.catalog/PRD.md). A arquitetura está em [.catalog/architecture.md](.catalog/architecture.md). A revisão dessa arquitetura, com o ícone do jogo no catálogo, foi aprovada. A interface está em [.catalog/interface.md](.catalog/interface.md) e foi aprovada. As tasks estão em [.catalog/mvp/mvp.md](.catalog/mvp/mvp.md) e nas issues do repositório [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass/issues), no milestone MVP e no quadro Coral Compass. Elas foram aprovadas. A implementação começa por T-01 e T-02. O aplicativo ainda não está na `main`.

Esta branch cria o scaffold do aplicativo.

## Desenvolvimento

```bash
npm install
npm run build
npm run lint
npm run dev
```

O lint bloqueia import fora da ordem Types → Config → Repository → Service → Runtime → UI.

## Pasta local

A cópia de trabalho prevista fica em `F:\Users\thaif\Documents\programacao\coral-compass`.

## Repositório

O repositório público é [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass). Não versionar progresso pessoal do jogo, saves, tokens nem arquivos `.env`.
