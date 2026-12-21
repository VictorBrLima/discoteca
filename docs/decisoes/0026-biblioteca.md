# 0026 — Biblioteca

21 dez 2026 · aceita

A F1-10 traz a tela Biblioteca e a fileira Quero ouvir do Início. O mockup só desenha a fileira, e as histórias 73, 74, 75 e 79 ainda falavam em Prioridade, Arquivado e marcadores, que saíram na [0013](0013-regras-que-mudaram-no-mockup.md).

**Decisão:**

- **A Biblioteca mostra e abre; não edita.** Cada disco mostra a situação, Sua nota e o ♥, e tocar nele abre o Álbum, onde se registra.
- **Entra todo disco com situação, ♥, Sua nota ou escuta,** inclusive os Abandonados, que aparecem com a marca própria.
- **Filtros:** uma situação de cada vez (Quero ouvir, Ouvindo, Ouvido ou Abandonado), e o ♥ combina com qualquer uma. O número em cada filtro diz quantos discos ele mostraria com o outro filtro como está.
- **Ordem:** última escuta (a inicial), nota, artista ou ano de lançamento. Sem escuta ou sem nota, o disco vai para o fim.
- **Filtros e ordem ficam no endereço,** para o Voltar do navegador devolver a tela como estava. A escolha entre grade e lista fica guardada em `configuracoes`; começa em grade.
- **Quero ouvir no Início:** discos e artistas juntos, os mexidos por último primeiro, seis à vista e um botão que mostra o resto. Um disco já ouvido não aparece. Os artistas têm as iniciais, porque a foto não é guardada.
- **Um link no topo.** No celular, vira um ícone ao lado do de Minhas Músicas.
- **Sem rede e sem versão nova do banco:** tudo sai dos retratos e dos campos que já existem.

**Descartado:**

- **Editar na lista,** como na tabela da Discografia. O disco sairia do filtro no meio da mudança, e o Álbum já faz isso.
- **Abandonados só no filtro próprio.** Era a regra dos arquivados, que não existem mais; a Biblioteca esconderia parte do que o usuário registrou.
- **Somar várias situações,** como os tipos na Discografia. Mais estados para ler, sem um uso claro.
