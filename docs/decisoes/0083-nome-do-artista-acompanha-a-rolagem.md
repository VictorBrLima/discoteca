# 0083. O nome do artista acompanha a rolagem em Minhas Músicas

28 dez 2026 · aceita

Com muitas favoritas do mesmo artista, o nome dele saía da tela e só ficavam as faixas. O usuário pediu que o nome ficasse sempre no alto e mudasse conforme a rolagem.

## Decisão

- **O nome fica preso embaixo do topo** enquanto as faixas do artista passam. O do próximo artista o empurra para fora.
- **Até 1000px**, em que o nome fica em cima da lista, ele ganha o fundo da tela e um filete embaixo, e as faixas passam por trás.
- **No celular**, o nome sobe até a borda quando o topo some e desce quando ele volta.
- **O foco do teclado** não para atrás do nome.

A altura do topo passa a ser a variável `--topo`, no `src/index.css`; o Layout a zera quando o topo some. O que vier a ficar preso embaixo do topo usa essa variável.
