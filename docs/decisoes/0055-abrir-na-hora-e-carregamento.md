# 0055. Abrir na hora, adiantar os discos e as telas de carregamento

Data: 25/12/2026. Pedido do usuário, testando no QA: um álbum ainda não aberto passava de 5 segundos, com a tela vazia.

## A causa

O MusicBrainz aceita 1 pedido por segundo ([0014](0014-identificacao-no-navegador.md)), e um álbum precisa de três, em sequência: o disco, as edições e as faixas. A página esperava o primeiro para mostrar o título, que a tela anterior já tinha.

## Decisão

- **A página abre com o que a Discoteca já sabe.** O título, o artista e o ano vêm das respostas em memória (discografia, participações, lançamentos, Em alta, índice da busca) ou do banco do usuário (biblioteca, escutas, jornadas). Com eles, a jornada, Sua nota e a situação já funcionam. O disco do MusicBrainz só completa, e na fila fica atrás das edições e das faixas. O mesmo vale para o nome do artista.
- **Só com o artista identificado.** Sem o id dele, o disco espera a resposta, porque uma nota ficaria guardada sem dono. O tipo só aparece quando a origem o diz.
- **Uma falha não fecha o que já abriu.** Com o disco ou o artista já na tela, só a parte que não respondeu avisa e tenta de novo.
- **Os discos da tela são adiantados.** Depois de 1,5 s, a Visão geral do artista guarda no cache as edições e as faixas dos discos de estúdio (até 12), começando pelo próximo da jornada; o Início, as do próximo de cada jornada; o Álbum, as dos próximos da jornada. A prioridade `ociosa` sai da fila só quando não há mais ninguém, e sair da tela para no pedido que já saiu. O limite de 1 pedido por segundo não muda. Com a economia de dados ligada no aparelho, nada é adiantado.
- **Cada campo tem o seu lugar enquanto carrega**, com um degradê que passa por ele.
- **A espera tem uma cena:** um LP sai de uma capa, gira e entra na outra, com frases que mudam a cada 2,4 s. Só entra depois de meio segundo, para não piscar. Uma por tela.
- **A capa pequena, já baixada, fica atrás da grande** até ela chegar.

## Medido

Com cada resposta do MusicBrainz simulada em 0,7 s, do toque no disco, na página do artista:

| | Título | Sua nota | Faixas |
| --- | --- | --- | --- |
| Antes, logo que a página abre | 2,4 s | 2,5 s | 3,4 s |
| Depois, logo que a página abre | 0,1 s | 0,2 s | 2,2 s |
| Antes, depois de 12 s nela | 1,8 s | 2,0 s | 2,1 s |
| Depois, depois de 12 s nela | 0,1 s | 0,2 s | 0,3 s |

## Limites

- Um endereço aberto direto, de um disco que a Discoteca nunca viu, ainda espera os três pedidos, com a tela de carregamento.
- Num disco de vários artistas aberto pela página de um deles, os outros nomes entram quando o disco responde.
- Uma discografia com mais de 100 lançamentos precisa de um pedido por centena.
