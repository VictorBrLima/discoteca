# 0022 — As faixas mais ouvidas às vezes pedem token

19 dez 2026 · aceita; corrigida no mesmo dia

Em 19 dez 2026, o ListenBrainz respondeu 401 em `/1/popularity/top-recordings-for-artist/<mbid>`, pedindo um token e culpando o tráfego de robôs. A primeira versão desta nota tratou isso como regra. Horas depois, o mesmo endereço respondeu 200 sem token, em quatro de quatro consultas. O bloqueio vai e volta, como a verificação antirrobô da [#7](https://github.com/VictorBrLima/discoteca/issues/7). O endereço do álbum mais ouvido (`top-release-groups-for-artist`) respondeu nas duas ocasiões. Tudo conferido com a Radiohead.

**Decisão:** as Primeiras impressões mostram as faixas e o álbum, o que vier. O app sempre pede as faixas sem token, e o 401 conta como falta de dados (história 31): o bloco fica só com o álbum, sem erro, e as faixas voltam quando o acesso reabre. Se o bloqueio virar permanente, o lugar do token é o servidor da Fase 8 ([0018](0018-conta-obrigatoria-na-fase-8.md)).

**Descartado:**

- **Um token nosso no site.** O site é estático, e qualquer visitante poderia copiá-lo.
- **Cada pessoa cola o próprio token.** Contraria a história 32: funcionar sem conta nem chave.
- **Buscar as faixas no script do índice, com um token do dono.** Só cobriria os artistas do índice, e o arquivo cresceria para todos.
