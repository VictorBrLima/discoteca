# 0083. Completar o artista dentro da Discoteca

28 dez 2026 · aceita · completa a [0063](0063-correcoes-da-comunidade.md) e a [0080](0080-discos-da-apple-para-quem-esta-vazio.md)

A página do Alberto Salgado ganhou os discos, mas segue sem foto, biografia e gênero, e nada dizia isso. A pessoa dona do projeto pediu um texto que diga o que falta e convide a preencher. Entre levar a pessoa às enciclopédias abertas e um formulário aqui, escolheu o formulário, com um adm conferindo; o convite no fim da página; e uma parte por vez.

## Decisão

- **O aceito preenche o vazio, e a fonte vence.** Quando o MusicBrainz, o Wikidata ou a Wikipedia passam a ter o dado, vale o deles. A Discoteca não fica com uma versão própria do que já existe, que foi o motivo de a 0063 recusar isso.
- **A data de um disco, só nos da loja.** Ali a data pode ser a de um relançamento, e a confirmada passa na frente. A dos discos do MusicBrainz continua se corrigindo lá.
- **A mesma fila e as mesmas regras da 0063:** link que prove, ninguém aprova o próprio envio, recusa com motivo, desfazer. Cada informação é uma sugestão, aceita ou recusada à parte.
- **Foto:** de quem a tirou, que declara e deixa usar, ou com licença livre, com a página que a mostra. O nome de quem fotografou aparece no fim da página. O app a diminui para 800 px e a grava de novo em JPEG, o que tira o lugar e a data que a câmera anota.
- **A foto fica numa tabela, e não no armazenamento de arquivos do Supabase.** Ali, uma foto à espera teria um endereço público, e o SQL não apaga arquivos. Na tabela, ela some junto da sugestão recusada, desfeita ou retirada.
- **O convite** só conta o que a página já leu: nenhum pedido a mais, e uma falha não vira falta. Uma data, uma origem ou um gênero a menos não bastam para ele aparecer.
- **Apagar a conta** apaga também a foto aceita que a pessoa tirou. O resto do que foi aceito fica, sem o nome.
- **O limite de sugestões à espera** subiu de 20 para 50, porque cada disco conta uma.

## Limites

- Não dá para cadastrar um disco que falta: isso continua no MusicBrainz.
- Com o primeiro disco cadastrado lá, os da loja saem da página, e as datas confirmadas aqui deixam de valer (0080).
- A declaração de autoria da foto não é conferida: quem reclamar pede a retirada, e um adm desfaz.
- A busca mostra as iniciais mesmo com uma foto da comunidade.
- Enquanto só a pessoa dona responde à fila, os envios dela esperam o primeiro adm.
