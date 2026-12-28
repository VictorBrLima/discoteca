# 0103. A busca com sugestões de todos os tipos e uma página de resultados

28 dez 2026 · aceita · muda a [0007](0007-busca-em-duas-camadas.md) e a [0098](0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md), e a história 15 da [fase-1](../fase-1.md)

A pessoa dona do projeto pediu uma busca como a do Spotify: ao digitar, uma lista curta; no Enter, uma página com tudo sobre o que se escreveu. Ela escolheu, entre as maquetes, a lista misturada e a página com uma seção para cada tipo, e pediu que o mais importante, e que faça sentido com o texto, venha primeiro.

## Decidido

- **Ao digitar, uma lista só.** Saem as abas. Até oito linhas de artistas, discos, músicas, trilhas, jornadas, listas e pessoas, cada uma dizendo o que é, e "Ver tudo sobre…" no fim. No máximo três do mesmo tipo, enquanto houver outros.
- **Enter abre a página de resultados,** em `/buscar?q=…`. Com uma linha escolhida pelas setas, abre a linha. Antes, Enter abria o primeiro resultado.
- **A página** tem o melhor resultado, as músicas com o ♥, os discos, os artistas, as trilhas e jornadas, as listas e as pessoas. Os filtros (`&tipo=discos`) mostram um tipo só, inteiro.
- **A ordem é do nome para fora.** Vale, nesta sequência:
  1. o quanto o nome combina com o texto: igual, começa por ele, tem a palavra, tem a palavra com um erro;
  2. o tipo, no empate: artista, trilha, disco, música, jornada, lista, pessoa;
  3. o quanto se ouve, pelo lugar no índice;
  4. o que é da própria pessoa sobe meio ponto, sem passar na frente do nome exato;
  5. o que a Discoteca não conhece desce um ponto, para um homônimo não passar na frente do famoso.
- **Quem se procura traz a obra.** Se o melhor é um artista, os discos, as músicas e as trilhas dele entram logo depois, mesmo sem o texto no nome. Se é um disco, entram quem o gravou, as faixas e as trilhas em que ele está.
- **Só com conta:** as listas publicadas e as pessoas. Sem conta, o filtro Listas chama para entrar.

## Como

- As regras são puras, em `src/dominio/relevancia.ts`. `useMistura` junta os tipos para as duas telas.
- **Menos pedidos à fonte.** Nas sugestões, se alguém daqui já responde pelo nome, nada de fora é consultado. Na página, o nome exato de um artista daqui dispensa a procura por homônimos, e a obra dele vem no lugar; o filtro Artistas tem "Procurar outros artistas". Cada filtro só procura o tipo dele. As três buscas convivem na fila, e a de um texto que já mudou sai dela.
- **O melhor resultado não muda de lugar:** ele só aparece quando o nome já é o procurado, ou depois das respostas.
- As listas dos outros vêm de `buscar_listas` (`supabase/busca.sql`), que olha o nome da lista e o que há nela e lê a mesma visão da Comunidade: bloqueios e publicações ocultas valem igual. Enquanto o SQL não roda no Supabase, a seção não aparece.
- O ♥ dado na página acha a faixa na edição original, como o painel de adicionar às listas.
- Sem internet, só aparece o que está salvo ([0099](0099-aplicativo-instalado.md)).

## Consequências

- As jornadas criadas por outras pessoas ainda não aparecem: elas só existem para quem as criou, até existir o "Público geral" ([0089](0089-jornadas-proprias.md)). Hoje cada um acha as suas. Desde a [0110](0110-jornadas-para-todos.md), aparecem.
- Resenhas, biografias e letras ficam de fora da busca.
- Quem abria o primeiro resultado com Enter agora dá uma seta para baixo antes, ou um toque a mais na página.
