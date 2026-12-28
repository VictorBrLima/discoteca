# 0106. O Em alta continua quando o MusicBrainz não responde

28 dez 2026 · aceita · muda a [0035](0035-novidades-e-em-alta-por-pais.md)

O Em alta por país parou no dia 25 de dezembro. Nos dias 26 e 27, o MusicBrainz recusou os pedidos feitos do GitHub, e a geração jogava fora o dia inteiro depois de cinco falhas seguidas. Ela também procurava todos os discos de novo a cada dia, inclusive os que já tinha achado na véspera.

## Decidido

- **Os discos do arquivo publicado são reaproveitados.** Só vai ao MusicBrainz o que está no ranking e não está no arquivo, inclusive o que ele não tinha da última vez. A posição é sempre a do dia.
- **O que não respondeu é tentado de novo.** A geração volta ao que faltou até duas vezes, com cinco minutos de pausa, e grava o que já tem a cada passada. O arquivo guarda em `faltam` quantos ficaram sem resposta.
- **Há mais dois horários no dia,** às 10h e às 14h de Brasília, além das 6h. Se o arquivo de hoje já está completo, eles não consultam nada.
- **Uma lista curta demais não substitui a anterior.** Se um país incompleto ficaria com menos de seis artistas e tinha mais antes, ele mantém a lista publicada. O mesmo vale para um país cujo ranking a Apple não entregou.
- **A data nunca promete mais do que há.** Com um país na lista anterior, a data do arquivo é a anterior, para todos os países.

## Consequências

- Os horários novos só valem depois da promoção para o `main`, porque o GitHub lê os horários do branch principal. O reaproveitamento e as novas tentativas dentro da geração valem assim que chegam ao `qa`, de onde o script roda.
- Enquanto um país fica com a lista anterior, os discos novos achados para ele não são guardados; a geração seguinte os procura de novo.
- Um disco ligado ao álbum errado continua assim enquanto estiver no ranking. Para refazer tudo, apague o arquivo local e gere de novo; no site, o disco se corrige quando sai da lista.
