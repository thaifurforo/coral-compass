# Coral Compass — Convenções

## Commits

- Formato: `tipo(escopo): descrição` (Conventional Commits).
- Tipos: `feat`, `fix`, `chore`, `test`, `docs`, `refactor`.
- Commits devem mapear para a issue da entrega.

## Issues

Toda issue nova nasce no Project [Coral Compass](https://github.com/users/thaifurforo/projects/4) e com um épico (milestone) vigente em [project-tracking.md](project-tracking.md). Se nenhum épico existente servir, crie o milestone no GitHub e atualize o tracking antes de abrir a issue.

O pull request fecha a issue. O pull request não entra no Project e não recebe milestone.

## Branches

O repositório usa GitHub Flow tipado. A branch de produção é `main`. Não há `develop`.

Nome obrigatório: `{tipo}/{numero-da-issue}-{slug}`, em minúsculas.

- Tipos: `feature`, `fix`, `hotfix`, `chore`, `refactor`, `docs`, `release`
- Exemplo: `fix/71-conchas-praia`
- O número no nome da branch precisa ser uma das issues fechadas pelo pull request
- Pull request empilhado continua permitido: a base pode ser a branch da dependência, com o mesmo padrão de nome e o mesmo vínculo de issue

## Worktrees

- O clone principal fica sozinho na pasta do projeto. Os worktrees ficam fora dele, em uma pasta irmã, como `coral-compass-worktrees/<numero>-<slug>`.
- Criar um worktree a partir do clone principal com o nome da branch no padrão do projeto:

```bash
git worktree add ../coral-compass-worktrees/<numero>-<slug> -b <tipo>/<numero>-<slug>
```

- Não criar worktrees nem clones dentro da pasta do clone principal.
- Não adicionar caminhos locais de worktrees ao `.gitignore` do projeto. Para uma pasta temporária dentro da árvore, usar `.git/info/exclude`.
- Depois do merge, remover o worktree com `git worktree remove <caminho>`.

## Pull requests

Todo pull request, inclusive o que não aponta para `main`:

- Fecha pelo menos uma issue com `Closes #N`, `Fixes #N` ou `Resolves #N`
- Usa branch no padrão acima
- Leva exatamente uma label de tipo igual ao prefixo: `feature`, `fix`, `hotfix`, `chore`, `refactor`, `docs` ou `release`

Pull request para `main` também leva exatamente uma label de impacto, coerente com a branch:

- `feature/*` sem `breaking-change` → `release:minor`
- `fix/*`, `hotfix/*`, `chore/*`, `refactor/*` e `docs/*` sem `breaking-change` → `release:patch`
- `release/*` ou qualquer branch com `breaking-change` → `release:major`

O gate [`.github/workflows/pr-gate.yml`](../.github/workflows/pr-gate.yml) bloqueia o merge quando essas regras falham. O mesmo gate recusa issue fechada sem milestone. A presença da issue no Project `Coral Compass` é conferida pelo orquestrador, porque o token do gate não lê o Project privado.

O workflow automático de implementação segue este GitHub Flow, o fechamento da issue, as labels de impacto e a release automática depois do merge em `main`. O detalhe está em [workflow-automatico.md](workflow-automatico.md).

Para cada papel de agente, inclusive implementação, seleciona-se o modelo disponível de menor custo que passe nos casos de referência do papel e atenda à capacidade mínima da tarefa. A seleção é dinâmica; fornecedor ou modelo fixo não é requisito. Registrar modelo/versão, consumo ou custo reportado e motivo. Escalar quando houver ambiguidade, risco ou falha de referência. As faixas por tipo de tarefa, a alternância quando a cota acaba e o arquivo local `.agents/modelos.yaml` estão em [Seleção e alternância de modelos](workflow-automatico.md#seleção-e-alternância-de-modelos). Preservar sessões independentes para julgamentos distintos.

## Versionamento

- Tags e GitHub Releases usam `vMAJOR.MINOR.PATCH`
- A primeira versão formal do aplicativo é a estável `v1.0.0`
- `v1.0.0` em diante é estável e latest
- `catalogVersion` do jogo permanece independente da versão do aplicativo
- Depois do merge em `main`, o workflow copia para a issue as labels de tipo e de impacto

## Idioma

Toda a documentação do repositório, descrições de pull request, issues, comentários e release notes devem ser escritas em português brasileiro, com acentuação correta.

## Camadas

```text
Types → Config → Repository → Service → Runtime → UI
```
