# Pós-MVP — inventário

Este recorte fica fora do MVP. O MVP já busca item no inventário pelo nome e liga inventário, ficha do item e ficha da receita. As melhorias abaixo entram depois, em ciclo próprio.

## Filtro e ordenação

Além da barra de pesquisa, o inventário deve permitir:

- filtrar por tipo de item;
- ordenar em ordem alfabética no idioma apresentado;
- ordenar por quantidade;
- outros critérios de ordenação que a fase seguinte fechar.

O catálogo atual não tem tipo de item. O filtro por tipo depende desse campo no catálogo, com nome no idioma da tela.

A ordenação alfabética usa o nome de exibição já resolvido: texto do jogo em pt-BR quando confirmado, senão o nome em inglês. A UI não traduz e não escolhe o nome.

## Inventário só com itens marcados

O inventário deve listar só os itens com quantidade maior que zero. Quantidade zero continua significando que o item não está em estoque.

Na mesma aba Inventário, uma busca à parte encontra os demais itens do catálogo para adicionar ao inventário. Essa busca não substitui a lista do que a jogadora já marcou.

Enquanto isso não entrar, o MVP continua listando o catálogo quando a busca está vazia, para a jogadora ainda registrar quantidade de qualquer item.

## Fora deste recorte

- Inventário separado por qualidade
- Leitura de save
- Ranking, lucro e recomendação de plantio
