# Discoteca — Fase 1: jornada por artista e biblioteca

Especificação da Fase 1, derivada de [especificacao.md](especificacao.md) e das decisões tomadas no `/grill-me` de 6 dez 2026. Problema, Solução e Roteiro descrevem o produto inteiro; o restante do documento vale só para a Fase 1. Decisões fechadas ficam em [decisoes/](decisoes/); o que ainda está aberto vira issue no GitHub com a etiqueta `pendência`.

## Problema

Quem gosta de música de verdade não tem um lugar para conhecer uma obra com método e guardar o que viveu com ela. O Spotify mistura remasters, edições de luxo, coletâneas e singles na mesma página, fora de ordem, e não guarda o que você achou de cada disco. Musicboard e Letterboxd registram notas, mas não conduzem a escuta: não dizem qual é o próximo disco nem quanto falta, mostram a nota da crítica antes de você formar a sua e não ensinam nada sobre o disco (por que ele importa, o que acontecia na época, como foi gravado). Notas, listas e descobertas ficam espalhadas em vários apps.

O protótipo `discoteca.html` provou a ideia da jornada, mas é um arquivo único, sem testes, com os dados presos ao localStorage de um navegador e sem endereço para abrir no dia a dia.

## Solução

A Discoteca é o hub de quem gosta de música: um lugar para percorrer a obra de um artista ou a história de um gênero na ordem em que aconteceu, avaliar cada disco, entender o contexto de cada obra e guardar tudo o que marcou.

- **Jornada:** discografia em ordem de lançamento original, um disco por vez, com progresso e próximo disco.
- **Conhecimento:** ao registrar a escuta, o contexto da época e o estudo do disco; ao completar um artista, o estudo da carreira.
- **Opinião própria primeiro:** a crítica fica oculta até você marcar o disco como ouvido. Dá para revelar disco a disco ou mandar mostrar sempre, nas configurações.
- **Biblioteca:** status de cada disco (Quero ouvir, Ouvindo, Ouvido) e marcadores (Prioridade, Abandonado, Arquivado, Favorito), em capas ou em lista, com filtros.
- **Perfil e analytics:** artistas, discos e gêneros favoritos, e sua história em números.
- **Novidades:** em alta, lançamentos e próximos lançamentos, globais, por país e dos artistas que você segue, com avisos.
- **Comunidade interna:** compartilhar resenhas e listas com outras pessoas dentro da Discoteca. A conta é opcional: o app funciona sem ela, e quem criar uma depois leva os dados locais junto.
- **Spotify:** um toque abre o disco certo, desde a Fase 1. Playlists sincronizadas só no fim, se o Spotify liberar o uso amplo.

A Fase 1 entrega a base desse hub: busca, jornada por artista, página do álbum, registro com crítica revelada depois da escuta, contexto e estudo do disco, biblioteca, diário e backup. São 14 issues, com um marco publicado e usável ao final da issue 9.

## Roteiro

Uma fase por funcionalidade, para publicar, usar e ajustar antes de seguir. Cada fase passa pelo mesmo ciclo da Fase 1 (`/grill-me`, especificação, revisão, tickets).

| Fase | Entrega | Por que nesta posição |
| --- | --- | --- |
| 1 | Hub pessoal: busca, jornada, álbum, registro, crítica revelada, contexto e estudo do disco, biblioteca, diário e backup | Base de todas as outras |
| 2 | Perfil: artistas, discos e gêneros favoritos; resumo do que ouviu e do que quer ouvir | Usa os dados que a Fase 1 começa a juntar |
| 3 | Analytics: discos por mês, distribuição de notas, décadas, gêneros, tempo ouvido, retrospectiva anual | Precisa de alguns meses de dados |
| 4 | Artista a fundo: Participações, Prêmios da carreira, Estudo do artista, ranking da discografia e ramificações ao completar | Aprofunda a página do artista |
| 5 | Trilhas de gênero: jornada pela história de um gênero | Reaproveita a jornada por artista |
| 6 | Novidades: seguir artistas; Em alta, Lançamentos e Por vir, globais, por país e dos artistas seguidos; recomendações | Precisa de “seguir artista” |
| 7 | App instalável e avisos: PWA, uso offline, notificação de lançamentos | Avisos dependem do app instalável e das Novidades |
| 8 | Conta e sincronização: conta simples e opcional; dados locais sobem sem perda e passam a valer em vários aparelhos | Primeiro servidor do projeto |
| 9 | Comunidade: compartilhar resenhas e listas dentro do app, seguir pessoas, feed | Depende da conta |
| 10 | Spotify conectado: login, envio de ♥ às Músicas Curtidas, playlists sincronizadas | Por último e condicional: em Modo de Desenvolvimento o Spotify aceita no máximo 5 usuários, e a cota ampliada exige empresa com CNPJ, serviço lançado e 250 mil usuários ativos por mês |

## Histórias de usuário

**Busca**

1. Como ouvinte, quero buscar artistas, álbuns e músicas num só campo, para chegar a qualquer coisa a partir da tela inicial.
2. Como ouvinte, quero ver resultados desde a primeira letra digitada, sem aviso de mínimo de letras nem espera visível, para a busca parecer instantânea.
3. Como ouvinte, quero que a busca tolere erros de digitação e acentos, para achar “Beyonce” digitando sem acento.
4. Como ouvinte, quero alternar entre as abas Artistas, Álbuns e Músicas no menu da busca, com Artistas aberta por padrão.
5. Como ouvinte, quero que os artistas, álbuns e músicas que já fazem parte da minha história (jornadas, escutas, ♥, buscas anteriores) apareçam primeiro, para reencontrá-los rápido.
6. Como ouvinte, quero que a lista se complete com mais resultados enquanto olho, sem que os itens já mostrados pulem de lugar.
7. Como ouvinte, quero que a busca continue funcionando com os resultados locais quando o MusicBrainz estiver ocupado ou fora.
8. Como ouvinte, quero ver nos resultados de artista a foto ou as iniciais, o nome, o país e o tipo (banda, pessoa) e a desambiguação, para escolher o artista certo entre homônimos.
9. Como ouvinte, quero ver nos resultados de álbum a capa, o nome, o ano e o artista, só de discos oficiais, para não me perder em singles e coletâneas.
10. Como ouvinte, quero ver cada música uma vez só, com o subtítulo “álbum original • artista” e a capa desse álbum, para saber de onde ela vem.
11. Como ouvinte, quero que as versões originais das músicas venham antes de qualquer outra e que, entre elas, as mais ouvidas venham primeiro.
12. Como ouvinte, quero que versões ao vivo, remixes, demos e regravações de outros artistas não poluam os resultados de músicas.
13. Como ouvinte, quero que clicar numa música abra o álbum original com a faixa destacada e visível, pronta para o ♥.
14. Como ouvinte, quero que clicar num álbum abra a página do álbum, com atalho para o artista e a jornada valendo se eu já tiver uma.
15. Como ouvinte, quero que Enter abra o primeiro resultado da aba ativa.

**Artista**

16. Como ouvinte, quero que a página do artista tenha um cabeçalho com foto, nome, minha nota média e o progresso da jornada, visível em todas as abas, para saber onde estou.
17. Como ouvinte, quero que a aba Jornada seja a principal da página do artista, para que o método de escuta seja o centro do app.
18. Como ouvinte que nunca abriu um artista, quero cair na Visão geral com um botão “Começar jornada”, para entender quem ele é antes de começar.
19. Como ouvinte que já tem jornada com um artista, quero cair direto na aba Jornada com o próximo disco no topo, para continuar sem procurar.
20. Como ouvinte, quero ver na Visão geral a ficha do artista (origem, início, integrantes atuais e antigos, gêneros) e a bio, para ter contexto.
21. Como ouvinte, quero ver a discografia como linha do tempo com capas e selos de tipo, para enxergar a carreira inteira.
22. Como ouvinte, quero que a discografia mostre só discos oficiais por padrão, para não me perder em singles e coletâneas.
23. Como ouvinte, quero ligar filtros para ver EPs, singles, ao vivo, coletâneas, trilhas, remixes e demos, para explorar quando quiser.
24. Como ouvinte, quero que remasters e reedições apareçam dentro do disco original e nunca como entradas separadas na linha do tempo, para a ordem cronológica não se perder.
25. Como ouvinte, quero ver uma capa gerada (gradiente com iniciais) quando o disco não tiver capa, para a linha do tempo não ficar com buracos.

**Jornada**

26. Como ouvinte, quero escolher o modo Essencial (só estúdio), Completo (estúdio, EPs e ao vivo) ou Arqueólogo (tudo), para ajustar a jornada ao meu interesse.
27. Como ouvinte, quero trocar de modo a qualquer momento sem perder o que já ouvi, para aumentar ou reduzir a jornada no meio do caminho.
28. Como ouvinte, quero ver o progresso como “ouvidos do modo ÷ total do modo”, para saber quanto falta.
29. Como ouvinte, quero que o próximo disco seja sempre o mais antigo ainda não ouvido do modo, para seguir a ordem de lançamento.
30. Como ouvinte, quero ver as Primeiras impressões (faixas e álbum mais ouvidos do artista) acima da jornada, para provar o estilo antes de encarar a discografia.
31. Como ouvinte, quero que as Primeiras impressões simplesmente não apareçam quando não houver dados, sem mensagem de erro, para a tela não ficar poluída.
32. Como ouvinte, quero que as Primeiras impressões funcionem sem eu criar conta nem colar chave em lugar nenhum.

**Álbum**

33. Como ouvinte, quero abrir o álbum e ver capa, data original, tipo e lista de faixas da edição original, para ouvir o disco como foi lançado.
34. Como ouvinte, quero um botão que abra o álbum certo no Spotify, nunca uma busca, para começar a ouvir com um toque.
35. Como ouvinte, quero ver as edições do disco (Original, Remaster, Edição especial) num seletor que troca o link do Spotify e as faixas, para escolher a versão que vou ouvir.
36. Como ouvinte, quero ser avisado quando o MusicBrainz não tiver link do Spotify e poder colar o link manualmente, para não ficar sem ouvir.
37. Como ouvinte, quero que o link colado tenha prioridade sobre o do MusicBrainz, para corrigir links errados.
38. Como ouvinte, quero marcar com ♥ as faixas que mais gostei, para guardá-las.
39. Como ouvinte, quero que o ♥ dado numa faixa continue valendo quando troco de edição, para não perder favoritas por causa de um remaster.
40. Como ouvinte, quero usar o + ao lado de uma faixa para colocá-la em uma lista existente ou criar uma lista na hora.
41. Como ouvinte, quero que uma faixa possa estar em várias listas.
42. Como ouvinte, quero dar ao álbum, na própria página dele, um status e marcadores (ver Biblioteca), para organizar sem sair do disco.

**Registro**

43. Como ouvinte, quero marcar um disco como ouvido, para registrar a escuta.
44. Como ouvinte, quero registrar que ouvi ontem ou na semana passada, para não perder escutas que esqueci de marcar.
45. Como ouvinte, quero dar nota de 0 a 5 estrelas em meias estrelas, para expressar minha opinião com precisão.
46. Como ouvinte, quero que 0 estrelas seja uma nota válida, diferente de “sem nota”, para registrar que detestei.
47. Como ouvinte, quero poder registrar uma escuta sem nota, para avaliar depois.
48. Como ouvinte, quero escrever uma resenha curta do disco.
49. Como ouvinte, quero ver um aviso com “Desfazer” por alguns segundos depois de marcar ouvido, dar ♥ ou nota, para corrigir um toque errado.
50. Como ouvinte, quero que, ao registrar uma escuta, o álbum passe a Ouvido e saia de Quero ouvir e Ouvindo.
51. Como ouvinte, quero que nada seja marcado automaticamente, para que o registro reflita só o que eu fiz.

**Crítica, contexto e estudo**

52. Como ouvinte, quero que a nota da crítica, os prêmios e o estudo fiquem escondidos até eu marcar o disco como ouvido, para não ser influenciado.
53. Como ouvinte, quero revelar a crítica de um disco específico antes de ouvi-lo, com um toque, quando eu decidir.
54. Como ouvinte, quero uma configuração para sempre mostrar a crítica, para quem não quer esperar.
55. Como ouvinte, quero que, ao registrar a escuta, apareça um bloco “Na época” com o primeiro parágrafo de contexto da Wikipedia, o ano, a formação da banda e o que mudou desde o disco anterior, para entender o momento do disco.
56. Como ouvinte, quero um link do bloco “Na época” para o estudo completo do disco.
57. Como ouvinte, quero ver a média da crítica convertida em estrelas ao lado da minha nota, para comparar na mesma escala.
58. Como ouvinte, quero ver cada fonte da crítica com a nota no formato original (8/10, A−, 92%), para saber de onde veio a média.
59. Como ouvinte, quero ver “sem notas da crítica” quando não houver dados, para não achar que é um erro.
60. Como ouvinte, quero ver os prêmios e indicações do disco depois de ouvi-lo.
61. Como ouvinte, quero ler um estudo do disco depois de ouvi-lo, organizado em contexto, gravação, recepção e legado.
62. Como ouvinte, quero que o estudo venha da Wikipedia em português e, se não houver, da inglesa com um aviso “em inglês”.
63. Como ouvinte, quero que trechos do artigo que não se encaixem nas quatro partes apareçam em “Mais”, para não perder conteúdo.

**Ouvindo agora**

64. Como ouvinte, quero uma tela focada no disco atual, com capa, faixas grandes e ♥, para usar enquanto ouço.
65. Como ouvinte, quero o link do Spotify na tela Ouvindo agora.
66. Como ouvinte, quero um botão “Terminei” que abra a nota e a resenha, para fechar o ritual do disco.
67. Como ouvinte, quero que a tela não apague enquanto o Ouvindo agora estiver aberto, quando o navegador permitir.

**Biblioteca**

68. Como ouvinte, quero dar a um álbum o status Quero ouvir ou Ouvindo, para organizar o que vem pela frente.
69. Como ouvinte, quero que o status Ouvido venha das minhas escutas, sem marcar duas vezes, para biblioteca e diário nunca divergirem.
70. Como ouvinte, quero combinar os marcadores Prioridade, Abandonado, Arquivado e Favorito num mesmo álbum.
71. Como ouvinte, quero que Arquivado tire o álbum da Biblioteca e do Início sem apagar nada, e que um filtro mostre os arquivados.
72. Como ouvinte, quero marcar um artista como Quero ouvir.
73. Como ouvinte, quero uma tela Biblioteca com todos os álbuns que têm status, marcador ou escuta, em grade de capas ou em lista.
74. Como ouvinte, quero filtrar a Biblioteca por status e por marcador, vendo quantos álbuns há em cada filtro.
75. Como ouvinte, quero ordenar a Biblioteca por última escuta, nota, artista ou ano de lançamento.

**Coleção**

76. Como ouvinte, quero ver em Minhas Músicas todas as faixas com ♥, agrupadas por artista e em ordem cronológica.
77. Como ouvinte, quero copiar Minhas Músicas como texto “Artista — Faixa”, para colar onde quiser.
78. Como ouvinte, quero ver minhas listas de faixas, criar, renomear e apagar listas e remover faixas delas.
79. Como ouvinte, quero ver no Início os álbuns Quero ouvir (os com Prioridade primeiro) e os artistas Quero ouvir, numa fileira de capas.
80. Como ouvinte, quero ver no Início o próximo disco de cada jornada em andamento, para continuar de onde parei.

**Diário e backup**

81. Como ouvinte, quero ver minhas escutas por data, da mais recente para a mais antiga, com capa, nota e trecho da resenha.
82. Como ouvinte, quero filtrar o diário por ano.
83. Como ouvinte, quero ver a distribuição das minhas notas no ano.
84. Como ouvinte, quero exportar todos os meus dados em JSON, para ter backup.
85. Como ouvinte, quero importar um backup, sabendo que ele substitui tudo, com confirmação antes.
86. Como ouvinte, quero que o app baixe um backup automático do estado atual antes de importar, para não perder nada por engano.

**Uso e qualidade**

87. Como ouvinte, quero que o app funcione em português do Brasil em todos os textos.
88. Como ouvinte, quero que discografias já carregadas abram rápido na segunda vez, sem esperar a rede.
89. Como ouvinte, quero mensagens claras quando estiver sem internet, quando uma API estiver fora ou quando o limite de requisições for atingido.
90. Como ouvinte, quero navegar pelo teclado e que as capas tenham texto alternativo.
91. Como ouvinte, quero copiar o endereço de um artista ou álbum e abri-lo depois direto na mesma tela.
92. Como dono do app, quero testar cada entrega em um ambiente QA antes de ela chegar ao endereço que uso no dia a dia.
93. Como dono do app, quero que os dados do QA nunca se misturem com os meus dados reais.

## Decisões de implementação

**Escopo e entrega**

- A Fase 1 tem 14 issues, listadas também em [setup-inicial.md](setup-inicial.md). Ordem: 1 base do app; 2 cliente do MusicBrainz; 3 regras de domínio; 4 índice de busca; 5 busca (artistas, álbuns e músicas); 6 página do artista; 7 banco local (escutas, status e marcadores); 8 jornada; 9 página do álbum; 10 biblioteca; 11 você × crítica, prêmios e revelação; 12 estudo do disco e bloco “Na época”; 13 ouvindo agora; 14 diário e backup.
- Marco usável ao fim da issue 9: publicado em produção e usado de verdade antes das issues 10 a 14.

**Ambientes e publicação**

- Três ambientes: Dev (servidor local), QA e PRD, os dois últimos no GitHub Pages do repositório público `VictorBrLima/discoteca`.
- PRD é publicado a partir do branch `main` na raiz do site; QA a partir do branch `qa`, na subpasta `/qa/`. Um único workflow do GitHub Actions gera os dois builds e publica juntos.
- Pull requests de cada issue vão para `qa`. Depois do merge, o usuário testa no QA. A promoção `qa → main` é decisão do usuário.
- QA e PRD compartilham a mesma origem, portanto o nome do banco IndexedDB muda por ambiente (`discoteca-qa` e `discoteca`). O QA mostra uma faixa “QA” no topo.
- Rotas com `#` (hash routing), porque o GitHub Pages não serve rotas de aplicação de página única; URLs continuam compartilháveis.
- Sem protótipos HTML por tela: a aprovação visual acontece no QA.

**Camadas**

- As telas pedem dados a hooks; os hooks usam os clientes de `src/api` (remoto) e `src/db` (dados do usuário); regras puras ficam em `src/dominio`.
- **Cliente das APIs.** Toda chamada externa passa por ele. Fila única com no máximo 1 requisição por segundo ao MusicBrainz, `User-Agent` identificando o app, nova tentativa em 503. Cache persistente no IndexedDB, numa tabela separada dos dados do usuário, com validade por tipo: busca 1 dia; discografia 7 dias; edições e faixas 30 dias; Wikipedia e Wikidata 30 dias. O TanStack Query cuida só dos estados de carregando e erro em memória.
- **Fontes:** MusicBrainz (busca, discografia, edições, faixas, integrantes, links do Spotify), Cover Art Archive (capas), Wikidata (notas da crítica e prêmios), Wikipedia (bio, estudo e bloco “Na época”), ListenBrainz (Primeiras impressões e popularidade de músicas na busca, sem chave; rankings gerais para o índice de busca). O Last.fm não entra na Fase 1.

**Busca** (ver [decisoes/0007](decisoes/0007-busca-em-duas-camadas.md))

- O MusicBrainz sozinho não sustenta uma busca fluida: medido em 6 dez 2026, cada busca levou de 0,5 s a 1,2 s e metade das tentativas voltou “servidor ocupado” (503), além do limite de 1 req/s. Por isso a busca tem duas camadas.
- **Camada instantânea (local):** desde a primeira letra, sem mínimo de caracteres. Fontes: um índice embutido com cerca de 1000 artistas, 1000 álbuns e 1000 músicas mais ouvidos (gerado por script do repositório a partir dos rankings do ListenBrainz, atualizado de tempos em tempos, estimado em 150–300 KB, guardado no navegador após o primeiro download) e os dados do próprio usuário (artistas das jornadas, discos ouvidos, faixas com ♥, buscas anteriores). Comparação tolerante a erros de digitação e acentos.
- **Camada completa (MusicBrainz):** consultada após uma pausa curta na digitação (cerca de 0,2 s), apenas para a aba ativa e apenas para o texto mais recente: buscas antigas são descartadas da fila, não apenas ignoradas. Trocar de aba consulta aquele tipo; o resultado fica no cache. Os resultados remotos entram abaixo dos locais, sem deslocar itens já mostrados, com linhas de esqueleto enquanto chegam.
- **Abas:** Artistas (padrão) | Álbuns | Músicas. Enter abre o primeiro resultado da aba ativa.
- **Artistas:** foto ou iniciais, nome, país • tipo, desambiguação. Ordem: itens do usuário, depois relevância do texto, depois popularidade.
- **Álbuns:** capa, nome, ano • artista; só discos oficiais (estúdio, EP, ao vivo). Ordem: itens do usuário, relevância, popularidade. Clicar abre a página do álbum.
- **Músicas:** uma linha por música (gravações repetidas agrupadas): nome, subtítulo “álbum original • artista” e capa do álbum original. Álbum original = álbum de estúdio mais antigo em que a música aparece; sem álbum de estúdio, o lançamento mais antigo. Versões ao vivo, remix, demo e regravações de outros artistas ficam escondidas. Ordem: originais primeiro e, entre elas, as mais ouvidas pela popularidade do ListenBrainz (uma consulta em lote para a lista inteira). Clicar abre o álbum original com a faixa destacada e rolada até ficar visível.
- O selo de faixa explícita não entra: o MusicBrainz não fornece esse dado.

**Regras de domínio** (migradas do protótipo, com testes)

- Tipo de lançamento: a classificação do protótipo (`kindOf`) em estúdio, EP, single, ao vivo, coletânea, trilha, remix, demo e outros. Tipos secundários do MusicBrainz têm precedência sobre o primário.
- Original × reedição: a heurística do protótipo (`reissueTag`) é migrada **sem mudança**, com testes que travam o comportamento atual. Correções entram depois, uma por caso real, cada uma com um fixture. A primeira já está identificada como pendência (ver Notas).
- Modos da jornada: Essencial = estúdio; Completo = estúdio + EP + ao vivo; Arqueólogo = todos os tipos.
- Progresso = discos do modo com escuta ÷ total de discos do modo. Próximo disco = o mais antigo do modo sem escuta.
- Link do Spotify: normalizado pela regra do protótipo (`cleanSpotify`), que aceita `open.spotify.com/album/…` (com ou sem `intl-xx`) e `spotify:album:…`. Prioridade: link colado pelo usuário, depois o da edição original no MusicBrainz, depois o de outra edição (com aviso). Nunca busca.
- Nota da crítica: convertida para 0–100 pela regra do protótipo (`normScore`), arredondada para a dezena mais próxima e dividida por 20, resultando em meias estrelas.

**Dados do usuário** (Dexie)

- Identificadores são os IDs do MusicBrainz:
  - **escuta** de um disco: pertence ao álbum (release group);
  - **♥** de uma faixa: pertence à gravação (recording) da edição original, guardando também o álbum de onde foi dado;
  - **edição preferida** de um álbum: aponta para a edição (release).
- Tabela `escutas`: cada escuta é um registro próprio com álbum, data (pode ser retroativa), nota opcional e resenha opcional. A nota atual de um álbum é a da escuta mais recente. Re-escutas, que ficam para depois, já cabem neste modelo.
- Nota: de 0 a 5 em meias estrelas (11 valores). Zero é nota válida; “sem nota” é a ausência de nota.
- Outras tabelas: jornadas (artista, modo, início), favoritas (♥), listas e itens de lista (só faixas), biblioteca (status e marcadores por álbum), artistas Quero ouvir, links do Spotify colados, configurações.
- Status e marcadores (ver [decisoes/0009](decisoes/0009-status-e-marcadores.md)):
  - **status**, um por álbum: Quero ouvir ou Ouvindo, guardados; Ouvido é calculado: um álbum com pelo menos uma escuta é Ouvido, e esse status vence o guardado. Apagar a última escuta devolve o status guardado;
  - **marcadores**, combináveis: Prioridade, Abandonado, Arquivado, Favorito. Favorito de álbum é diferente do ♥ de faixa;
  - um álbum entra na Biblioteca quando tem status, marcador ou escuta. “Na biblioteca” não existe como status, porque com streaming não há “ter o disco”.
- Desfazer: marcar ouvido, ♥ e nota mostram um aviso com “Desfazer” por alguns segundos.
- Backup: exporta em JSON todos os dados do usuário, com número de versão do formato, sem o cache. Importar substitui tudo, depois de confirmação e de baixar automaticamente um backup do estado atual.
- Começa do zero: não há importação dos dados do protótipo.

**Opinião primeiro** (ver [decisoes/0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md))

- Crítica, prêmios e estudo do disco ficam ocultos até o álbum ser Ouvido. Há duas saídas: o botão “Revelar crítica” na página do álbum, que vale só para aquele disco e fica guardado, e a configuração “Sempre mostrar a crítica”.
- Ao registrar uma escuta (com nota ou sem), aparece a revelação: você × crítica, prêmios e o bloco “Na época”, com link para o estudo completo.
- Bloco “Na época”: primeiro parágrafo da seção de contexto do artigo da Wikipedia (o mesmo usado no estudo), ano de lançamento, formação na data do disco (relações de integrante do MusicBrainz, com datas) e o que mudou desde o disco anterior do artista (anos de intervalo, quem entrou e quem saiu). Cada parte some sem erro se faltar o dado.

**Telas**

- **Início:** busca com menu de resultados em abas (ver Busca); continuar de onde parei (próximo disco de cada jornada); Quero ouvir como fileira de capas, com Prioridade primeiro.
- **Artista:** cabeçalho fixo (foto, nome, nota média, progresso) e três abas, nesta ordem: Jornada (em destaque), Discografia e Visão geral. A aba aberta ao entrar depende de haver jornada (histórias 18 e 19).
- **Álbum:** capa, data original, tipo, seletor de edição, botão do Spotify, ouvido com data, nota, resenha, status e marcadores, faixas com ♥ e +. Depois de ouvido (ou revelado): você × crítica, prêmios, “Na época” e estudo.
- **Biblioteca:** álbuns em grade de capas ou lista; filtros por status (Quero ouvir, Ouvindo, Ouvido) e por marcador, com contagem; ordenação por última escuta, nota, artista ou ano. Arquivados só aparecem no filtro próprio.
- **Ouvindo agora:** capa, faixas grandes com ♥, link do Spotify, “Terminei” (abre nota e resenha), tela acesa via Wake Lock quando suportado. Sem tocador nem controle do Spotify.
- **Minhas Músicas:** faixas com ♥ por artista, em ordem cronológica; copiar lista.
- **Listas:** só listas de faixas; criar, renomear, apagar, remover item; ordem de inclusão.
- **Diário:** escutas por data, filtro por ano, distribuição das 11 notas no ano.
- **Configurações:** exportar e importar backup; “Sempre mostrar a crítica”.

**Visual**

- Mistura de referências: o Musicboard inspira as páginas de artista e álbum; o Letterboxd inspira o Início, o Diário e a forma de avaliar (estrelas grandes, resenha curta). Inspiração de estrutura e sensação, sem copiar marca nem cores.
- A direção é registrada pelo `/impeccable` num documento de design antes da issue 5 (primeira tela); o visual do protótipo deixa de ser a base. Cada tela nova passa pelo `/impeccable critique`.

## Decisões de teste

- Um bom teste descreve o que o usuário vê e faz, não como o código está organizado. Refatorar não deve quebrar testes.
- Testes nunca vão à rede: as respostas das APIs ficam gravadas em `tests/fixtures` e são servidas pelo MSW.
- Três pontos de teste, nesta ordem de preferência:
  1. **Telas** (principal): o app renderizado com Testing Library, com MSW servindo fixtures e um IndexedDB falso. Cobre buscar (resultado local imediato, resultado remoto sem deslocar os locais, troca de aba, busca com o MusicBrainz fora), abrir discografia, marcar ouvido, dar nota, desfazer, ver o próximo disco, crítica oculta e revelada (por disco e pela configuração), filtros e contagens da Biblioteca, importar e exportar.
  2. **Regras de domínio**: funções puras testadas por entrada e saída (status calculado a partir das escutas, formação na data do disco e mudanças desde o anterior, ordenação e agrupamento dos resultados de busca, escolha do álbum original de uma música, comparação tolerante do índice local, tipo de lançamento, original × reedição, progresso, próximo disco, conversão de nota da crítica, normalização do link do Spotify). Cada correção na regra de reedição ganha um fixture real.
  3. **Cliente das APIs**: fila de 1 req/s com descarte de buscas antigas, validade do cache, `User-Agent` e nova tentativa em 503, com relógio falso para não esperar de verdade.
- Playwright só para um ou dois fluxos completos antes de publicar em PRD (buscar artista → começar jornada → marcar ouvido → ver próximo disco).
- Ainda não há testes no repositório; a issue 1 cria a configuração e o primeiro teste de tela.
- Os testes rodam em cada pull request pelo GitHub Actions; TypeScript em modo estrito, sem `any`.

## Fora do escopo

Ficam para as fases do Roteiro: Perfil (Fase 2); Analytics e retrospectiva anual (Fase 3); abas Participações, Prêmios da carreira e Estudo do artista, ranking da discografia, playlist “Melhores de” e ramificações ao completar um artista (Fase 4); trilhas de gênero (Fase 5); seguir artistas, Em alta, Lançamentos, Por vir e Recomendações (Fase 6); app instalável (PWA), funcionamento offline completo e avisos (Fase 7); conta e sincronização entre aparelhos (Fase 8); comunidade, feed e compartilhamento de resenhas e listas (Fase 9); login do Spotify, curtir no Spotify, criar e atualizar playlists (Fase 10).

Sem fase definida: marcadores personalizados; status de artista além de Quero ouvir; fila ordenável do Quero ouvir; nota por faixa e aba Álbum › Faixas; listas de álbuns, reordenação e comentário por item; re-escutas na interface; exportação CSV e importação do AOTY; busca nas resenhas; cores da capa; atalhos de teclado; cartão para compartilhar; Last.fm; importação dos dados do protótipo.

## Notas

- **Pendência: regra original × reedição.** Muitos discos anteriores ao streaming só têm link do Spotify numa edição digital lançada anos depois (no MusicBrainz, o *OK Computer* tem link só nas edições de 2016 e 2017). A regra atual marca essas edições como “Reedição” por data, e o app avisaria que o link aponta para uma reedição quando provavelmente é o mesmo disco. O levantamento dos 1000 álbuns mais ouvidos do ListenBrainz ([decisoes/0006](decisoes/0006-levantamento-links-do-spotify.md)) mostrou que isso afeta 21,7% deles (37% do top 100); só 3,1% não têm link nenhum. A correção é a issue [#2](https://github.com/VictorBrLima/discoteca/issues/2) (`pendência`), a resolver antes da issue 3.
- **Gestão:** esta especificação é o documento de referência; decisões fechadas viram notas curtas em `docs/decisoes/`; pendências e entregas viram issues no GitHub (etiquetas `pendência` e `fase-1`), as entregas criadas pelo `/to-tickets`.
- **Próximos passos do roteiro:** `/egm:egm-review docs/fase-1.md` e, depois, `/to-tickets`.
