# 0086. Escutar em qualquer streaming e a capa de ponta a ponta

28 dez 2026 · aceita · muda em parte a [0024](0024-pagina-do-album.md), a [0052](0052-artista-album-e-jornada-sem-repeticao.md), a [0064](0064-pagina-do-album-completa.md) e o princípio do link do Spotify

A página do disco dava o botão ao Spotify e deixava os outros streamings numa lista no fim. A pessoa dona do projeto pediu para tirar essa exclusividade, sem ocupar espaço no celular, e um topo em que a capa apareça mais. Ela escolheu entre opções em imagem.

## Escutar

- **O princípio agora vale para todos:** um toque leva ao álbum certo no streaming de cada um, por link direto, nunca uma busca. Um serviço sem o link não aparece.
- **No celular, um botão só.** Na primeira vez, "Escutar" abre a lista; depois, ele vai direto ao último serviço usado ("Ouvir no Deezer"), e a seta ao lado abre a lista. Se o disco não está nesse serviço, o botão volta a ser "Escutar", para ninguém cair em outro app sem escolher. Com um lugar só, não há lista.
- **No computador, todos à vista:** o Spotify em cima e, na linha de baixo, Apple Music, Deezer e YouTube Music. Amazon Music, Bandcamp, Qobuz e Tidal ficam em "Mais", que leva à lista no fim da página.
- **O Spotify tem a linha dele.** As [regras de design](https://developer.spotify.com/documentation/design) pedem que ele não fique ao lado de serviços parecidos. Os nomes vão sem logotipo.
- **O último serviço é do aparelho,** como o tema: cada um tem os seus apps. Não entra no backup nem na sincronização.
- **Apple Music pelo código de barras.** Sem o link no MusicBrainz, a página procura na loja da Apple os códigos da edição exibida e, na original, os do mesmo disco relançado. O título confere o achado. É um pedido só, e só na página do disco, porque a loja aceita cerca de 20 por minuto.

## A capa no celular

- **De ponta a ponta,** com 87% da largura de altura (no máximo 45% da janela), some na cor da faixa. Voltar e "···" ficam por cima, com fundo.
- **O texto no centro:** o título, o artista e uma linha com a data, o tipo e as faixas. O número grande do ano fica só no computador.
- **A imagem de 1200px** entra por cima da de 500px, e só desce no celular.
- **A capa da Apple não muda de forma:** nos discos que vêm de lá ([0080](0080-discos-da-apple-para-quem-esta-vazio.md)), ela fica inteira, no centro, perto do selo, sem nada por cima.

## Medido

Em 18 discos sorteados das trilhas brasileiras, em 28 de dezembro, 7 tinham link no Spotify, 7 no Apple Music, 7 na Deezer e 2 no YouTube Music; 10 não tinham em nenhum dos quatro. Pelo código de barras, o Apple Music iria a 13.

## Limites

- As outras telas (Início, jornada, trilhas, Ouvindo agora) continuam com Ouvir no Spotify, até a próxima entrega.
- O servidor não guardava o código de barras. Um disco já guardado lá só é procurado na Apple depois que a função `atualizar-catalogo` for publicada de novo e ele for atualizado.
- O link colado e o corrigido pela comunidade continuam sendo só do Spotify.

## Descartado

- **Deezer pelo código de barras:** a API não aceita pedido do navegador, e os termos proíbem guardar a resposta. Precisaria de um pedido ao vivo pelo servidor.
- **YouTube Music:** não foi achada uma busca oficial de álbuns; vale o link do MusicBrainz.
- **song.link,** que junta os serviços: a API pública foi desligada.
