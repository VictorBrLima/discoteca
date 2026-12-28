# 0079. A lista de faixas volta a ter rolagem própria no computador

28 dez 2026 · aceita · muda em parte a [0074](0074-telas-do-dia-a-dia.md)

Num disco de 22 faixas, a lista inteira deixava um vazio grande embaixo de Sua escuta e empurrava Informações do disco para longe. O usuário viu no QA e pediu a rolagem de volta, com pelo menos dez faixas à vista e a lista acompanhando a coluna do lado.

## Decisão

- **Em duas colunas, a lista tem a altura da coluna de Sua escuta e Suas escutas**, e nunca menos de dez faixas e meia. Quando as escutas ou as resenhas crescem, ela cresce junto, até caber inteira.
- **Em uma coluna no computador (até 1180px)**, ficam dez faixas e meia à vista.
- **Até 12 faixas, a lista aparece inteira**, sem rolagem: rolar por uma ou duas não compensa.
- **No celular nada muda:** aparecem todas.
- O botão "Ver as 23 faixas" sai.

A 0074 tirou a rolagem porque a última linha cortada, que mostra que há mais, sumia conforme a altura dos títulos. Agora a altura mínima é medida nas próprias linhas, e o corte cai sempre no meio da 11ª. Quando é a coluna do lado que dá a altura, o corte pode cair em qualquer ponto, e a barra de rolagem e o total de faixas no título avisam que há mais.
