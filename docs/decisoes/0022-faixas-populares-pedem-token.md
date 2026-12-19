# 0022 — As faixas mais ouvidas pedem token

19 dez 2026 · aceita

O ListenBrainz passou a exigir um token em `/1/popularity/top-recordings-for-artist/<mbid>`: sem ele, responde 401 e culpa o tráfego de robôs. Isso muda o que a [0005](0005-listenbrainz-no-lugar-do-lastfm.md) supunha. O endereço do álbum mais ouvido (`top-release-groups-for-artist`) continua aberto. Conferido em 19 dez 2026 com o Radiohead.

**Decisão:** por enquanto, as Primeiras impressões mostram só o álbum. O app continua pedindo as faixas, e o 401 conta como falta de dados (história 31): elas voltam sozinhas se o acesso reabrir. O lugar do token é o servidor da Fase 8 ([0018](0018-conta-obrigatoria-na-fase-8.md)).

**Descartado:**

- **Um token nosso no site.** O site é estático, e qualquer visitante poderia copiá-lo.
- **Cada pessoa cola o próprio token.** Contraria a história 32: funcionar sem conta nem chave.
- **Buscar as faixas no script do índice, com um token do dono.** Só cobriria os artistas do índice, e o arquivo cresceria para todos.
