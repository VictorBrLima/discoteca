# 0042. Trazer as Curtidas do Spotify

Data: 24/12/2026. Fase 10 ([fase-10.md](../fase-10.md)). Abre uma exceção na [0039](0039-spotify-conectado.md), que levava só da Discoteca para o Spotify.

## Contexto

O usuário pediu para trazer as Músicas Curtidas do Spotify para a Discoteca, para as duas ficarem sincronizadas. Isso esbarra em dois princípios: a fase era só num sentido, e "nada de marcação automática". O usuário aprovou um botão que ele aciona quando quiser, que só cria favoritas.

## Decisão

- **Um botão, nunca sozinho.** "Trazer as Curtidas", em Configurações › Spotify. Não há rodada automática: a pessoa decide quando trazer.
- **Só favoritas.** A Curtida vira favorita (♥ da faixa); nunca escuta, nota ou situação de disco.
- **Pelo ISRC, no disco original.** O Spotify manda o ISRC de cada faixa (`external_ids.isrc`, devolvido em março de 2026 depois de sair em fevereiro). A busca de gravações do MusicBrainz (`recording?query=isrc:`) traz as gravações com as edições, o tipo do disco de cada uma e a posição da faixa. A favorita vai ao álbum de origem, com a mesma regra da busca de músicas (0031): o de estúdio mais antigo, sem ao vivo, remix, demo ou coletânea de vários artistas. A faixa que só saiu em coletânea do próprio artista ou em single vai para esse disco. Uma Curtida de coletânea ou de remaster vira favorita no disco original.
- **Na dúvida, fica de fora.** Sem ISRC, sem gravação com origem, com o título diferente do da gravação (ISRC trocado no MusicBrainz), duas gravações empatadas em discos diferentes, ou sem a posição da faixa: a Curtida aparece em "Ver as que ficaram de fora". Se o MusicBrainz não responde, ela vem na próxima vez; depois de três falhas seguidas, a vinda não insiste com as outras.
- **Sem ♥ repetido.** A Curtida que a própria Discoteca pôs lá, ou que é a mesma faixa de uma favorita em outra edição do disco, conta como já trazida.
- **Uma vez só.** As Curtidas já trazidas ficam em `configuracoes.spotifyTrazidas` (a faixa do Spotify e a gravação do ♥, guardadas junto com ele; vai com a pessoa e entra no backup). Tirar o ♥ de uma favorita trazida não a faz voltar.
- **Sem segunda versão no Spotify.** Por essa ligação, que vale em todos os aparelhos, "Levar as favoritas às Curtidas" não põe ali a versão do disco original ao lado da que já estava curtida.
- **Uma vinda por vez,** pela mesma trava (Web Locks) das playlists.

## Consequências

- Na primeira vez, cada Curtida pede uma consulta ao MusicBrainz (1 por segundo): 500 Curtidas levam uns 8 minutos. A tela mostra "Conferindo as Curtidas: 120 de 500", e o andamento continua se a pessoa sair das Configurações e voltar, com o app aberto. As seguintes pulam as já trazidas.
- O ano do disco vem das edições que têm a gravação. Se o MusicBrainz só a liga a um remaster, o ano guardado é o do remaster.
- Trazer em dois aparelhos ao mesmo tempo: na sincronização vale o registro mais novo, e uma favorita desmarcada pode voltar na próxima vinda.
- Uma resposta da busca por ISRC passa de 100 KB; o cache guarda só os campos usados.
