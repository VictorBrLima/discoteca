# 0110. Os discos do artista no Registrar escuta

28 dez 2026 · aceita · completa a [0093](0093-navegacao-no-celular.md) e a [0103](0103-busca-com-pagina-de-resultados.md)

O Registrar escuta procurava só pelo nome do disco: "Gorillaz" trazia o disco com esse nome, e não os outros da banda. A pessoa dona do projeto pediu os discos do artista também ali, como na busca principal.

## Decidido

- **O nome inteiro de um artista traz todos os discos originais dele,** na ordem de lançamento, sem o limite de oito que vale para os achados pelo nome.
- **O começo do nome** (três letras ou mais) traz os que a Discoteca já conhece, depois dos discos conhecidos que respondem ao texto pelo próprio nome e antes dos de fora. A discografia inteira só se pede com o nome inteiro e depois da pausa na digitação, para não gastar um pedido a cada letra.
- **Um disco conhecido com o nome igual ao texto vem primeiro,** mesmo sendo de outro artista: ali se procura um disco, e "Blue" pode ser o da Joni Mitchell.
- **Os conhecidos aparecem na hora, e os outros entram quando chegam,** cada um no lugar da sua data. É uma exceção à regra de nada mudar de lugar (história 6): a ordem de lançamento vale mais, e um toque errado não registra nada, porque o diálogo seguinte tem Trocar disco. Descartado: esconder os conhecidos até a lista estar completa.
- **O artista que a Discoteca não conhece** só se procura fora depois da resposta dos discos. O mais comum é escrever o disco, e a procura não pode atrasá-lo. Um conhecido de nome só parecido não a dispensa.

## Limites aceitos

- Sem internet, só aparecem os discos salvos que respondem pelo nome.
- Entre artistas de fora com o mesmo nome, vale o primeiro da resposta.
- EPs, coletâneas e discos ao vivo do artista seguem fora da lista, como na estante da busca.
