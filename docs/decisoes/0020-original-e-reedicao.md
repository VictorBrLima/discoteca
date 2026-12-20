# 0020 — O mesmo disco relançado em digital não é reedição

19 dez 2026 · aceita

A regra migrada do protótipo marcava como Reedição qualquer edição lançada mais de um ano depois do álbum. Muitos discos anteriores ao streaming só têm link do Spotify numa edição digital posterior, com as mesmas faixas: 21,7% dos 1000 mais ouvidos e 37% do top 100 ([0006](0006-levantamento-links-do-spotify.md)). O app avisaria que o link do *OK Computer* aponta para uma reedição. A correção ([#2](https://github.com/VictorBrLima/discoteca/issues/2)) foi antecipada da F1-9 para antes da F1-8, que passa a ter o botão Ouvir no Spotify.

**Decisão:**

- **O número de faixas decide, não a data.** Sem marca no texto, uma edição posterior é o mesmo disco se tiver o número de faixas de alguma edição do lançamento (até um ano depois do álbum, sem marca). Com faixas a mais ou a menos, é Reedição. O número vem na mesma consulta das edições (`inc=media`), sem pedido extra.
- **As marcas no texto continuam valendo:** “remaster”, agora também “re-mastered”, “deluxe”, “anniversary”, “edition” e afins.
- **Nova mixagem posterior é Edição especial.** “Abbey Road (2019 mix)” tem as mesmas 17 faixas, mas não é o disco de 1969.
- **SACD híbrido conta uma vez.** O MusicBrainz lista as camadas CD e SACD como discos separados, com as mesmas faixas.
- **O link do botão prefere o mesmo disco.** Quando a original não tem link, vale o do mesmo disco relançado, sem aviso, mesmo que exista um remaster mais antigo com link. Só sem ele o botão usa outra edição, com o aviso de qual é.
- **No seletor (F1-9),** a edição original (pela regra da [0024](0024-pagina-do-album.md)) é “Original”, e o mesmo disco relançado leva o formato e o ano: “Original (digital, 2016)”.

**Limites conhecidos:**

- Um remaster que o MusicBrainz não identifica no texto passa como o mesmo disco.
- Um CD que junta duas faixas numa só conta como Reedição. É o caso dos CDs de 9 faixas do *The Dark Side of the Moon*, que saiu com 10.

**Descartado:**

- **Só a edição mais antiga é a original, e as de mesmo nome são reedições.** Devolveria o aviso aos 21,7%.
- **Juntar álbuns cadastrados em duplicidade** (“Album” e “Album (Remastered)” como discos separados no MusicBrainz). É outro problema, sobre a linha do tempo, e fica para uma issue própria se aparecer no uso.
