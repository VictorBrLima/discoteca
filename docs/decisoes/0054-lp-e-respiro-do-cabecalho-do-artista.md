# 0054. O LP segue o texto em todas as larguras, e as notas respiram

Data: 25/12/2026. Pedido do usuário, testando no QA em janelas de uns 700 e 890px.

## Decisão

- **O LP vai do topo do nome à base das notas também em janelas médias**, e não só acima de 1000px ([0049](0049-cabecalho-do-artista-alinhado.md)): 336px na janela larga, 320 até 1000px e 298 até 760px. As duas colunas agora valem a partir de 690px.
- **Até 690px**, as notas continuam na linha de baixo, e o LP acompanha só o texto ao lado: 34% da janela, de 120 a 156px.
- **Com as três barras, até 880px**, os botões vão para baixo delas, e o LP cresce junto (356px; 324 até 760px).
- **Sua média respira:** 6px entre o rótulo, o número e a contagem, 12px em cima e embaixo, e os textos passam de 12 para 14px. O número tem 48px também no celular. As três barras têm a mesma altura do bloco, 126px.
- **Sua jornada também:** 4px entre as linhas. Em linha, o aviso do Spotify se alinha com o texto, e não com os sulcos.

## Limites

- Os tamanhos são fixos, para o LP não pular enquanto os textos chegam. Um nome em duas linhas passa da base dele; um artista sem descrição ou sem notas deixa um espaço antes dos botões, que ficam na base.
- No celular, uma descrição em duas linhas passa da base do LP: um LP maior quebraria os nomes compridos.
