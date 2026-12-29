# Coral Compass

Guia de consulta para Coral Island. O MVP cataloga itens, receitas, museu, templo e o que ainda dá para plantar na data informada. O idioma padrão é pt-BR, com opção de inglês. Em pt-BR, todo nome do jogo, inclusive utensílio de cozinha, deve ser o texto do jogo.

O PRD está em [.catalog/PRD.md](.catalog/PRD.md). A arquitetura está em [.catalog/architecture.md](.catalog/architecture.md). A interface está em [.catalog/interface.md](.catalog/interface.md). As tasks estão em [.catalog/mvp/mvp.md](.catalog/mvp/mvp.md) e nas issues do repositório [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass/issues). Toda issue fica no quadro [Coral Compass](https://github.com/users/thaifurforo/projects/4) e em um épico (milestone). A lista vigente distingue entregas finalizáveis — iniciativa, onda, jornada ou release — de épicos perpétuos. A regra completa está em [.catalog/project-tracking.md](.catalog/project-tracking.md).

O aplicativo publicado fica em [https://thaifurforo.github.io/coral-compass/](https://thaifurforo.github.io/coral-compass/). O ambiente de teste fica em [https://thaifurforo.github.io/coral-compass/preview/](https://thaifurforo.github.io/coral-compass/preview/). O pipeline está em [.catalog/cicd.md](.catalog/cicd.md). Cada pull request fecha uma issue, usa branch tipada e roda lint, type-check, testes, auditoria, o build com a base `/coral-compass/` e o gate de rastreio. O GitHub Pages de produção e a GitHub Release atualizam depois do merge em `main`. A primeira versão formal é a estável `1.0.0`. O Pages de teste publica à mão o pull request escolhido. As convenções de branch, issue e release estão em [.catalog/conventions.md](.catalog/conventions.md).

## Desenvolvimento

```bash
npm install
npm test          # unitários (Vitest e scripts Node)
npm run typecheck
npm run lint
npm run build
npm run preview
npm run dev
```

O lint bloqueia import fora da ordem Types → Config → Repository → Service → Runtime → UI.

`npm run dev` serve o aplicativo em `/`. `npm run build` e `npm run preview` usam a base `/coral-compass/` do GitHub Pages. No preview, abra `http://localhost:4173/coral-compass/`.

### Testes e2e no navegador

Na primeira vez, instale o Chromium do Playwright:

```bash
npx playwright install chromium
```

A suíte sobe o `vite preview` com base `/coral-compass/` e roda contra o build de produção:

```bash
npm run test:e2e
```

## Repositório

O repositório público é [thaifurforo/coral-compass](https://github.com/thaifurforo/coral-compass). Não versionar progresso pessoal do jogo, saves, tokens nem arquivos `.env`.

Para publicar, o GitHub Pages precisa usar **GitHub Actions** como fonte. A pipe manual de teste é o workflow **Publicar preview**, disparado a partir da branch `main`.

## Atribuição

Coral Compass é um guia comunitário não oficial. Coral Island, os nomes, os ícones e os demais conteúdos do jogo pertencem aos respectivos titulares. Os ícones publicados em `catalog/icons/` são o arquivo do jogo servido pela wiki, com a fonte registrada no catálogo. O repositório não concede licença sobre essa arte.
