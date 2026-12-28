# 0079. Discos da Apple para quem não tem nenhum no MusicBrainz

28 dez 2026 · aceita · completa a [0017](0017-pagina-do-artista.md) e a [0077](0077-catalogo-no-servidor.md)

A página do Alberto Salgado abria sem discos: o MusicBrainz tem o artista e nenhum álbum dele, e o catálogo do servidor parte da mesma base. Pesa mais na música brasileira independente. A pessoa dona do projeto escolheu completar pela Apple, em paralelo.

## Decisão

- **Só quem está vazio.** Um artista com um disco que seja no MusicBrainz não muda em nada. Para quem não tem nenhum, os discos vêm da busca pública da loja da Apple (iTunes Search API), sem chave.
- **Em paralelo, com 1,5 s de vantagem para o MusicBrainz.** Quem já está guardado responde antes disso, e a Apple nem é consultada: ela aceita cerca de 20 pedidos por minuto. Quando o MusicBrainz demora mais, os dois correm juntos. A resposta do MusicBrainz vale mesmo chegando depois.
- **A mesma forma do MusicBrainz.** `src/api/comLoja.ts` devolve os discos da Apple como se fossem de lá, e as telas não mudam. O id é um UUID com o número da loja no fim (`a991e000-0001-4000-8000-…`), porque o servidor e o backup exigem UUID.
- **Quem é o artista:** o link da Apple no MusicBrainz ou, sem ele, o nome igual. Há três Alberto Salgado na Apple; um não tem disco próprio, e os outros dois são a mesma pessoa. Com mais de dois perfis com disco, não dá para saber quem é quem, e a página fica vazia.
- **O selo oficial acompanha as capas.** [Os termos](https://performance-partners.apple.com/search-api) só deixam mostrar a capa para promover o disco e perto do selo que leva à loja. Ele aparece no artista e no disco; nas outras telas (Biblioteca, Diário, listas), vale a capa gerada.
- **As notas passam para o MusicBrainz** quando o disco entra lá, na próxima visita ao artista ou ao disco: escutas, Sua nota, ♥, anotações, listas, jornada, ranking e vitrine. A troca guarda a hora de cada registro, para não passar por cima do que mudou em outro aparelho, e um single não vira o álbum de mesmo nome. Se faltar uma resposta, nada muda, e a próxima visita tenta de novo.
- **Primeira visita:** quando o servidor diz que não tem o artista ou o disco, a espera avisa que a pessoa é a primeira a abrir.

## Limites

- A data é a da loja, e num disco antigo pode ser a de um relançamento. As duas páginas avisam.
- Se só parte dos discos entrar no MusicBrainz, a página do artista passa a mostrar só essa parte. As notas dos outros continuam na Biblioteca e no Diário.
- Os comentários da comunidade num disco da Apple ficam no endereço antigo.
- "Primeira pessoa" quer dizer que o servidor ainda não guardou: quem abre logo depois, antes de ele buscar, lê a mesma frase.
- Quem abre muitos artistas novos seguidos pode passar do limite da Apple; a página diz que não conseguiu acessar e deixa tentar de novo.
- O servidor não guarda os discos da Apple; cada navegador guarda os seus.
- Quantos artistas brasileiros ficam vazios não foi medido.

## Descartado

- **Deezer:** [os termos](https://developers.deezer.com/termsofuse) proíbem cópia local e base de dados, e o uso comercial.
- **Spotify:** [proíbe](https://developer.spotify.com/terms) guardar os dados por tempo indeterminado.
- **Só cadastrar no MusicBrainz:** o artista fica vazio até alguém fazer isso. Continua sendo o melhor destino.
