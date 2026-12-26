# Coral Compass

Guia de consulta para Coral Island. O MVP cataloga itens, receitas, museu, templo e o que ainda dá para plantar na data informada. O idioma padrão é pt-BR, com opção de inglês. Em pt-BR, todo nome do jogo, inclusive utensílio de cozinha, deve ser o texto do jogo.

O PRD está em [.catalog/PRD.md](.catalog/PRD.md). A arquitetura está em [.catalog/architecture.md](.catalog/architecture.md). A revisão dessa arquitetura, com o ícone do jogo no catálogo, foi aprovada. A interface está em [.catalog/interface.md](.catalog/interface.md) e foi aprovada. As tasks estão em [.catalog/mvp/mvp.md](.catalog/mvp/mvp.md) e nas issues do repositório [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass/issues), no milestone MVP e no quadro Coral Compass. Elas foram aprovadas.

O scaffold, o catálogo semente e a carga do catálogo já estão na `main`. Esta branch faz T-04: o Service resolve `DisplayName` e `GameIcon`. Em pt-BR, o nome confirmado do jogo é o texto exibido. Sem confirmação, o aplicativo devolve o inglês e o aviso. Ícone ausente devolve `missing`.

## Desenvolvimento

```bash
npm install
npm test
npm run build
npm run lint
npm run dev
```

O lint bloqueia import fora da ordem Types → Config → Repository → Service → Runtime → UI.

O casco com abas fica para T-05. A busca e a ficha usam essa resolução nas tasks seguintes. A persistência do estado pessoal fica para T-12.

## Pasta local

A cópia de trabalho prevista fica em `F:\Users\thaif\Documents\programacao\coral-compass`.

## Repositório

O repositório público é [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass). Não versionar progresso pessoal do jogo, saves, tokens nem arquivos `.env`.
