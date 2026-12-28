# 0108. Nomes em duas linhas nos cartões

28 dez 2026 · aceita · muda a [0103](0103-busca-com-pagina-de-resultados.md), em que o Melhor resultado tinha três linhas

Em Continue sua jornada, "O glorioso retorno de quem nunca esteve aqui" ocupava quatro linhas: o cartão ficava mais alto que o vizinho e o botão descia. A pessoa dona do projeto pediu no máximo duas linhas, com reticências, e o mesmo padrão em tudo.

## Decidido

- **O nome de um disco, artista, lista, jornada ou trilha ocupa até duas linhas,** com reticências no corte, em todo cartão, carrossel, grade e linha de lista, no celular e no computador. A linha de apoio (artista, ano, motivo) segue o mesmo limite.
- **Os cartões de Continue sua jornada têm a mesma altura,** com o botão no pé, mesmo quando um nome cabe numa linha e o outro ocupa duas.
- **O nome inteiro continua a um toque,** no alto da página que o cartão abre, e o leitor de tela o lê inteiro.
- **Ficam inteiros:** o título no alto de uma página; as faixas do álbum; e as telas em que o nome decide a resposta (conferir discos importados, marcar os já conhecidos, corrigir e completar dados).
- **"Agora vem…", depois de registrar, tem três linhas,** porque as duas palavras tomam parte da primeira.

## Como

- Em texto comum, `line-clamp-2`. Em cartaz, `cartaz-em-duas-linhas` (`src/index.css`), com entrelinha de 1,15: com a de 1, o corte levava o acento da primeira linha e deixava à vista o da terceira.
- O limite vai no próprio link, para o contorno de foco não ser cortado. Se o link tem área de toque para fora do texto, vai num `span` dentro dele.
