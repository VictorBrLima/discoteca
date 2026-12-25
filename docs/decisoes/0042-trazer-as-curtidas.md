# 0042. Trazer as Curtidas do Spotify

Data: 24/12/2026. Fase 10 ([fase-10.md](../fase-10.md)). Abre uma exceção na [0039](0039-spotify-conectado.md), que levava só da Discoteca para o Spotify.

## Contexto

O usuário pediu para trazer as Músicas Curtidas do Spotify para a Discoteca, para as duas ficarem sincronizadas. Isso esbarra em dois princípios: a fase era só num sentido, e "nada de marcação automática". O usuário aprovou um botão que ele aciona quando quiser, que só cria favoritas.

## Decisão

- **Um botão, nunca sozinho.** "Trazer as Curtidas", em Configurações › Spotify. Não há rodada automática: a pessoa decide quando trazer.
- **Só favoritas.** A Curtida vira favorita (♥ da faixa); nunca escuta, nota ou situação de disco.
- **Pelo ISRC, no disco original.** O Spotify manda o ISRC de cada faixa (`external_ids.isrc`, devolvido em março de 2026 depois de sair em fevereiro). A busca de gravações do MusicBrainz (`recording?query=isrc:`) traz as gravações com as edições, o tipo do disco de cada uma e a posição da faixa. A favorita vai ao álbum de origem, com a mesma regra da busca de músicas (0031): o de estúdio mais antigo, sem ao vivo, remix, demo ou coletânea de vários artistas. Uma Curtida de coletânea ou de remaster vira favorita no disco original.
- **Na dúvida, fica de fora.** Sem ISRC, sem gravação com origem, duas gravações empatadas em discos diferentes, ou sem a posição da faixa: a Curtida aparece em "Ver as que ficaram de fora". Se o MusicBrainz não responde, ela vem na próxima vez.
- **Uma vez só.** As Curtidas já trazidas ficam em `configuracoes.spotifyTrazidas` (lista de URIs, vai com a pessoa e entra no backup). Tirar o ♥ de uma favorita trazida não a faz voltar.
- **Sem segunda versão no Spotify.** A faixa curtida entra no cache `faixasSpotify` da gravação (se ainda não houver uma), para "Levar as favoritas às Curtidas" não pôr ali a versão do disco original ao lado da que já estava curtida.
- **Uma vinda por vez,** pela mesma trava (Web Locks) das playlists.

## Consequências

- Na primeira vez, cada Curtida pede uma consulta ao MusicBrainz (1 por segundo): 500 Curtidas levam uns 8 minutos. A tela mostra "Conferindo as Curtidas: 120 de 500". As seguintes pulam as já trazidas.
- Uma resposta da busca por ISRC passa de 100 KB; o cache guarda só os campos usados.
