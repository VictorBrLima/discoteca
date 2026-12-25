# 0056. Num disco de vários artistas, a jornada é a de quem o tem na lista

Data: 25/12/2026. Achado do usuário no QA: Língua Franca (Capicua, Emicida, Rael & Valete) está na jornada do Emicida, mas a página dele não mostrava a jornada, porque só olhava o primeiro nome do crédito.

## Decisão

- **A página do álbum procura a jornada em todos os artistas do crédito e nas listas guardadas**, sem esperar o MusicBrainz, e mostra a que tem o disco na lista do modo.
- **Com o disco em mais de uma jornada**, vale a do artista por onde a pessoa passou por último, na página dele ou na jornada de outro disco. Sem isso, a mexida por último.
- **Fora de todas as listas**, continua a regra da [0024](0024-pagina-do-album.md): a lista sem destaque, do primeiro do crédito que tenha jornada.
- **Voltar, para quem entra direto,** leva ao artista da jornada à vista.

## Limites

- A nota de um disco de vários artistas continua na média de um só: o primeiro do crédito ou aquele em cuja página ela foi dada.
- “Na época” continua com a formação e o disco anterior do primeiro do crédito.
