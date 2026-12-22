# 0027 — Crítica depois da escuta

21 dez 2026 · aceita

Antes da F1-11, o levantamento da issue #13 mediu o que o Wikidata tem de crítica (`scripts/levantamento-critica.mjs`), nos 1000 álbuns mais ouvidos do ListenBrainz (992 com MBID) e em 228 álbuns de estúdio de 10 artistas brasileiros. Caetano Veloso e Elis Regina ficaram fora da amostra: o MusicBrainz respondeu 503.

| | Top 100 | Top 1000 | Brasileiros |
| --- | ---: | ---: | ---: |
| Tem item no Wikidata | 100% | 97,0% | 71,9% |
| Tem alguma nota (P444) | 38% | 24,7% | 2,6% |
| Tem nota que converte pela regra da F1-3 | 1% | 1,1% | 0,4% |
| Tem prêmio ou indicação | 25% | 10,6% | 0% |

Quase toda nota vem sem escala: "5" do AllMusic, "94" do Album of the Year.

**Decisão:**

- **A escala sai da fonte.** AllMusic, Rolling Stone e Sputnikmusic valem de 0 a 5; Pitchfork e AnyDecentMusic?, de 0 a 10; Album of the Year e Metacritic, de 0 a 100. A nota aparece com a escala ("5/5"). De outra fonte, sem escala, ela aparece e fica fora da média. Com isso, quase todo disco com nota tem média.
- **A média diz de quantas fontes vem,** porque muitas vezes é uma só.
- **O público vem do MusicBrainz,** com o número de votos. A [0013](0013-regras-que-mudaram-no-mockup.md) previa o ListenBrainz, que não tem nota. Sem votos, a linha não aparece. É um pedido à parte, feito só com a crítica liberada.
- **Uma aba no Álbum,** ao lado de Sua escuta, com cadeado até a escuta. Trancada, nada é consultado. A primeira escuta registrada ali abre a aba; uma reescuta não troca de aba.
- **Revelar agora** pede confirmação, vale só para o disco e não volta atrás. "Sempre mostrar a crítica", nas Configurações, abre todos.
- **"Sem notas da crítica" é o caso comum,** e a tela trata assim: a sua nota, a do público e os prêmios continuam lá.

**Descartado:**

- **A coluna Crítica na Discografia,** prevista na [0017](0017-pagina-do-artista.md): ficaria vazia na maior parte das linhas.
- **"Revelar bio":** a bio não fica mais oculta ([0017](0017-pagina-do-artista.md)).
- **Buscar notas em outro site:** nenhum tem API pública aberta ([0010](0010-decisoes-da-revisao-da-fase-1.md)).
