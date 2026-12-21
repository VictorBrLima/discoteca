# 0025 — Listas e Minhas Músicas

20 dez 2026 · aceita

A F1-9b traz as coleções de faixas: o + ao lado de cada faixa, as Listas e Minhas Músicas. O mockup não desenha essas telas, e a especificação não dizia como chegar a elas nem onde as faixas com ♥ apareceriam na busca, que só tem as abas Artistas e Álbuns até a F1-15.

**Decisão:**

- **Um link no topo, com duas abas.** “Minhas Músicas” leva às abas Favoritas (`#/minhas-musicas`) e Listas (`#/listas`). Cada lista tem endereço próprio (`#/listas/<id>`). No celular, o link vira um ícone de nota musical ao lado da engrenagem.
- **As faixas com ♥ entram na busca na F1-15,** junto com a aba Músicas. Até lá, elas se acham em Minhas Músicas.
- **O + abre um menu com as listas.** Dá para marcar uma ou várias, e desmarcar tira a faixa da lista. “Nova lista” fica no fim e já põe a faixa na lista criada. O mesmo menu aparece nas faixas de Minhas Músicas.
- **Uma faixa entra uma vez só em cada lista,** e pode estar em várias. Vale a regra do ♥: a mesma gravação ou, sem gravação em comum, o mesmo título normalizado dentro do álbum.
- **Nome da lista:** de 1 a 60 caracteres, sem contar espaços nas pontas. Nomes repetidos são aceitos; nome vazio é recusado com mensagem.
- **Toda mudança tem Desfazer.** Apagar uma lista apaga também os itens dela, e Desfazer traz os dois de volta.
- **Copiar “Artista — Faixa”** existe em Minhas Músicas e em cada lista, uma faixa por linha, na ordem da tela.
- **Tocar numa faixa abre o álbum** na edição em que ela foi guardada, com a faixa destacada.
- **Dois campos novos, sem versão nova do banco,** porque nenhum é índice:
  - o item de lista guarda a `edicaoId`, para abrir a edição certa;
  - o retrato do álbum guarda a `data` do primeiro lançamento, além do ano, para pôr em ordem dois discos do mesmo ano.
- **Registros antigos sem a data** são ordenados pelo ano e ganham a data quando o álbum é aberto de novo.

**Descartado:**

- **Dois links no topo,** Minhas Músicas e Listas. O topo ainda vai receber Início, Biblioteca, Diário e a troca de tema.
- **Faixas com ♥ já na busca.** Pediria a aba Músicas antes da hora ou faixas misturadas aos álbuns.
- **Recusar nomes de lista repetidos.** Seria um erro a mais para quem cria a lista no meio da escuta, e não evita nenhuma perda.
