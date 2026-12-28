# Coral Compass — CI/CD e publicação

O aplicativo é estático e é publicado no GitHub Pages do repositório `thaifurforo/coral-compass`.

| Ambiente | URL | Quando publica |
|---|---|---|
| Produção | [https://thaifurforo.github.io/coral-compass/](https://thaifurforo.github.io/coral-compass/) | No push para `main`, conforme sensores e pendências acumuladas; sem histórico confiável, integral |
| Teste | [https://thaifurforo.github.io/coral-compass/preview/](https://thaifurforo.github.io/coral-compass/preview/) | Manual, para o pull request escolhido |

O GitHub Pages entrega um site por repositório. O preview oficial de pull request ainda não está disponível para este repositório. Produção fica na raiz do site. Teste fica em `/preview/`. O último preview publicado substitui o anterior.

A base da produção é `/coral-compass/`. A base do teste é `/coral-compass/preview/`. O desenvolvimento local continua em `/`.

## Princípio

Os sensores rodam em cada pull request, durante a implementação. Após o merge em `main`, os sensores de push são selecionados pelo diff completo e pelas pendências acumuladas desde a última produção com deploy e smoke verificados. Sem referência confiável, executam-se sensores integrais e deploy com smoke. A GitHub Release é gerada em todo merge, mesmo quando o deploy é dispensado. O ambiente de teste só muda quando alguém dispara a pipe manual.

```text
custo de correção:
  local < CI do pull request < preview manual < merge em main < deploy/smoke conforme T-42
```

## Ordem dos sensores

Em [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), [`.github/workflows/gc.yml`](../.github/workflows/gc.yml) e na fase de sensores de [`.github/workflows/preview.yml`](../.github/workflows/preview.yml), os sensores aplicáveis seguem esta sequência:

1. `npm run lint` — ESLint e bloqueio de import fora da ordem das camadas
2. `npm run typecheck` — TypeScript strict
3. `npm test` — Vitest, validação do catálogo semente e testes da automação de release (sem e2e)
4. `npm audit --audit-level=high`
5. `npm run build` — com `GITHUB_PAGES=true` e `PAGES_BASE_PATH` igual à base pública do artefato (`/coral-compass/` na produção; `/coral-compass/preview/` no checkout do pull request dentro de `preview.yml`)
6. `npm run check:dist` — mesma base do passo anterior
7. `npx playwright install --with-deps chromium`
8. E2E — em `ci.yml`, `npx playwright test` com `CI_VERIFIED_DIST=true`, servindo o `dist` já construído e verificado; nos demais fluxos, `npm run test:e2e` serve o build com `vite preview`. Ambos usam `CI=true`, `GITHUB_PAGES=true` e `PAGES_BASE_PATH=/coral-compass/` (base de produção, mesmo quando o build do pull request usa `/coral-compass/preview/`).

Em `ci.yml`, o Playwright serve o `dist` já construído e verificado, sem reconstruí-lo. O reaproveitamento vale somente para esse workflow. Nos workflows que repetem sensores, o passo 7 roda uma vez por checkout onde couber (`preview.yml` instala antes do primeiro e2e e reutiliza o Chromium no segundo). No checkout do pull request em `preview.yml`, depois do e2e o workflow gera de novo o `dist` com `/coral-compass/preview/` e roda `check:dist` nessa base antes de montar e publicar o preview.

## Sensores por pull request

O workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) dispara em todo `pull_request`, em push para `main` e sob demanda. Segue a [ordem dos sensores](#ordem-dos-sensores) acima, com base `/coral-compass/`.

Quando a classificação inclui build/artefato, o `dist` fica disponível como artefato após os sensores do job. O Pages de produção não é atualizado pelo pull request. O QA do workflow automático usa esse build quando ele foi produzido; caso contrário, usa a evidência do gate aplicável. A publicação em `/preview/` continua manual e fora do gate automático. O detalhe está em [workflow-automatico.md](workflow-automatico.md).

Os sensores do CI não abrem `coralisland.wiki`. Review, testes e QA que precisem conferir um fato nessa wiki seguem [workflow-automatico.md](workflow-automatico.md). Na máquina virtual, se o Cloudflare bloquear a leitura, essa etapa é pulada, o motivo fica registrado e o gate não reprova só por isso. O CI verde continua sendo o dos sensores e do rastreio.

Em pull requests, T-41 classifica o diff completo e roda somente os sensores exigidos pelas classes identificadas. Documentação interna (`.catalog/*.md`, `README.md` e `AGENTS.md`) não exige instalação, audit ou outros sensores de código. `catalog/README.md` mantém instalação, audit, build, `check:dist` e artefato. Arquivos `src/**/*.test.ts` reconhecidos pelo padrão do classificador rodam instalação, lint, typecheck, unit e audit; arquivos `e2e/*.spec.ts` rodam instalação, audit, build, `check:dist`, Chromium, E2E e artefato. Exclusões de testes, diffs mistos e alterações não reconhecidas ampliam a execução; ingestão, imagens e fallback desconhecido permanecem conservadores. Em push para `main`, T-42 classifica o diff completo e o acumulado desde a última produção com deploy e smoke verificados. Preview manual e GC preservam a sequência integral. Os gates de agentes seguem [workflow-automatico.md](workflow-automatico.md).

### Custo e evidência operacional

T-41 classifica pull requests. T-42 classifica pushes para `main` pelo diff completo e pelo acumulado desde a última produção verificada. Renames combinam caminho anterior e novo; remoção de teste amplia a execução; diff vazio/incompleto, erro ou caminho desconhecido usa cobertura integral. Release sempre ocorre. Preview manual e GC seguem integrais.

Registrar duração observada por etapa, minutos totais do runner e custo faturado quando disponível. Tokens de agentes são medidos separadamente, sem presumir equivalência monetária. Como referência operacional, o PR #117, limitado a `.catalog/*.md`, teve no run 52226290082 cerca de 24 s para instalar Chromium e 75 s para E2E. Esses tempos documentam uma execução observada, não uma economia garantida nem custo monetário. Comparações futuras devem usar execuções normais equivalentes e incluir falhas, retries, manutenção e trabalho residual.

O workflow [`.github/workflows/pr-gate.yml`](../.github/workflows/pr-gate.yml) valida o rastreio de todo pull request:

1. O corpo fecha pelo menos uma issue com `Closes`, `Fixes` ou `Resolves`
2. A issue existe neste repositório
3. A branch segue `{tipo}/{numero-da-issue}-{slug}` e o número coincide com uma issue fechada
4. Há exatamente uma label de tipo igual ao prefixo
5. Se a base for `main`, há exatamente uma label `release:patch`, `release:minor` ou `release:major` coerente com o prefixo
6. Cada issue fechada pelo pull request tem milestone

O `GITHUB_TOKEN` deste gate lê a issue e o milestone. Ele não consulta o Project privado `Coral Compass`. O orquestrador confere se a issue está nesse Project. Não se cria token extra para o gate.

O ruleset de `main` exige os checks `Sensores do pull request` e `Validar rastreio do pull request`.

Se o PR altera workflow, classificador ou política executável, o orquestrador faz a conferência independente pré-merge descrita em [workflow-automatico.md](workflow-automatico.md): usa regras da base e o diff completo, reconcilia os jobs/steps reais do SHA (base, head e merge), rastreio e artefato. O resumo/check alterado pelo PR não é evidência suficiente. Essa verificação não muda o ruleset nem as credenciais.

## Publicação de produção

Depois do merge em `main`, o workflow verifica a ponta de `main` antes de qualquer publicação. Se a decisão de T-42 exigir deploy, reconstrói o site de produção e publica com GitHub Actions; um build feito para E2E não conta como rebuild de publicação. Se o deploy for dispensado, o orquestrador registra a decisão e sua evidência, e a GitHub Release ainda é gerada.

Se já existir um preview publicado, o deploy de produção recoloca a pasta `preview/` no artefato. Sem isso, a publicação da raiz apagaria o ambiente de teste. O artefato do preview vale 90 dias. Se o último preview tiver expirado, a produção publica sem a pasta de teste até a próxima pipe manual.

A fonte do GitHub Pages precisa estar em **GitHub Actions**. Sem essa configuração, o job de deploy falha.

O smoke test depois do deploy confere a página, `health.json` e `catalog/catalog.json`. Se o preview estiver no artefato, o teste também confere `/preview/`.

## Release automática

O workflow [`.github/workflows/auto-release.yml`](../.github/workflows/auto-release.yml) dispara quando um pull request é mesclado em `main`.

1. Revalida issue, branch, labels e milestone
2. Copia para a issue as labels de tipo e de impacto
3. Calcula a próxima versão SemVer a partir da maior GitHub Release publicada
4. Cria a tag `vMAJOR.MINOR.PATCH` e a GitHub Release

Sem release anterior, a base é `v0.0.0`. A primeira versão formal deste repositório é a estável `v1.0.0`. `v1.0.0` em diante é latest. `catalogVersion` do jogo continua independente da versão do aplicativo.

As notas seguem [`.github/release.yml`](../.github/release.yml), no formato Keep a Changelog.

## Publicação de teste

A pipe manual é o workflow [`.github/workflows/preview.yml`](../.github/workflows/preview.yml), **Publicar preview**.

1. Abrir Actions do repositório.
2. Escolher **Publicar preview**.
3. Em **Use workflow from**, escolher a branch `main`.
4. Informar o número do pull request.
5. Rodar o workflow.

O workflow lê a `main` e o head do pull request aberto. Em cada checkout (`production-src` e `preview-src`), repete a [ordem dos sensores](#ordem-dos-sensores): produção com base `/coral-compass/`; pull request com build e `check:dist` em `/coral-compass/preview/` e e2e ainda com `PAGES_BASE_PATH=/coral-compass/`. Depois monta os dois `dist` e publica no mesmo site.

O pull request precisa incluir o suporte a `PAGES_BASE_PATH`. Pull request antigo, sem essa base, não deve ir para o ambiente de teste.

O `localStorage` de produção e o de teste compartilham a origem `https://thaifurforo.github.io`. O preview grava em `coral-compass.preview.player-state`. A produção grava em `coral-compass.player-state`.

## Saúde contínua

O workflow [`.github/workflows/gc.yml`](../.github/workflows/gc.yml) repete a [ordem dos sensores](#ordem-dos-sensores) às segundas-feiras, 9h no horário de Brasília, com base `/coral-compass/`.

## O que esta stack não usa

- Dockerfile e servidor de aplicação. O GitHub Pages entrega arquivos estáticos. O PRD proíbe servidor que guarde dado da jogadora.
- Endpoint HTTP de processo. A saúde publicada é o arquivo estático `health.json`, com `status` e versão do catálogo.
- Segredo de deploy além do `GITHUB_TOKEN` do próprio workflow.
- Preview automático a cada push do pull request. A publicação de teste é manual.
- Segundo repositório Pages.
- O parâmetro `preview` de `actions/deploy-pages`. Esse recurso ainda não está disponível para o público.

## Variáveis

| Nome | Onde | Uso |
|---|---|---|
| `GITHUB_PAGES` | CI | Marca o build para GitHub Pages |
| `PAGES_BASE_PATH` | CI e preview | Base pública: `/coral-compass/` ou `/coral-compass/preview/` |
| `GITHUB_TOKEN` | GitHub Actions | Publicação no Pages, leitura de issues e publicação de release |

Não há `.env` de produção. Progresso pessoal continua só no navegador.

## Configuração única no GitHub

1. Em Settings → Pages, escolher Source **GitHub Actions**.
2. No ruleset **Proteger main**, exigir os checks `Sensores do pull request` e `Validar rastreio do pull request`. O merge pelo agente, depois dos gates do workflow automático, depende só desses checks. O ruleset não passa a exigir review humano.
3. Opcional: proteger o environment `github-pages` para aceitar deploy só a partir dos workflows de publicação.
