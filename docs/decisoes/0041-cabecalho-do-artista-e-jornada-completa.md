# 0041. O cabeçalho do artista e a faixa da jornada completa

Data: 24/12/2026

## Contexto

O usuário pediu três mudanças no cabeçalho do artista. Os botões ficavam soltos numa linha ao lado de "Sua média". "Quero ouvir este artista" se confundia com a situação Quero ouvir dos discos. E nada na página mudava quando a jornada terminava.

## Decisão

- **Botões em coluna:** ao lado de "Sua média", Seguir em cima e "Quero conhecer este artista" embaixo.
- **"Quero conhecer este artista":** o botão continua pondo o artista no Quero ouvir (história 72); muda só o nome. "Quero fazer uma jornada" ficou de fora, porque se confundiria com o "Começar jornada".
- **Faixa mostarda:** com a jornada do artista completa (sem disco da vez), a faixa do artista e a dos discos dele passam de cobalto a mostarda (`faixa-completa`, em `src/index.css`). Ela usa os mesmos nomes de token da faixa cobalto: texto em vinil (9,4:1), secundário em #3d3110 (6,5:1), foco em cobalto (4,05:1), sulcos em vinil e os que faltam em #7a5d12 (3,15:1). O botão marcado usa o fundo da faixa como cor do texto (`--faixa-fundo`), em vez de cobalto fixo.

## Consequências

- A mostarda, até aqui reservada ao que está ativo, ao ♥ e às notas, vira também o sinal de jornada completa nessa faixa.
- A página da trilha de gênero ficou de fora aqui; a [0044](0044-faixa-da-trilha-completa.md) a trouxe depois.
