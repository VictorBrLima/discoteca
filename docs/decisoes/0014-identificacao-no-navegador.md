# 0014 — Identificação do app no navegador

8 dez 2026 · aceita

O `fetch` do navegador não deixa definir o `User-Agent` (o Chrome o descarta sem avisar; o Firefox o aceita). Um cabeçalho fora da lista simples do CORS faz o navegador mandar antes um pedido `OPTIONS`, e a chamada inteira falha se o servidor não autorizar esse cabeçalho. A F1-2 conferiu a documentação e testou o pedido prévio (`OPTIONS` com `Origin` e `Access-Control-Request-Headers: api-user-agent`) em cada fonte, em 8 dez 2026:

| Fonte | Documentação | Cabeçalhos autorizados no CORS |
| --- | --- | --- |
| MusicBrainz | Exige `User-Agent` descritivo; nada sobre clientes de navegador; limite de 1 req/s por IP, 503 ao estourar | `Authorization, Content-Type, User-Agent`, sem `Access-Control-Max-Age` |
| Wikipedia e Wikidata (API `action`) | Navegador manda o `User-Agent` dele, “isso não viola a política”; pede `Api-User-Agent` | `api-user-agent`, só com `origin=*` na URL |
| Wikipedia (API REST, `rest_v1`) | Idem | `api-user-agent` entre outros |
| Wikidata (SPARQL, `query.wikidata.org`; conferido em 16 dez 2026, F1-5) | Idem | `api-user-agent` entre outros, com `Access-Control-Allow-Origin: *` e sem `Access-Control-Max-Age` |
| ListenBrainz | Exige `User-Agent`; limite de 1 chamada por segundo, 429 ao estourar | `Authorization, Content-Type` |
| Cover Art Archive | Sem limite hoje, sem exigência de identificação | Sem cabeçalhos extras |

**Decisão:**

- **Wikipedia e Wikidata:** toda chamada leva `Api-User-Agent: Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)`; chamadas à API `action` levam `origin=*`.
- **MusicBrainz, ListenBrainz e Cover Art Archive:** nenhum cabeçalho próprio. O `Api-User-Agent` quebraria o CORS no MusicBrainz e no ListenBrainz. O `User-Agent` só funcionaria no Firefox e, sem `Access-Control-Max-Age`, somaria um `OPTIONS` a quase toda chamada, que pode contar no limite por IP. O navegador já envia o `Origin` do site, e o limite por IP vale para cada usuário, porque o app roda no navegador dele.
- **ListenBrainz ganha fila própria de 1 req/s,** separada da fila do MusicBrainz para uma não atrasar a outra. Muda a `fase-1.md`, que o deixava fora de fila.

**A rever:** se o MusicBrainz passar a autorizar um cabeçalho de identificação, ou publicar orientação para clientes de navegador.
