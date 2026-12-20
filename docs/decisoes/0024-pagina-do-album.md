# 0024 — Página do álbum

20 dez 2026 · aceita

A issue #12 (F1-9) ainda descrevia o álbum de antes do mockup, com marcadores e o painel de registro. Ao conferir as regras da F1-3 com discos muito relançados, apareceram dois defeitos: o seletor de edição cortava nas 30 mais antigas, o que deixava fora dele todas as edições com link do Spotify de *Abbey Road* (3) e de *The Dark Side of the Moon* (2); e a edição original de *Abbey Road* era um vinil espanhol com a data “1969”, que vale como 1º de janeiro e passava na frente do lançamento britânico de 26 de setembro.

**Decisão:**

- **Duas entregas, na mesma issue.** F1-9a: a página do álbum, com edições, Spotify, link colado, registro e ♥ das faixas. F1-9b: o + das faixas, as Listas e Minhas Músicas. O marco usável precisa só da F1-9a.
- **Edição original.** Entre as edições oficiais sem marca de reedição, vence a que tem a mesma data do primeiro lançamento do álbum. Sem nenhuma, continua valendo a mais antiga. O empate segue como antes: a que tem link do Spotify, depois a ordem do MusicBrainz.
- **O seletor junta edições equivalentes.**
  - O mesmo disco relançado é uma opção por formato e número de faixas, sem separar por ano.
  - Remaster, Edição especial e Reedição são uma opção por ano, formato e número de faixas.
  - Edições com links diferentes do Spotify nunca se juntam.
  - Cada opção representa, nesta ordem: a edição original, a preferida, a que tem link, a mais antiga. Se ela não tem link e uma equivalente tem, abre o da equivalente.
  - *OK Computer* passa a 13 opções, *Abbey Road* a 21 e *The Dark Side of the Moon* a 45.
- **O limite de 30 continua, mas não corta o que importa.** A original, a preferida e as que têm link ficam sempre. O resto das vagas vai para o mesmo disco em outros formatos e depois para as outras edições, da mais antiga para a mais nova.
- **Ouvir no Spotify fica ao lado do seletor de edição,** dentro da faixa, com jornada ou sem. A coluna Sua jornada do Álbum não tem botão.
- **Link encerrado não conta.** O MusicBrainz marca com `ended` um link que deixou de valer; a edição de 2016 de *OK Computer* tem um ativo e um encerrado.
- **Edição preferida e link colado valem em todo o app.** O botão do Início, do cabeçalho do artista e da aba Jornada abre a mesma edição que a página do álbum.
- **Crítica e Sobre o disco só aparecem quando existirem** (F1-11 e F1-12). Até lá, não há abas nem áreas trancadas.
- **A jornada lateral aparece quando há jornada com o artista.** Um disco fora do modo mostra a lista sem destaque.

**Descartado:**

- **Aumentar o limite do seletor.** Seriam 67 opções em *Abbey Road*, a maioria com o mesmo nome.
- **O botão do Spotify na coluna Sua jornada,** como no mockup. Sem jornada a coluna não existe, e o botão ficaria longe do seletor que muda o que ele abre.
- **Uma entrega só.** A página do álbum já é a maior tela do app, e as listas não fazem parte do marco.
