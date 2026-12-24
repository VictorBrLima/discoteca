# 0039 — Spotify conectado: PKCE no navegador, só da Discoteca para o Spotify

Data: 24/12/2026. Fase 10 ([fase-10.md](../fase-10.md)). Realiza a última fase do Roteiro da [0008](0008-hub-roteiro-e-opiniao-primeiro.md).

## Decisões

- **Modo pessoal do Spotify.** Desde fevereiro de 2026, um app em modo pessoal (o antigo modo de desenvolvimento) exige que o dono tenha Premium e aceita o dono mais cinco contas cadastradas à mão no painel. A fase sai assim; a cota ampliada continua fora do alcance de um projeto pessoal.
- **PKCE no navegador, sem servidor.** O site é estático e o Client ID é público; o PKCE dispensa o segredo. Os tokens ficam no `localStorage` deste aparelho, numa chave por ambiente (o nome do banco mais `-spotify`), e saem com o resto quando a pessoa sai da conta. Nenhum token vai ao Supabase. Alternativa descartada: guardar os tokens no servidor e chamar o Spotify de uma Edge Function; daria para sincronizar com o app fechado, mas poria a chave de cada pessoa no banco.
- **A volta do login.** O Spotify volta ao endereço do app (o mesmo cadastrado como Redirect URI) com `?code=`, como o login da conta. O `state` começa com `spotify-`, e `recolherRetorno` guarda o código e limpa o endereço em `main.tsx`, antes de a conta ler a URL.
- **Fora do `cliente.obter`.** Cada pedido leva o token da pessoa e quase todos gravam, sem cache nem fila; `src/spotify/` fala com a rede direto, como a conta (0037), e trata 401 (renova uma vez), 429 (espera o Retry-After) e 403 (conta não liberada). O que é do MusicBrainz (as edições e os ISRC) continua passando pelo `cliente.obter`.
- **Escopos mínimos.** `user-library-read`, `user-library-modify`, `playlist-read-private` e `playlist-modify-private`. Os endereços seguem a Web API de dezembro de 2026: `/me/library` (40 URIs por pedido), `/me/playlists` e `/playlists/{id}/items` (100 por pedido).
- **Achar a faixa sem adivinhar.** O disco vem da mesma regra do botão "Ouvir no Spotify" (o link colado, o do MusicBrainz, o do mesmo disco relançado); na mesma edição vale a posição conferida pelo título, noutra edição só um título igual, e sem disco o ISRC da gravação. Uma faixa duvidosa fica de fora. O resultado fica na tabela `faixasSpotify` (versão 6 do banco), fora do backup e da sincronização; as não achadas são procuradas de novo depois de 30 dias.
- **Sincronizar pela diferença.** Uma rodada compara o que a Discoteca tem com o que este aparelho já levou e manda só a diferença: ao abrir o app e três segundos depois de cada mudança nas favoritas ou nas listas, deste aparelho ou de outro (pela sincronização da conta). Uma faixa que já estava nas Curtidas é marcada como "não nossa" e não sai quando perde o ♥; uma faixa que outra favorita também usa, também não. O que foi enviado é da conta do Spotify conectada: trocar de conta recomeça do zero.
- **Falha passageira não vira resposta.** Se o MusicBrainz falha ao procurar uma faixa, ela fica sem resultado (nem achada, nem não achada) e é procurada na rodada seguinte; uma playlist com faixa pendente espera, em vez de ser trocada por uma versão pela metade.
- **O que vai com a pessoa.** A ligação lista → playlist (`playlistsDoSpotify`) sincroniza, com o id da conta do Spotify que a criou, para um segundo aparelho não criar outra playlist; um aparelho conectado a outra conta deixa a playlist como está. A opção das Curtidas, o que já foi enviado e a última versão de cada playlist são do aparelho (`DO_NAVEGADOR`).
- **A Discoteca não apaga no Spotify.** Apagar a lista, desligá-la ou desconectar só para as mudanças; a playlist fica. Uma playlist apagada no Spotify desfaz a ligação.

## Limites aceitos

- O Spotify só muda com o app aberto num aparelho conectado; com o app fechado, as mudanças esperam a próxima abertura.
- O refresh token vale seis meses desde a conexão, e renovar não estende; depois disso o app pede para conectar de novo.
- Dois aparelhos conectados levam as mesmas faixas (o Spotify ignora a repetida). Tirar o ♥ num aparelho só tira a faixa das Curtidas quando o aparelho que a pôs lá abrir o app.
- No Dev, o Spotify só aceita `http://127.0.0.1:5173/` (não `localhost`): abra o app por esse endereço.
