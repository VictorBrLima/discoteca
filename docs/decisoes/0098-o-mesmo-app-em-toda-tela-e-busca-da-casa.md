# 0098. O mesmo app em toda tela e a busca com lista própria

28 dez 2026 · aceita · muda a [0007](0007-busca-em-duas-camadas.md), a [0025](0025-listas-e-minhas-musicas.md), a [0032](0032-inicio-em-duas-colunas.md), a [0035](0035-novidades-e-em-alta-por-pais.md), a [0084](0084-acabamento-da-critica-final.md) e estende ao computador a [0093](0093-navegacao-no-celular.md)

A crítica por aplicação de 28 de dezembro achou seis pontos que valem para o site inteiro (F1 a F6). A pessoa dona do projeto pediu os seis.

## Decidido

- **Um nome e um lugar para cada coisa.** O menu do computador é o da barra do celular: Início, Buscar, Diário e Biblioteca. A Biblioteca tem as abas Discos, Músicas, Listas e Trilhas em toda largura, e a página Buscar é uma só. Explorar e Minhas Músicas deixam de existir como nomes. Os endereços ficam como eram (`/explorar`, `/minhas-musicas`, `/listas`), e nenhum link antigo quebra.
- **A lista própria da busca tem quem se ouve aqui.** Além dos mil mais ouvidos do mundo, entram todos os artistas das trilhas e os mil brasileiros mais ouvidos.
- **A fonte de fora fica para os nomes raros.** Na aba Artistas, se alguém da lista, da pessoa ou do catálogo guardado responde ao texto, o MusicBrainz não é consultado. O botão "Procurar outros artistas" o consulta. Álbuns e Músicas seguem como antes.
- **A busca que falha se repete sozinha uma vez,** e depois mostra "Tentar de novo". Vale em todo campo que busca discos, artistas ou músicas.
- **Em alta tem um disco por artista ou grupo,** abre no Brasil e diz de onde vem a contagem: a Apple Music nos países e o ListenBrainz no mundo. Um disco solo de quem está num grupo conta com os do grupo.
- **Descrição sem tradução não aparece.** O país e o tipo já estão na linha.
- **Três tamanhos de letra voltam ao guia:** 44px vira Display, 32px vira 28px e 17px vira Title.

## Como

- Os brasileiros vêm do Wikidata (nacionalidade ou país de origem, com o id do MusicBrainz), na ordem de quantas pessoas os ouviram no ListenBrainz. O Wikidata não conhece todos: `scripts/indice/brasileiros-a-mais.ts` guarda os que faltavam, achados no ranking do Brasil. `node scripts/gerar-indice.mjs --so-artistas` acrescenta só os artistas, sem refazer o ranking.
- Os acrescentados ficam depois dos mil primeiros, então a ordem dos resultados de antes não muda.
- O grupo de cada artista é o "membro de" do Wikidata. Nos países, ele entra no arquivo do dia; no mundo, a tela o consulta. Sem resposta, a lista separa só por artista.
- O Início mostra cinco álbuns do Brasil. A lista de artistas em alta saiu: ela só existia para o mundo.
- O arquivo dos países guarda a posição da Apple. Quem sai da lista deixa o número pular.

## Consequências

- O índice de busca vai de 687 para 883 KB (de 237 para 300 KB comprimido).
- Quem procura um homônimo pouco conhecido de um artista da lista dá um toque a mais.
- Artistas novos no índice sem recorte de rosto mostram a parte de cima da foto até `scripts/enquadrar-fotos.py` rodar de novo ([0081](0081-rosto-no-meio-da-foto.md)).
