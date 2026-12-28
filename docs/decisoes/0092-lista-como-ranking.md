# 0092. Uma lista pode ser um ranking

28 dez 2026 · aceita · ajusta a tela da [0090](0090-listas-em-grade-e-edicao-na-hora.md)

A usuária testou as listas novas e pediu três mudanças: renomear num lápis ao lado do nome, Apagar lista em destaque no alto, à direita, e um botão para a lista virar ranking.

## Decisão

- **Ranking é um jeito de mostrar a mesma lista,** ligado e desligado por um botão na tela dela, nas de músicas e nas de discos. A ordem já é da pessoa: ligar não muda nada de lugar, e desligar não perde nada.
- **Ligado,** os lugares crescem, o primeiro vem na cor de destaque, a contagem diz "Ranking · 12 faixas" e Copiar leva os números. Publicada, a lista aparece como ranking também para os outros.
- **Um campo opcional, `ranking`, na própria lista.** Vai no backup e na sincronização como o resto dela: não há SQL nem versão nova do banco.
- **O lápis troca o nome pelo campo no mesmo lugar.** Apagar segue sem confirmação, porque tem Desfazer por dez segundos.

## Descartado

- **Ordenar pelas notas ao ligar:** desfaria a ordem que a pessoa montou.
- **Ranking como um terceiro tipo de lista:** obrigaria a escolher ao criar, e uma lista pronta não poderia virar ranking.
