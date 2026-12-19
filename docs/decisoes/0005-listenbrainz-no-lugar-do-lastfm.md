# 0005 — ListenBrainz no lugar do Last.fm

6 dez 2026 · aceita; desde 19 dez 2026, as faixas pedem token ([0022](0022-faixas-populares-pedem-token.md))

Primeiras impressões (faixas e álbum mais ouvidos do artista) vêm dos endpoints de popularidade do ListenBrainz (`/1/popularity/top-recordings-for-artist/<mbid>` e `/1/popularity/top-release-groups-for-artist/<mbid>`), que não pedem chave nem login e já usam IDs do MusicBrainz. Endpoints conferidos em 6 dez 2026 com o Radiohead.

Custo: o ListenBrainz tem bem menos usuários que o Last.fm, então o ranking pode ser fraco para artistas pequenos ou brasileiros. Sem dados, a seção some sem erro. O Last.fm com chave opcional pode voltar numa fase futura.
