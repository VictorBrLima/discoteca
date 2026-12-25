# Discoteca — Fase 10: Spotify conectado

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0039](decisoes/0039-spotify-conectado.md). Como criar o app no Spotify: [spotify.md](spotify.md).

## Problema

O botão "Ouvir no Spotify" abre o disco certo, mas o que a pessoa guarda na Discoteca fica só aqui. As faixas favoritas não aparecem nas Músicas Curtidas, e uma lista (inclusive a Melhores de, da Fase 4) precisa ser montada de novo no Spotify, faixa por faixa.

## Solução

- **Conectar:** em Configurações › Spotify, a pessoa conecta a conta dela, com o login do próprio Spotify (Authorization Code com PKCE, no navegador). A conexão é deste aparelho e pode ser desfeita a qualquer momento.
- **Favoritas nas Curtidas:** ligada a opção, cada faixa marcada como favorita vai para as Músicas Curtidas, e sai de lá quando perde o ♥, a não ser que já estivesse curtida antes da Discoteca. A primeira vez leva todas as que já existem.
- **Listas como playlists:** na tela de uma lista, "Levar ao Spotify" cria uma playlist privada com as faixas na ordem da lista. Daí em diante, renomear, pôr ou tirar faixas muda a playlist sozinho. "Desligar do Spotify" para as mudanças e deixa a playlist lá.
- **Todas as listas de uma vez:** em Configurações, "Levar todas as listas como playlists" leva cada lista com faixas, e as novas também, sem precisar tocar em cada uma. Uma lista desligada à mão, ou cuja playlist foi apagada no Spotify, fica de fora até ser levada de novo pela página dela.
- **Da Discoteca para o Spotify**, com uma exceção pedida pela pessoa: o botão "Trazer as Curtidas" ([0042](decisoes/0042-trazer-as-curtidas.md)) traz as Músicas Curtidas como favoritas, no disco original de cada uma, só as reconhecidas com certeza pelo ISRC. Nada volta sozinho, e a Discoteca nunca apaga uma playlist.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F10-1 Conexão | Client ID no build (`SPOTIFY_CLIENT_ID`), login com PKCE, volta ao app sem confundir com o login da conta, tokens por ambiente, renovação, desconectar |
| F10-2 Achar as faixas | A faixa do Spotify de cada gravação: pelo disco do botão "Ouvir no Spotify" da edição guardada (posição e título) e, sem ele, pelo ISRC do MusicBrainz; cache no banco (`faixasSpotify`) |
| F10-3 Curtidas | A opção em Configurações, o envio das existentes, a sincronização a cada mudança e ao abrir o app |
| F10-4 Playlists | Levar a lista, a atualização automática, desligar, a opção de levar todas as listas |
| F10-5 Trazer as Curtidas | O botão em Configurações, o andamento, o resumo e a lista das que ficaram de fora ([0042](decisoes/0042-trazer-as-curtidas.md)) |

## Histórias de usuário

1. Em Configurações, toco em "Conectar ao Spotify", entro na minha conta do Spotify e volto à Discoteca conectado, com o meu nome à vista.
2. Ligo "Levar as favoritas às Músicas Curtidas": a Discoteca diz quantas foram e quais não estão no Spotify.
3. Marco uma faixa como favorita na página do álbum; alguns segundos depois ela está nas Curtidas. Desmarco, e ela sai.
4. Uma faixa que eu já tinha curtido no Spotify continua lá quando tiro o ♥ na Discoteca.
5. Numa lista, toco em "Levar ao Spotify": aparece uma playlist privada com o mesmo nome e as mesmas faixas, e o botão vira "Abrir no Spotify".
6. Ponho uma faixa na lista e renomeio a lista; a playlist muda junto.
7. Apago a lista na Discoteca: a playlist continua no Spotify, sem mais mudanças.
8. Ligo "Levar todas as listas como playlists": as listas com faixas viram playlists; crio uma lista nova, ponho uma faixa, e alguns segundos depois ela também está no Spotify. Desligo uma delas na página dela, e ela não volta.
9. Toco em "Trazer as Curtidas": a Discoteca confere cada Curtida, mostra "Conferindo as Curtidas: 120 de 500" e, no fim, quantas viraram favoritas e quais ficaram de fora. Uma Curtida de coletânea vira favorita no disco original.
10. Desconecto: nada muda no Spotify, e a Discoteca para de mexer lá.

## Regras

- A Discoteca mexe só no que ela pôs nas Curtidas e nas playlists que ela criou.
- Uma faixa só entra quando a Discoteca tem certeza dela: a mesma posição e o mesmo título no disco da edição guardada, um título igual noutra edição do mesmo disco, ou o ISRC. Na dúvida, fica de fora e aparece em "não estão no Spotify".
- As playlists são privadas.
- A ligação entre a lista e a playlist vai com a pessoa (sincroniza entre aparelhos); a conexão, o que já foi às Curtidas e o cache das faixas são de cada aparelho.
- Sem o Client ID no build, nada do Spotify aparece.

## Fora desta fase

- Trazer do Spotify: playlists e histórico. Trazer as Curtidas sozinho, sem o botão.
- Playlists públicas ou colaborativas.
- Uso por mais de cinco contas: depende do Spotify liberar o app para fora do modo pessoal.
