# 0003 — Escutas como registros e IDs do MusicBrainz

6 dez 2026 · aceita

Os dados do usuário usam os IDs do MusicBrainz como chave:

- **Escuta** de um disco → álbum (release group). Trocar de edição não perde a escuta.
- **♥** de uma faixa → gravação (recording) da edição original, guardando também o álbum.
- **Edição preferida** → edição (release).

Cada escuta é um registro próprio (álbum, data possivelmente retroativa, nota opcional, resenha opcional), em vez de campos `ouvido/nota/resenha` por álbum como no protótipo. A nota atual é a da escuta mais recente. Isso sustenta o diário por data, a data retroativa e, no futuro, re-escutas sem migração.

Escala de nota: 0 a 5 em meias estrelas, 11 valores. Zero é nota válida; “sem nota” é ausência. *(A menor nota passou a 0,5 na [0045](0045-nota-minima-de-meia-estrela.md).)*
