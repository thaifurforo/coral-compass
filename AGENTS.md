# Coral Compass

Guia de consulta para Coral Island. O MVP é uma base de dados de itens, receitas e calendário de plantio. A fase 2 pode acrescentar apoio à decisão.

## Documentos

- PRD: [.catalog/PRD.md](.catalog/PRD.md)
- Configuração do harness: [harness.config.yaml](harness.config.yaml)

Não iniciar arquitetura nem implementação antes do PRD ser revisado. A próxima etapa do harness é `harness-architecture`.

## Idioma

Toda a documentação do repositório, descrições de commit e textos de acompanhamento devem ser escritos em português brasileiro, com acentuação correta.

O aplicativo oferece pt-BR e inglês, com padrão pt-BR. Todo nome do jogo em pt-BR deve ser o texto do jogo, não tradução literal. A regra vale para item, receita, utensílio de cozinha, oferta, altar, grupo de ingrediente, qualidade, estação, Town Rank, máquina artesanal, local e qualquer outro termo que o jogo nomeia. O nome original em inglês também fica no catálogo. Quando o PRD citar um nome do jogo, pode usar o nome em inglês da wiki e, se o texto do jogo em pt-BR já estiver confirmado, pode citar os dois.

## Repositório público

O repositório pretendido é público: `thaifurforo/coral-compass`.

Não commitar, colar em issue, pull request, log ou documentação:

- senhas, tokens, chaves de API, cookies e arquivos `.env`;
- conteúdo de save do jogo;
- export de inventário, doações, preferências ou qualquer progresso pessoal;
- dado pessoal que não seja necessário ao projeto.

Nome e e-mail de autor de commit não são dados sensíveis.

Dados do jogo vindos da wiki podem ser versionados, com a fonte registrada.

Antes de cada push, revisar o diff em busca de secret ou dado pessoal. Se algo sensível já tiver sido enviado, parar, avisar e orientar a rotação do segredo. Não tentar esconder o vazamento só apagando o arquivo no commit seguinte.

Segredo de verdade fica fora do git. Se um exemplo de ambiente for necessário, usar `.env.example` sem valores reais.

Não publicar caminho local da máquina, salvo quando for instrução de setup. A pasta de trabalho local prevista é `F:\Users\thaif\Documents\programacao\coral-compass`.

O progresso do jogador fica no navegador e no arquivo de exportação local. Esse arquivo não entra no repositório.
