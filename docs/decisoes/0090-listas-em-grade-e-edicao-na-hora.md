# 0090. Listas em grade de capas, que abrem na edição

28 dez 2026 · aceita · muda em parte a [0025](0025-listas-e-minhas-musicas.md) e a [0065](0065-perfil-publico-listas-de-discos-e-quem-ve.md)

A aba Listas era uma relação de nomes, e criar uma lista deixava a pessoa no mesmo lugar, com uma lista vazia. Para pôr uma música era preciso sair dali e achar o disco dela.

## Decisão

- **Uma grade de capas só,** com listas de músicas e de discos juntas e um filtro quando há dos dois tipos. O visual foi escolhido pela usuária entre três opções.
- **Um botão só, "Nova lista",** que pede o nome e o que vai nela. O tipo não muda depois, como já era.
- **Criada, a lista abre na edição,** com o painel de adicionar aberto: ao lado da lista no computador, uma folha no celular. Também escolha da usuária, entre duas opções. Voltar à lista ou recarregar não abre o painel de novo.
- **Pôr sem sair da lista.** Músicas: pela busca (que também entende o nome do disco, [0078](0078-busca-pelo-nome-do-disco.md)), pelas favoritas ou pelas faixas de um disco da Biblioteca. Discos: da Biblioteca ou, agora, qualquer um pela busca. O mesmo botão põe e tira, e por isso não há aviso com Desfazer no painel.
- **A ordem das músicas é da pessoa.** Arrastar pela alça ou, com um toque nela ou pelo teclado, Subir, Descer, Levar ao começo e Levar ao fim. Vale também para os discos, no lugar das setas.
- **A ordem é a hora de inclusão, trocada entre as faixas.** O servidor já entrega as listas publicadas por essa hora, e o Spotify já a segue: não há campo novo, nem SQL, nem versão nova do banco.

## Limites

- Uma música da busca pede a edição e o disco à fonte quando eles não estão guardados: até uns dois segundos, com o botão esperando.
- O painel não busca por artista; o nome do disco ou da música com o artista funciona.
- Mudar a ordem em dois aparelhos sem conexão pode misturar as duas ordens, porque cada faixa sincroniza sozinha.

## Descartado

- **Cartões como os das Trilhas e fileiras de capas:** mostram menos listas por tela.
- **Busca e lista na mesma coluna:** no celular, as sugestões empurrariam a lista para baixo.
- **Um campo de posição em cada faixa:** pediria mudar as funções do servidor que publicam as listas.
