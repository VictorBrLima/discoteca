# 0006 — Levantamento: links do Spotify no MusicBrainz

6 dez 2026 · aceita

Medição feita com `scripts/levantamento-spotify.mjs` sobre os 1000 álbuns mais ouvidos de todos os tempos no ListenBrainz (o ranking geral do ListenBrainz só fornece 1000 itens; a meta de 5000 não é alcançável por essa fonte). Uma consulta ao MusicBrainz por álbum, com todas as edições oficiais e seus links; classificação feita com a regra `reissueTag` do protótipo.

| Situação | 1000 mais ouvidos | 100 mais ouvidos |
| --- | ---: | ---: |
| Link numa edição que a regra atual chama de original | 65,0% | 61% |
| Link só em edição de data posterior, sem “remaster” no título | 21,7% | 37% |
| Link só em remaster ou edição especial | 8,6% | 2% |
| Sem link | 3,1% | 0% |
| Sem edição oficial ou sem MBID no ranking | 1,6% | 0% |

Por década, a fração com link numa edição “original” segundo a regra atual: 1960 5/25, 1970 11/64, 1980 19/68, 1990 47/128, 2000 174/251, 2010 255/301, 2020 138/146.

**Decisões:**

- Colar o link do Spotify à mão fica como recurso de exceção (3,1% sem link), sem prioridade na F1-9 (página do álbum).
- A regra de reedição por data precisa ser corrigida antes de ir para a interface: com ela, 21,7% dos álbuns (37% do top 100, incluindo *The Dark Side of the Moon*, *Abbey Road*, *Rumours*, *OK Computer*) mostrariam “o link aponta para uma reedição” por causa da edição digital lançada anos depois. A correção é uma issue `pendência`.
- As marcações por título (“remaster”, “deluxe”, “anniversary”…) continuam valendo.

Os dados brutos ficam em `scripts/saida/` (fora do Git); para refazer, rode o script de novo.
