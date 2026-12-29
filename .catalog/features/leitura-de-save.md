# Leitura de save

**Classificação:** enhancement
**Estado:** aprovado (PM-05 e presentes conhecidos do save); bloqueado (receitas desbloqueadas passo 2, por P-S5); proposta e bloqueado por PM-05 (PM-14)
**IDs:** PM-05 (RF-PM-05.1 a RF-PM-05.22, CA-PM-05.1 a CA-PM-05.16); RF-PM-06a.23 a RF-PM-06a.26, CA-PM-06a.16 a CA-PM-06a.18; RF-RD.23 a RF-RD.35, CA-RD.23 a CA-RD.30 (passo 2 — ver Rastreabilidade); PM-14 (sem requisitos ainda)

Três entregas desta linha, nesta ordem de dependência:

1. PM-05 — leitura de save (inventário somado e data).
2. Presentes conhecidos do save — preencher `knownGiftFacts` e ligar o interruptor no mesmo painel.
3. Receitas desbloqueadas, passo 2 — marcas a partir do save, depois do passo 1 (em `receitas-e-ficha.md`) e depois de PM-05.

PM-14 fica fora desta entrega, como proposta bloqueada por PM-05 (última seção).

O save não entra no repositório, não sobe para servidor e não é publicado. Fixture de save fica fora do repositório.

## Situação atual

Conferido no código:

- `src/ui/SettingsScreen.tsx`: o painel Configurações mostra só a escolha de escopo de presentes (wiki / save-known). Não há interruptor de leitura de save, escolha de arquivo, botão Sincronizar, parser de save nem data vinda do save.
- `src/types/player-state.ts`: o estado pessoal já tem `giftScope` e `knownGiftFacts`. A data (dia, estação, ano) é manual. A quantidade é um inteiro por item.
- `src/config/gift.ts`: `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` é `false`, e o aviso "é preciso a leitura de save, que ainda não está nesta versão" é o texto vigente.
- `src/service/gift-consult.ts`: `knownGiftFacts` começa vazio e o escopo save-known mostra o aviso sem inventar conhecimento.

---

# 1. PM-05 — Leitura de save

**Classificação:** enhancement
**Estado:** aprovado
**IDs:** RF-PM-05.1 a RF-PM-05.22, CA-PM-05.1 a CA-PM-05.16

## Objetivo e limite

Ler o save no navegador, de forma opcional, e preencher só o inventário e a data. Release própria, posterior ao épico já entregue. O número da release continua automático no merge.

## Decidido

- A leitura é opcional. Nas configurações do cabeçalho, a jogadora liga ou desliga.
- Desligada: o preenchimento continua à mão.
- Ligada: a jogadora escolhe o arquivo de save no navegador.
- Por padrão, o acesso ao arquivo fica no navegador. Nas configurações, dá para trocar o arquivo.
- Limite do navegador: um site não relê sozinho um caminho local depois que a página fecha, a menos que o navegador conceda acesso persistente. Sem esse acesso, o aplicativo pede de novo o arquivo. Não há contorno que publique o save.
- O save preenche só o inventário. A quantidade é a soma da mochila, do baú e dos outros compartimentos, no mesmo campo de quantidade já existente. A data vem do save.
- Item do save que não está no catálogo é ignorado. A carga não inventa item e não recusa o save só por esse item.
- Sincroniza ao abrir e a cada 15 minutos, quando o arquivo ainda puder ser lido. Há um botão Sincronizar.
- Carregar o save não impede alteração à mão. A sincronização seguinte sobrescreve o inventário alterado à mão. Não sobrescreve a preferência de manter ou vender, nem o idioma.
- Save inválido é recusado e não apaga o estado atual.
- A primeira leitura pede confirmação antes de substituir o que já estava preenchido à mão.
- A opção de ler o save fica gravada neste navegador.
- O aplicativo lê o save e não o altera. O save não entra no repositório e não sobe para servidor.
- Museu, oferta, utensílios, máquinas, Domínio e os demais dados pessoais não são preenchidos pelo save nesta entrega. Isso fica em PM-14.
- O conhecimento de presente é lido nesta mesma release, sem preencher o restante. Ver seção 2.
- Esta entrega não mistura o carregamento de save com as outras funcionalidades já publicadas.

## Proposta

O único texto rascunhado já escrito:

| Uso | pt-BR | English |
|---|---|---|
| Recusa de save inválido | Save inválido. O estado atual foi mantido. | Invalid save. The current state was kept. |

Tom alinhado a "Arquivo inválido. O estado atual foi mantido."

## Requisitos

Preservados na íntegra. RF-PM-05.22 completa o recorte.

- RF-PM-05.1: a leitura de save é opcional.
- RF-PM-05.2: as configurações ficam no painel Configurações / Settings do cabeçalho, já publicado. Na release da leitura de save, nesse painel a jogadora escolhe se o aplicativo lê o save, escolhe e troca o arquivo, e dispara Sincronizar. A escolha de presentes permanece no mesmo painel.
- RF-PM-05.3: com a leitura desligada, o preenchimento continua manual. A data continua manual.
- RF-PM-05.4: com a leitura ligada, a jogadora escolhe o arquivo de save no navegador.
- RF-PM-05.5: por padrão, o aplicativo guarda no navegador o acesso ao save escolhido. Nas configurações, a jogadora pode trocar o arquivo.
- RF-PM-05.6: um site não relê sozinho um caminho local depois que a página fecha, a menos que o navegador conceda acesso persistente ao arquivo. Sem esse acesso, o aplicativo pede de novo a escolha do arquivo. O save não é publicado, não sobe para servidor e não entra no repositório.
- RF-PM-05.7: o save preenche somente o inventário. A data do aplicativo vem do save. Museu, oferta, utensílios, máquinas, Domínio e os demais dados pessoais não são preenchidos pelo save nesta entrega.
- RF-PM-05.8: a quantidade de cada item no inventário do save é a soma da mochila, do baú e dos outros compartimentos que o save tiver para aquele item. O schema permanece um inteiro por item.
- RF-PM-05.9: preencher pelo save o que não é inventário fica registrado como PM-14. A leitura do conhecimento de presente, sem preencher o restante, entra em 1.2.
- RF-PM-05.10: com a leitura ligada, a sincronização ocorre ao abrir o aplicativo e a cada 15 minutos enquanto o aplicativo estiver aberto, quando o navegador ainda permitir ler o arquivo. O botão Sincronizar dispara a mesma leitura na hora.
- RF-PM-05.11: carregar o save não bloqueia atualização manual posterior do inventário nem dos outros campos.
- RF-PM-05.12: a sincronização sobrescreve alteração manual do inventário. A data vinda do save também é atualizada na sincronização.
- RF-PM-05.13: a preferência de manter ou vender o item não é sobrescrita pela sincronização.
- RF-PM-05.14: o idioma não é sobrescrito pela sincronização.
- RF-PM-05.15: save inválido é recusado. O estado atual não é apagado nem substituído.
- RF-PM-05.16: na primeira leitura, o aplicativo pede confirmação antes de substituir inventário e data já preenchidos à mão. Sem confirmação, o estado manual permanece.
- RF-PM-05.17: o save e o progresso não entram no repositório. O aplicativo não publica caminho local.
- RF-PM-05.18: esta entrega é uma release própria. O número continua automático no merge. As outras funcionalidades do épico já saíram na v1.11.2.
- RF-PM-05.19: a leitura não grava o arquivo de save do jogo. O ciclo fala em ler e sincronizar.
- RF-PM-05.20: a opção de ler o save fica gravada neste navegador. Recarregar ou reabrir o aplicativo mantém a escolha.
- RF-PM-05.21: item que o save tem e o catálogo não publica é ignorado. A carga não inventa item e não recusa o save só por esse item.
- RF-PM-05.22: **completa este recorte.** A UI não lê o save, não soma compartimento e não decide validade. O Service resolve; o Runtime persiste; a UI mostra o resultado. Fixture de save fica fora do repositório.

## Critérios de aceite

Preservados na íntegra. CA-PM-05.16 completa o recorte.

- CA-PM-05.1: na release da leitura de save, o cabeçalho abre o painel Configurações. Nesse painel, a jogadora liga e desliga a leitura, troca o arquivo, dispara Sincronizar e continua vendo a escolha de presentes já publicada.
- CA-PM-05.2: com a leitura desligada, nenhum dado pessoal é preenchido a partir do save. A marcação manual continua. A data continua manual.
- CA-PM-05.3: com a leitura ligada, a jogadora escolhe o arquivo de save no navegador. O acesso a esse arquivo fica no navegador, por padrão.
- CA-PM-05.4: depois de uma carga confirmada, o inventário e a data batem com o save. A quantidade de um item é a soma de mochila, baú e outros compartimentos. Museu, oferta, utensílios, máquinas e Domínio permanecem como estavam.
- CA-PM-05.5: com o aplicativo aberto e a leitura ligada, a sincronização ocorre ao abrir e de novo a cada 15 minutos, quando o arquivo ainda puder ser lido. O botão Sincronizar atualiza antes desse prazo.
- CA-PM-05.6: depois de fechar a página, o aplicativo só relê o save sozinho se o navegador tiver concedido acesso persistente. Sem esse acesso, pede de novo a escolha do arquivo. Em nenhum caso o save é publicado.
- CA-PM-05.7: depois de uma carga ou sincronização, a jogadora ainda consegue alterar à mão o inventário e os demais campos manuais.
- CA-PM-05.8: uma sincronização posterior substitui a alteração manual do inventário e atualiza a data pelo save.
- CA-PM-05.9: a preferência vender ou manter gravada à mão permanece depois da sincronização.
- CA-PM-05.10: o idioma escolhido permanece depois da sincronização.
- CA-PM-05.11: save inválido é recusado, mostra a recusa rascunhada, e o estado atual permanece.
- CA-PM-05.12: na primeira leitura, sem confirmar, o inventário e a data manuais permanecem. Com a confirmação, o save substitui inventário e data.
- CA-PM-05.13: a release desta entrega não mistura o carregamento de save com as outras funcionalidades já publicadas. O número continua automático no merge.
- CA-PM-05.14: ligar ou desligar a leitura, recarregar e reabrir, mantém a escolha neste navegador.
- CA-PM-05.15: save com item fora do catálogo preenche só os itens publicados. O item ausente não aparece e não é inventado.
- CA-PM-05.16: **completa este recorte.** Desktop e celular.

## Dados necessários

- O formato do save real: onde estão a quantidade por compartimento e a data. Ver P-S1. Nenhum campo é inventado antes dessa conferência.
- O catálogo publicado é a lista dos itens que a carga pode preencher.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O Service lê o save, soma os compartimentos e decide a validade. O Runtime persiste. A UI mostra o resultado, o botão Sincronizar e os avisos, sem ler o save nem somar nada. A opção de leitura fica gravada neste navegador.

## Dependências

- Release própria, separada das funcionalidades já publicadas.
- Não depende das features de `receitas-e-ficha.md` nem de `npc-e-presentes.md`, exceto o painel de Configurações, que é o mesmo.

---

# 2. Presentes conhecidos do save

**Classificação:** enhancement
**Estado:** aprovado (contrato mínimo já entregue; falta a leitura que preenche o conjunto)
**IDs:** RF-PM-06a.23 a RF-PM-06a.26, CA-PM-06a.16 a CA-PM-06a.18

## Objetivo e limite

Preencher `knownGiftFacts` a partir do save, na mesma release de PM-05, e ligar o interruptor no mesmo painel. Não preenche museu, oferta, utensílio, máquina, Domínio nem o restante de PM-14.

## Decidido

- A escolha começa em todos os presentes da wiki. Persiste no estado pessoal e entra na exportação. Limpar o estado devolve a wiki.
- Com "só presentes conhecidos", um fato da wiki que o save ainda não registrou não aparece.
- O conhecimento é o par ou trio NPC, item e grau, na chave `npcId:itemId:grade`. Fato cujo item não está no catálogo é ignorado.
- Ler esse conjunto não preenche museu, oferta, utensílio, máquina, Domínio nem o restante de PM-14.
- Nesta versão publicada, escolher só conhecidos mostra o pedido aprovado abaixo e não inventa conhecimento. Na release de save, esse texto deixa de valer, porque a leitura passa a existir.

Texto aprovado desta versão, a substituir quando a leitura existir:

| Uso | pt-BR | English |
|---|---|---|
| Pedido de leitura nesta versão | Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão. | To see only known gifts, save reading is required, and it is not in this version yet. |

## Proposta

Nenhuma neste assunto.

## Requisitos que faltam nesta release

Preservados na íntegra.

- RF-PM-06a.23: com a leitura de save ligada, a sincronização preenche `knownGiftFacts` a partir do save, sem inventar fato e sem publicar o save.
- RF-PM-06a.24: `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` passa a verdadeiro nessa release. O pedido "ainda não está nesta versão" deixa de aparecer.
- RF-PM-06a.25: com a leitura desligada, `knownGiftFacts` não é preenchido pelo save. A marcação manual de inventário e a escolha wiki / save-known continuam.
- RF-PM-06a.26: a UI não classifica o conhecimento. O Service filtra pelo conjunto já gravado.

## Critérios de aceite que faltam

Preservados na íntegra.

- CA-PM-06a.16: depois da carga confirmada, o exemplo da banana do Ben segue o save: sem o fato no save e com a opção do save, a banana não aparece como presente amado; com a opção da wiki, aparece.
- CA-PM-06a.17: o interruptor de leitura aparece no mesmo painel da escolha de presentes.
- CA-PM-06a.18: ler conhecimento de presente não altera museu, oferta, utensílio, máquina nem Domínio.

## Dados necessários

- Onde o save guarda o conhecimento de presente. Ver P-S4.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. O Service filtra pelo conjunto já gravado em `knownGiftFacts`. A UI não classifica o conhecimento. Ligar `GIFT_KNOWLEDGE_FROM_SAVE_ENABLED` é mudança de Config, na release de save.

## Dependências

- Sai na mesma release de PM-05. Depende de P-S4 para o formato do save.
- A aba Presentes e o bloco da ficha do item continuam como estão até a leitura existir (`npc-e-presentes.md` não lê save).

---

# 3. Receitas desbloqueadas — passo 2 (a partir do save)

**Classificação:** enhancement
**Estado:** bloqueado por P-S5 (o passo 1 manual está aprovado em `receitas-e-ficha.md`)
**IDs:** RF-RD.23 a RF-RD.35, CA-RD.23 a CA-RD.30 (ver Rastreabilidade)

## Objetivo e limite

O save preenche as marcas de receita. Release própria, depois do passo 1 e depois de PM-05. Entra na suíte só depois da conferência do save.

## Decidido

- O save preenche as marcas de cozinha e as marcas manuais de laboratório, colheita, mina e missão.
- O save não preenche Domínio, fazenda subaquática nem máquina.
- A sincronização sobrescreve a marca feita à mão das receitas que o save preenche.
- A primeira leitura pede confirmação.
- Receita fora do catálogo é ignorada.
- Com a leitura desligada, a marcação manual do passo 1 continua.
- Save inválido é recusado. O estado atual permanece.

## Proposta

Nenhuma. Este recorte não rascunha texto novo para o passo 2: os textos de confirmação, recusa e sincronização de PM-05 valem também aqui, quando forem aprovados (P-S2).

## Requisitos e critérios

RF-RD.23 a RF-RD.35 e CA-RD.23 a CA-RD.30 permanecem os do documento de origem e não se repetem aqui. Eles só entram na suíte depois da conferência do save (P-S5). Fixture de save fica fora do repositório.

## Dados necessários

- Onde o save guarda receita desbloqueada. Ver P-S5.

## Camadas e estado pessoal

Types → Config → Repository → Service → Runtime → UI. A sincronização do save segue o mesmo caminho de PM-05: o Service resolve, o Runtime persiste, a UI mostra.

## Dependências

- Depende do passo 1 aprovado (`receitas-e-ficha.md`) e de PM-05.
- Bloqueado por P-S5.

---

# 4. PM-14 — Preencher pelo save o que não é inventário, data nem conhecimento de presente

**Classificação:** enhancement
**Estado:** proposta, bloqueado por PM-05
**IDs:** PM-14 (sem RF/CA ainda)

## Objetivo e limite

Preencher pelo save o que PM-05, os presentes conhecidos e o passo 2 não preenchem: museu, oferta, utensílios, máquinas, Domínio e os demais dados pessoais. Registrado como PM-14 desde o recorte de PM-05 (RF-PM-05.7 e RF-PM-05.9).

## Decidido

Nada além do registro em RF-PM-05.7 e RF-PM-05.9: este preenchimento é PM-14, não entra em PM-05. Outra frente de agentes cuida da leitura de save; PM-14 não começa antes dela nem antes de PM-05 estar entregue.

## Proposta

Sem requisitos, critérios ou textos ainda. Não se inventa recorte para PM-14 antes de PM-05 existir: o formato do save para cada campo pessoal depende da mesma conferência de P-S1, P-S4 e P-S5 e de decisão própria da usuária.

## Dependências

- Bloqueado por PM-05 (e, por campo, pelas conferências P-S1/P-S4/P-S5 quando couberem).

---

## Rastreabilidade

RF-RD.23 a RF-RD.35 e CA-RD.23 a CA-RD.30, do passo 2 de receitas desbloqueadas, estavam no mesmo documento de origem que não foi encontrado nesta migração. Eles ficam referenciados acima, sem texto inventado, e só entram na suíte depois da conferência do save (P-S5).

---

## Perguntas abertas

### Investigação técnica

Não são decisão de produto. São pré-requisitos técnicos: nenhum código começa sem a conferência no save real, sem publicar o save e sem inventar campo.

**P-S1. Onde o save guarda inventário e data**

O formato do save não foi informado e não foi conferido neste recorte. Antes de implementar, é preciso conferir no save real onde estão a quantidade por compartimento e a data, sem publicar o save e sem inventar campo. Não é decisão de produto nova; é pré-requisito técnico ainda em aberto.
Recomendação: conferir no save real antes de qualquer código de PM-05; o resultado vira fixture fora do repositório.

**P-S4. Onde o save guarda o conhecimento de presente**

O formato não foi informado. Antes de implementar, conferir no save real, sem publicar o arquivo. Enquanto isso não existir, esta parte não está pronta para código.
Recomendação: mesma conferência de P-S1, no mesmo save real; sem ela, RF-PM-06a.23 a RF-PM-06a.26 não viram código.

**P-S5 / P2-7. Onde o save guarda receita desbloqueada**

O formato não foi informado. Antes de implementar o passo 2, conferir no save real, sem publicar o save e sem inventar campo.
Recomendação: mesma conferência; o passo 2 fica bloqueado até lá.

### Decisão da usuária

**P-S2. Textos da tela de save, além da recusa**

Não há texto aprovado para: ligar e desligar a leitura; escolher e trocar o arquivo; Sincronizar; confirmação da primeira leitura; pedido de novo arquivo quando o acesso persistente faltar. O rascunho da recusa (tabela da seção 1) ainda pode ser corrigido.
Recomendação: aprovar o conjunto de uma vez, no mesmo tom de "Arquivo inválido. O estado atual foi mantido.", cobrindo os cinco usos listados, antes da implementação.

**P-S3. A opção de ler o save entra na exportação?**

Aprovado: a opção fica gravada neste navegador. O arquivo de exportação do MVP não foi pedido para guardar essa opção. A escolha de presentes já entra na exportação. Falta decidir se a opção de leitura viaja no arquivo pessoal.
Recomendação: não incluir. A opção fica só neste navegador, como já aprovado em RF-PM-05.20; a escolha de presentes continua entrando na exportação como hoje.
