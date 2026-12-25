# 0045. A menor nota é meia estrela

Data: 25/12/2026. Muda a escala da [0003](0003-escutas-e-ids-do-musicbrainz.md), que ia de 0 a 5.

## Decisão

- **De 0,5 a 5, em meias estrelas:** dez valores. O botão "Dar 0" sai do Álbum e da Discografia. Ele ficava ao lado de "Sem nota" e as duas opções mostravam as mesmas cinco estrelas vazias.
- **Tirar a nota:** tocar de novo na nota marcada, "Tirar nota" (que só aparece quando há nota), Delete, ou a seta para baixo a partir de 0,5. Home dá 0,5.
- **O 0 já dado fica:** nenhum dado é convertido. Ele aparece, conta na média, entra e sai no backup, e a escuta que o tem pode ser editada sem trocar a nota. Não dá para escolher 0 de novo.
- **Gráficos de notas:** dez colunas. A do 0 só aparece no período que tiver uma nota antiga com ele.

## Descartado

- **Virar 0,5 ou "sem nota":** mudaria a opinião e a média da pessoa sem ela pedir.
