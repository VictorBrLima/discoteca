# 0104. Em alta com Brasil e Mundo, de 1 a 10

28 dez 2026 · aceita · muda a [0032](0032-inicio-em-duas-colunas.md), a [0035](0035-novidades-e-em-alta-por-pais.md) e a [0098](0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md)

No Início, o Em alta no Brasil mostrava os números 3, 4, 7, 10 e 11. Era a posição na Apple Music, com os buracos dos discos que a Discoteca não achou e dos repetidos de um artista. A pessoa dona do projeto perguntou por que não estava na ordem e pediu os seis primeiros, a troca entre Brasil e Mundo e o escolhido em amarelo.

## Decidido

- **Os números vão de 1 em diante, sem pular,** no Início e nas Novidades. A ordem continua a do ranking; o arquivo do dia continua guardando a posição da Apple.
- **A frase dos países diz "que a Discoteca tem",** porque o 1 da lista pode não ser o 1 da Apple Music.
- **O Início mostra dez discos** (eram seis; a pessoa dona do projeto pediu o top 10 depois de ver o QA) e troca entre Brasil e Mundo na linha do título. Abre no Brasil.
- **O escolhido fica em mostarda nos dois temas,** com texto em vinil. A mostarda já marca o que está ativo; no tema claro, o contorno em ocre a separa do papel. Os chips das Novidades continuam em tinta, como os outros do app.

## Como

- `telas/novidades/useEmAlta.ts` serve às duas telas: o arquivo do dia nos países, o ListenBrainz no mundo, um disco por artista ou grupo.
- Num dia em que a Discoteca achar menos de dez dos 25 mais tocados no Brasil, a lista fica mais curta.
