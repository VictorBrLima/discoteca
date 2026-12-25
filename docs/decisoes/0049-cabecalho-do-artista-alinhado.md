# 0049. O cabeçalho do artista alinhado pelo LP

Data: 25/12/2026. Pedido do usuário, com a `/impeccable critique` do alinhamento.

## Decisão

- **O LP vai do topo do nome à base das notas.** Acima de 1000px, passa de 264 para 320px, e o bloco das notas encosta na base dele. O fio de Sua jornada termina na mesma linha.
- **As notas têm sempre uns 106px de altura:** em Você, Crítica e Público, a contagem de discos fica ao lado do nome, e não embaixo. Assim o LP serve com e sem as três barras.
- **Seguir e Quero conhecer têm a mesma largura** e, juntos, a altura das notas.
- **O nome se alinha pela letra, e não pela caixa:** sobe e recua 0,03em, no Artista e no Álbum.

## Limites

- Um nome que quebra em duas linhas, ou uma jornada com título longo, botão e aviso, passa da base do LP.
- Até 1000px, o LP continua com 200px (120 e 80 no celular): o texto quebra mais, e não há largura para um LP da altura dele.
