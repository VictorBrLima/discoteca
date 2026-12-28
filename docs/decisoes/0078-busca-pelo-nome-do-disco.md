# 0078. O texto da busca pode ser o nome de um disco

28 dez 2026 · aceita · completa a [0007](0007-busca-em-duas-camadas.md) e a [0031](0031-aba-musicas.md)

Buscar “nó na orelha” trazia, em Artistas, só nomes parecidos (NA-NO, NOFX) e, em Músicas, nada. Quem lembra do disco espera o Criolo e as faixas dele.

## Decisão

- **Artistas** traz quem gravou o disco, com “Disco: Nó na orelha” na linha para dizer por que apareceu. **Músicas** traz as faixas da edição original, na ordem do disco, com capa, disco e artista.
- **Quando o texto é um disco:** o título igual; um trecho dele com duas palavras e sete letras ou mais (“dark side of”); ou o título inteiro com o artista (“nó na orelha criolo”). Uma palavra solta só vale como título inteiro, para “black” não trazer todo disco com ela.
- **De onde vem:** primeiro os discos da pessoa e do índice, na hora; depois os nomes do catálogo no servidor ([0077](0077-catalogo-no-servidor.md)); por último a busca de discos do MusicBrainz, a mesma da aba Álbuns. O primeiro que tem resposta encerra a procura.
- **O pedido a mais ao MusicBrainz** só sai depois da resposta pelo nome, e só se nada que a Discoteca conhece se chama exatamente como o texto. Buscar “radiohead” continua com um pedido só.
- **Ordem:** o que a Discoteca conhece com esse nome; depois o disco e os da fonte que respondem pelo nome, quem chegar primeiro acima; por último, os só parecidos, que esperam o disco. Nada do que está na tela muda de lugar.
- Só discos de estúdio, até três para dizer os artistas e um para as faixas.

## Limites

- As faixas pedem as edições e a lista da original. No disco que o servidor já guarda, vêm num pedido só; no que não guarda, são mais dois à fonte, de um por segundo. O disco abre na hora depois.
- O título com erro de digitação não acha o disco nestas duas abas.
- Uma correção da comunidade que muda a edição original não vale aqui; vale na página do disco.
- Um disco que o MusicBrainz não tem continua sem aparecer.

## Descartado

- **Uma função nova no Supabase com o id do artista:** pediria mais um SQL no painel, e o disco guardado ao lado já traz o id.
- **As faixas pela busca de gravações do disco:** um pedido só, mas traz as de todas as edições, sem a ordem da original.
