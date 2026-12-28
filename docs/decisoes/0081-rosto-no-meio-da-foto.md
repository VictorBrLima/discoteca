# 0081. O rosto do artista no meio da foto

28 dez 2026 · aceita · completa a [0046](0046-cabecalhos-e-termos-do-mockup.md) e a [0076](0076-fotos-e-discos-recomendados.md)

Toda foto era cortada pelo meio. Numa foto em pé, como a do Criolo, o LP mostrava a camisa e deixava a cabeça de fora.

## Decisão

- **Cada foto tem um corte próprio,** guardado em `src/dados/enquadramentos.json`: o quadrado que põe o rosto no meio do círculo, com os ombros. Se o rosto está longe na foto, o corte aproxima, até um terço dela, para não borrar.
- **Banda:** entram os rostos que cabem inteiros no círculo, e o corte evita deixar um pela metade. Numa foto larga, podem não caber todos.
- **Sem corte guardado, ou sem rosto na foto** (um palco visto de longe), vale a parte de cima, onde o rosto costuma estar numa foto em pé.
- **Um componente só, `FotoEnquadrada`,** serve o LP e todas as fotos menores. Ele pede a foto maior quando o corte aproxima, para a nitidez não cair.
- **Os cortes saem de `scripts/enquadrar-fotos.py`,** que roda fora do app: baixa as fotos em 500px, acha os rostos com o YuNet (licença MIT) e grava só os números. Entram os artistas do índice de busca e das trilhas, todos os brasileiros com MusicBrainz no Wikidata e, por último, os do Explorar, que ficaram para uma próxima rodada: até lá, mostram a parte de cima da foto. Rode de novo depois de refazer o índice: só as fotos novas são baixadas.
- A chave é o nome do arquivo da foto. Se o Wikidata trocar a foto, o corte antigo não se aplica à nova.

## Descartado

- **Achar o rosto no navegador:** valeria para qualquer artista, mas os detectores prontos pesam alguns megabytes, e a foto esperaria a conta.
- **Uma coluna no Supabase:** pediria SQL e um pedido a mais por foto; o arquivo é pequeno e vai junto com o app.
- **Só ancorar no alto:** mostra a cabeça, mas não a centraliza, e não ajuda nas fotos deitadas.
