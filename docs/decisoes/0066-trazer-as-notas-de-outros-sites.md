# 0066 — Trazer as notas do Rate Your Music e do Last.fm

25 dez 2026 · aceita · entrega 7 do plano

Quem já dá nota em outro site não recomeça do zero num diário novo. O Rate Your Music exporta as notas num CSV; o Last.fm não tem notas, mas sabe o que a pessoa ouviu.

## Decisão

- **Um arquivo, conferido antes de entrar.** Em Trazer as suas notas (`/importar`, por Configurações e pela Biblioteca vazia), a pessoa escolhe o CSV, a Discoteca acha cada disco e mostra a lista com uma caixa em cada um. Nada é gravado antes do botão, e o Desfazer fica na tela até ela sair ou trazer outro.
- **O site se reconhece pelas colunas,** e não pelo nome do arquivo nem por uma pergunta.
- **Do Rate Your Music** vêm a nota (de 1 a 10, dividida por dois) e a resenha. Os da lista de desejos podem ir para o Quero ouvir. Os reconhecidos com certeza já vêm marcados, porque a pessoa os avaliou lá; os outros, não.
- **Do Last.fm** vêm os discos com pelo menos 5 faixas diferentes ouvidas, os 500 mais tocados, sem nota e desmarcados: ter tocado não é ter ouvido o disco ([nada de marcação automática](../../CLAUDE.md)). O arquivo é o do lastfm.ghan.nl ou o do lastfm-to-csv, porque o site não exporta e a API pede chave ([0005](0005-listenbrainz-no-lugar-do-lastfm.md)).
- **Cada disco vira uma escuta sem data** ([0051](0051-proximo-disco-e-discos-ja-conhecidos.md)): conta na Biblioteca e nas jornadas e fica fora do Diário e dos Números. As resenhas chegam só para a pessoa.
- **O que já está aqui não muda.** Um disco com escuta fica como está; Sua nota, se já existe, continua; uma situação não é trocada.
- **Sempre o disco original.** "In Rainbows (Deluxe Edition)" vira o In Rainbows. Entre os de mesmo nome e artista, do mesmo ano (com um de tolerância), ganha o álbum de estúdio e, depois, o ano mais perto. Sem um vencedor claro, o disco vai para "Confira estes", desmarcado, com o que o arquivo dizia.
- **O arquivo não sai do navegador.** Ao MusicBrainz vão o título e o artista: primeiro o índice do app, que não usa a rede; depois, oito discos por pedido, com o ano junto quando o arquivo o traz, e com prioridade baixa. São uns dois minutos para mil discos. A procura segue com a pessoa em outra tela.

## O que não foi conferido

- O formato do Rate Your Music veio de cinco programas públicos que leem esse arquivo e da amostra de um deles, e não de um arquivo recente do site. Falta testar com um de verdade.
- O Album of the Year fica de fora: não achei como ele exporta as notas. O Record Club também.

## Limites aceitos

- Fechar o app para a procura. As respostas ficam um dia no cache, então recomeçar é rápido.
- Um artista escrito de outro jeito no MusicBrainz aparece em "não achou", para a pessoa procurar na busca.
- Desfazer não mexe no que a pessoa mudou depois de trazer.
