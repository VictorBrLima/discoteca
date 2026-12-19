# 0023 — Só lançamentos oficiais na discografia

19 dez 2026 · aceita

A crítica da F1-8 mostrou a jornada da Radiohead no modo Completo com 422 discos, e o Arqueólogo começando por uma demo de 1991 sem link. O MusicBrainz lista 589 álbuns (release groups) da banda, mas 481 só têm edições piratas, promocionais ou pseudo (traduções de encarte).

**Decisão:** a discografia é pedida com `release-group-status=website-default`, o mesmo recorte que o site do MusicBrainz mostra por padrão. Para a Radiohead, ficam 108 álbuns, com os mesmos 9 de estúdio, e o modo Completo passa a 39. A lista carrega em 2 consultas, em vez de 6.

- O filtro vale para a aba Discografia e para os três modos da jornada, que usam a mesma consulta.
- Um álbum com edições sem status cadastrado continua na lista, porque o filtro só tira os que têm algum status e nenhum oficial. Artistas menores não perdem discos por cadastro incompleto.
- As jornadas já começadas recebem a lista nova quando a página do artista abre. A escuta de um disco que saiu da lista continua guardada, mas deixa de contar na jornada.

**Descartado:**

- **Um filtro "Mostrar não oficiais".** Nenhuma história pede. Pode entrar depois, com `release-group-status=all`.
- **Tirar os piratas só dos modos da jornada.** A resposta do MusicBrainz não diz quais são piratas: seriam duas discografias por artista, com totais diferentes.
