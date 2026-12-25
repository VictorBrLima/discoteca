# 0046. Os cabeçalhos de Artista e Álbum e os termos do Mockup e Ideias

Data: 25/12/2026. Vem dos apontamentos do usuário no artefato "Mockup e Ideias", com a crítica aprovada num cartão de decisão.

## Decisão

- **Foto do artista em destaque:** o LP passa de 200 para 264px, com os sulcos só na borda (6%) e sem o furo, que caía no rosto. O nome fica alinhado com o topo do disco.
- **Você, Crítica e Público juntos:** com ao menos um disco ouvido e avaliado, o bloco "Sua média" vira três barras. Crítica e público contam só os discos com escuta e Sua nota, para não influenciar antes ([0027](0027-critica-depois-da-escuta.md)), e cada linha diz de quantos discos veio. Sem disco assim, continua "Sua média" e nada é consultado.
- **Jornada em destaque:** no computador, os sulcos passam de 88 para 152px, com o texto embaixo. Até 1180px continuam em linha, com 56px.
- **Álbum:** capa de 300px; o ♥ e a situação sobem para a linha do Voltar (no celular, ficam embaixo do título). A situação vira um botão com o mesmo menu da Discografia. Um título com mais de 24 letras usa o display compacto.
- **Termos:** "Marcar situação" no lugar do aviso "Sem situação" na faixa; "Registrar escuta" no lugar de "Terminei"; "Seguindo" com o artista seguido; "Quero conhecer", sem "este artista"; "Artista solo" no lugar de "Pessoa"; "Link do Spotify colado por você. Trocar · Remover".
- **Descrição em português:** vem do Wikidata, e não mais da desambiguação do MusicBrainz, que é em inglês. Sem descrição em português, a linha some.

## Descartado

- **Dropdown para trocar entre as médias:** esconde a comparação, que é o que interessa.
- **♥ e situação no artista:** com Seguir e Quero conhecer, seriam quatro formas de dizer a mesma coisa.

## Consequências

- O público do artista custa um pedido por disco ao MusicBrainz. Eles usam o cache da aba Crítica e a prioridade baixa da fila; até chegarem, a linha diz "Buscando…".

*(O LP passou a 320px, alinhado ao texto, na [0049](0049-cabecalho-do-artista-alinhado.md).)*
