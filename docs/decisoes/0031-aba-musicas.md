# 0031 — Aba Músicas da busca

21 dez 2026 · aceita

A [0007](0007-busca-em-duas-camadas.md) deixou a aba Músicas para o fim da Fase 1. Medido em 21 dez 2026: “karma police” traz 28 mil gravações no MusicBrainz, com covers e gravações piratas ao vivo na frente da original.

**Decisão:**

- **Uma música é o artista mais o título sem as marcas de versão.** “Remaster”, “album version” e “feat.” não mudam a música. A gravação mostrada é a do álbum de origem.
- **Álbum de origem:** o álbum de estúdio mais antigo com a gravação; sem ele, o lançamento oficial mais antigo. Disco de vários artistas (um tributo, por exemplo) não conta como estúdio. A edição do link é a mais antiga desse álbum, e uma data só com o ano perde para uma data completa.
- **Escondidas:** ao vivo, remix, demo, acústica, instrumental e clipe, pelo título, pela nota do MusicBrainz ou pelo tipo do disco.
- **Covers saem pela diferença de escutas.** A busca do MusicBrainz não diz o que é cover. Entre músicas de mesmo título, some a de outro artista com menos de 10% das escutas da mais ouvida (ListenBrainz, um pedido para todas).
- **Ordem:** itens do usuário, casamento com o texto, originais antes das regravações do próprio artista (“Taylor’s Version”), mais ouvidas antes.
- **O artista pode vir junto do título** (“creep tlc”), nas duas camadas. É como se acha a música menos famosa entre as de mesmo nome.
- **A consulta ao MusicBrainz** pede todas as palavras no título (a última pode estar pela metade), só edições oficiais, e dá mais peso ao que saiu em single e em vários países. Com isso, “karma police” cai para 115 gravações, com a original entre as primeiras.
- **Sem o ListenBrainz,** vale a ordem do MusicBrainz e nenhum cover é escondido.

**Consequências:**

- Um cover muito ouvido (o “Hurt” do Johnny Cash) continua à vista, e uma música de mesmo nome pouco ouvida some, a não ser com o artista no texto.
- O ranking do ListenBrainz hoje vai só até a posição 1000: tiradas as repetidas e as escondidas, o índice fica com menos de 1000 músicas.

**Descartado:**

- **Conferir a obra de cada gravação no MusicBrainz,** que diz quando é cover: um pedido por gravação, a 1 req/s.
- **A busca de gravações do ListenBrainz Labs:** achou “Karma Police” de primeira, mas não achou “Creep” nem “Hurt”, e é um serviço experimental.
