# 0017 — Página do artista como no mockup

16 dez 2026 · aceita

A issue #9 (F1-6) e a `fase-1.md` descreviam a página do artista como antes do mockup: a aba Jornada primeiro e em destaque, a discografia como linha do tempo de capas e a bio oculta na Visão geral até a primeira escuta. O mockup do Selo do vinil ([0012](0012-mockup-da-direcao-visual.md)) e a [0013](0013-regras-que-mudaram-no-mockup.md) mudaram essas três coisas, mas a issue e as histórias não foram atualizadas. Antes de implementar a F1-6, ficou decidido seguir o mockup.

**Decisão:**

- **Abas, nesta ordem:** Visão geral, Discografia, Jornada, Biografia. A página abre sempre na Visão geral, com ou sem jornada; quem tem jornada vê ali o disco da vez e o atalho para a aba Jornada (F1-8). Endereços: `#/artista/<mbid>` e `#/artista/<mbid>/<aba>`, com `visao-geral`, `discografia`, `jornada` e `biografia`.
- **A aba Jornada só aparece na F1-8.** Até lá, nenhuma aba vazia: `#/artista/<mbid>/jornada` abre na Visão geral.
- **Biografia já na F1-6, sem trava.** A bio completa vem da Wikipedia, achada pelo artigo ligado ao Wikidata do artista, em texto puro, sem o HTML do artigo. Ela fica numa aba própria, que só abre quando o usuário escolhe, e por isso não precisa de trava nem de "Revelar bio". A F1-11 deixa de ter essa parte. A crítica de cada disco continua oculta até a escuta.
- **Discografia em tabela, em ordem de lançamento original.** Cada linha é um release group do MusicBrainz: número, capa (ou a capa gerada), título, tipo e ano. As colunas Situação, Sua nota e Crítica entram com a F1-7 e a F1-11. Os filtros são os chips do DESIGN.md, que se somam; o padrão é só Álbuns de estúdio.
- **Reedições dentro do disco original pela própria estrutura dos dados.** O release group do MusicBrainz já junta as edições de um álbum (original, remaster, deluxe). A discografia lista release groups, e as edições aparecem no seletor do Álbum (F1-9). Não há agrupamento por título.
- **Visão geral:** à esquerda, os discos de estúdio originais em grade de capas; à direita, a Ficha (origem, início, integrantes atuais e antigos, gêneros) e os links do artista que o MusicBrainz traz.

**Descartado:**

- **Jornada como primeira aba e aba de entrada para quem tem jornada** (histórias 17 e 19 antigas): o mockup põe o método no cabeçalho, com a coluna Sua jornada, em todas as abas.
- **Bio oculta até a primeira escuta, com "Revelar bio"**: já descartada na 0013; esta nota tira o resto dela das histórias e da F1-11.
- **Linha do tempo horizontal de capas na Discografia**: guarda pouco espaço para situação e notas, que entram nas próximas entregas.
