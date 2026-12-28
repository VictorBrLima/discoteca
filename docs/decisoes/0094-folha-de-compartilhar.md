# 0094. A folha de compartilhar, com três modelos

28 dez 2026 · aceita · muda em parte a [0062](0062-imagem-para-compartilhar.md)

A usuária pediu uma folha como a do Spotify ao compartilhar pelo celular, pensando no aplicativo.

## Decisão

- **O aplicativo é, por ora, o que se instala pelo site.** Escolha da usuária entre isso, um app de loja só no Android e um nas duas lojas. Sem custo e sem loja; em troca, um site não abre os Stories nem o Status do WhatsApp direto: "Enviar para…" abre o Compartilhar do aparelho, e a pessoa escolhe ali.
- **Três modelos que deslizam: Capa, Nota e Resenha.** Também escolha da usuária, entre três desenhos. Só aparece o que o disco tem; a folha abre na Nota, sem ela na Resenha, e sem as duas mostra só a Capa. Os modelos substituem as caixas "Mostrar minha nota" e "Mostrar minha resenha".
- **A imagem passa a 1080 × 1920,** a altura dos Stories e do Status. A capa de 500px aparece logo, e a de 1200px a troca quando chega.
- **Quatro fundos:** a cor da capa, a mesma em degradê, o cobalto e o preto. A cor é a que mais aparece na capa, escurecida até o texto creme ter pelo menos 5:1. Uma capa em preto e branco fica com um cinza quente.
- **Tudo continua no aparelho,** como na 0062, e o link vai junto da imagem.

- **Há sempre um jeito de enviar.** Com a imagem, onde o navegador deixa. O Firefox do Android só manda texto, e ali o botão é "Enviar link…". O navegador de dentro de outros apps não manda nada, e ali, como em parte dos computadores, o botão é "Link no WhatsApp"; a imagem se baixa.

## Limites

- Com nota e resenha, a resenha sai com a nota.
- O disco que vem da Apple usa a capa com as iniciais: a loja só deixa mostrar a dela junto do selo ([0080](0080-discos-da-apple-para-quem-esta-vazio.md)).
- Num app de loja, a mesma folha ganharia Stories, WhatsApp e Status como botões.

## Descartado

- **A fileira de pessoas do Spotify:** a Discoteca não tem mensagens entre pessoas.
- **Um cartão só, como o do Spotify,** e **o cartaz de antes com botões de nota e resenha.**
