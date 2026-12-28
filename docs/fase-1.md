# Discoteca — Fase 1: jornada por artista e biblioteca

6 dez 2026 · em revisão

Especificação da Fase 1, derivada de [especificacao.md](especificacao.md) e das decisões tomadas numa sessão de perguntas e respostas sobre o plano (`/grill-me`) em 6 dez 2026. **Onde os dois documentos divergem, valem este documento e as notas de [decisoes/](decisoes/)**; a `especificacao.md` fica como registro da visão original. Problema, Solução e Roteiro descrevem o produto inteiro; o restante do documento vale só para a Fase 1. O que ainda está aberto vira issue no GitHub com a etiqueta `pendência`. Neste documento, “F1-n” é a posição de uma entrega na lista da Fase 1, e “#n” é sempre o número de uma issue no GitHub.

## Problema

Quem leva música a sério não tem onde conhecer uma obra com método e guardar o que viveu com ela. O Spotify mistura remasters, edições de luxo, coletâneas e singles na mesma página, fora de ordem, e não guarda o que você achou de cada disco. O Musicboard registra notas, mas não conduz a escuta: não diz qual é o próximo disco nem quanto falta, mostra a média dos outros ouvintes antes de você formar a sua opinião e não ensina nada sobre o disco (por que ele importa, o que acontecia na época, como foi gravado). O Letterboxd, que serve de modelo de diário, é só de filmes. Notas, listas e descobertas ficam espalhadas em vários apps.

O protótipo `discoteca.html` é um primeiro esboço da jornada: simples e, na forma, quase uma cópia do Letterboxd. Serviu para enxergar a ideia, mas não é desenvolvido o bastante para entendê-la no uso. Além disso, é um arquivo único, sem testes, com os dados presos ao localStorage de um navegador e sem endereço para abrir no dia a dia.

## Solução

A Discoteca é o hub de quem gosta de música: um lugar para percorrer a obra de um artista ou a história de um gênero na ordem em que aconteceu, avaliar cada disco, entender o contexto de cada obra e guardar tudo o que marcou.

- **Jornada:** discografia em ordem de lançamento original, um disco por vez, com progresso e próximo disco.
- **Conhecimento:** ao registrar a escuta, o contexto da época e o estudo do disco; ao completar um artista, o estudo da carreira.
- **Opinião própria primeiro:** a crítica (notas da crítica, prêmios, estudo e bloco “Na época” de cada disco) fica oculta até você marcar o disco como ouvido. Dá para revelar disco a disco, com uma confirmação, ou mandar mostrar sempre, nas configurações. A bio do artista fica numa aba própria, Biografia, que só abre quando você escolhe ([0013](decisoes/0013-regras-que-mudaram-no-mockup.md)).
- **Biblioteca:** a situação de cada disco (Quero ouvir, Ouvindo, Ouvido, Abandonado) e o ♥ do álbum, em capas ou em lista, com filtros.
- **Perfil e analytics:** artistas, discos e gêneros favoritos, e sua história em números.
- **Novidades:** Em alta, Lançamentos e Por vir, globais, por país e dos artistas que você segue, com avisos.
- **Comunidade interna:** compartilhar resenhas e listas com outras pessoas dentro da Discoteca. A partir da Fase 8 a conta é obrigatória para guardar ([0060](decisoes/0060-catalogo-aberto-sem-conta.md)), e quem já usava leva os dados locais junto; publicar na comunidade continua opcional ([0018](decisoes/0018-conta-obrigatoria-na-fase-8.md)).
- **Spotify:** um toque abre o disco certo, desde a Fase 1. Playlists sincronizadas só na Fase 10, se o Spotify liberar o uso amplo.

## Roteiro

Uma área do produto por fase, para publicar, usar e ajustar antes de seguir. Cada fase passa pelo mesmo ciclo da Fase 1 (`/grill-me`, especificação, revisão, tickets).

| Fase | Entrega | Por que nesta posição |
| --- | --- | --- |
| 1 | Hub pessoal: busca, jornada, álbum, registro, crítica revelada, contexto e estudo do disco, biblioteca, Minhas Músicas e listas, Ouvindo agora, diário e backup | Base de todas as outras |
| 2 | Perfil: artistas, discos e gêneros favoritos; resumo do que ouviu e do que quer ouvir | Usa os dados que a Fase 1 começa a juntar |
| 3 | Analytics: discos por mês, distribuição de notas, décadas, gêneros, tempo ouvido, retrospectiva anual | Precisa de alguns meses de dados |
| 4 | Artista a fundo: Participações, Prêmios da carreira, Estudo do artista, Ranking da discografia e Ramificações ao completar | Aprofunda a página do artista |
| 5 | Trilhas de gênero: jornada pela história de um gênero | Reaproveita a jornada por artista |
| 6 | Novidades: seguir artistas; Em alta, Lançamentos e Por vir, globais, por país e dos artistas seguidos; recomendações (a F1-16 adianta Em alta na semana, os lançamentos dos seus artistas e uma versão simples das recomendações, [0032](decisoes/0032-inicio-em-duas-colunas.md)) | Começa por “seguir artista”, que é a base dos lançamentos dos seus artistas; vem antes dos avisos da Fase 7 |
| 7 | App instalável e avisos: PWA, uso offline, notificação de lançamentos | Avisos dependem do app instalável e das Novidades |
| 8 | Conta e sincronização: conta obrigatória; os dados locais sobem sem perda e passam a valer no app e no site; boas-vindas depois do cadastro, com "Disco por disco" como última página ([0032](decisoes/0032-inicio-em-duas-colunas.md)) | Primeiro servidor do projeto ([0018](decisoes/0018-conta-obrigatoria-na-fase-8.md)) |
| 9 | Comunidade: compartilhar resenhas e listas dentro do app, seguir pessoas, feed (a timeline, no alto da coluna do Início, com página própria) | Depende da conta |
| 10 | Spotify conectado: login, envio de ♥ às Músicas Curtidas, playlists sincronizadas | Por último e condicional: em Modo de Desenvolvimento o Spotify aceita no máximo 5 usuários; a cota ampliada, pelas regras divulgadas em 2025, exige empresa registrada, serviço lançado e 250 mil usuários ativos por mês ([0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md)) |

## Objetivos da Fase 1

A Fase 1 entrega a base do hub em 16 entregas, de F1-1 a F1-16 (lista em [Decisões de implementação](#decisões-de-implementação)).

- **Marco usável ao fim da F1-9a (página do álbum ([0024](decisoes/0024-pagina-do-album.md))):** publicado em PRD e usado de verdade antes das entregas F1-10 a F1-15; a F1-9b (Listas e Minhas Músicas) não faz parte do marco. A aba Músicas da busca é a F1-15. Está pronto quando, no PRD, dá para buscar um artista, começar a jornada, abrir o próximo disco no Spotify, marcar como ouvido com nota, ver o próximo disco, exportar um backup e reabrir o app no dia seguinte com tudo lá.
- **Fim da Fase 1:** as histórias abaixo atendidas, testes passando no GitHub Actions e uma semana de uso real em PRD.
- **Não objetivos:** tudo o que está em [Fora do escopo](#fora-do-escopo).

## Fora do escopo

Ficam para as fases do Roteiro: Perfil (Fase 2); Analytics e retrospectiva anual (Fase 3); abas Participações, Prêmios da carreira e Estudo do artista, ranking da discografia, playlist “Melhores de” e ramificações ao completar um artista (Fase 4); trilhas de gênero (Fase 5); seguir artistas, Por vir, Em alta e Lançamentos por país, Talvez você goste e Saia da caixa (Fase 6; Em alta na semana, os lançamentos dos seus artistas e uma versão simples das recomendações entram na F1-16); app instalável (PWA), funcionamento offline completo e avisos (Fase 7); conta e sincronização entre aparelhos (Fase 8); comunidade, feed e compartilhamento de resenhas e listas (Fase 9); login do Spotify, curtir no Spotify, criar e atualizar playlists (Fase 10).

Sem fase definida: marcadores personalizados; status de artista além de Quero ouvir; fila ordenável do Quero ouvir; aba Álbum › Faixas; listas de álbuns, reordenação e comentário por item; re-escutas na interface; exportação CSV e importação do AOTY (a do Rate Your Music e do Last.fm é a [0066](decisoes/0066-trazer-as-notas-de-outros-sites.md)); busca nas resenhas; cores da capa; atalhos de teclado; cartão para compartilhar; Last.fm; importação dos dados do protótipo.

## Histórias de usuário

### Busca

1. Como ouvinte, quero buscar artistas, álbuns e músicas num só campo, para chegar a qualquer coisa a partir da tela inicial.
2. Como ouvinte, quero ver resultados desde a primeira letra digitada, sem aviso de mínimo de letras: os resultados locais aparecem em até 100 ms após cada tecla, para a busca parecer instantânea.
3. Como ouvinte, quero que a busca tolere erros de digitação e acentos, para achar “Beyoncé” digitando “Beyonce” ou “Beyonse”. Nos resultados do MusicBrainz, vale a tolerância da busca dele.
4. Como ouvinte, quero ver uma lista só, com artistas, discos, músicas, trilhas, jornadas, listas e pessoas, o mais importante para o que escrevi primeiro ([0102](decisoes/0102-busca-com-pagina-de-resultados.md)).
5. Como ouvinte, quero que os artistas, álbuns e músicas que já fazem parte da minha história (jornadas, escutas, ♥, buscas anteriores) apareçam primeiro, para reencontrá-los rápido.
6. Como ouvinte, quero que os resultados do MusicBrainz entrem abaixo dos que já estão na tela, sem que os itens já mostrados pulem de lugar.
7. Como ouvinte, quero que a busca continue funcionando com os resultados locais quando o MusicBrainz estiver ocupado ou fora.
8. Como ouvinte, quero ver nos resultados de artista a foto ou as iniciais, o nome, o país e o tipo (banda, pessoa) e a desambiguação, para escolher o artista certo entre homônimos.
9. Como ouvinte, quero ver nos resultados de álbum a capa, o nome, o ano e o artista, só de discos originais (ver história 22), para não me perder em singles, coletâneas e reedições.
10. Como ouvinte, quero ver cada música uma vez só, com o subtítulo “álbum original • artista” e a capa desse álbum, para saber de onde ela vem.
11. Como ouvinte, quero que as versões originais das músicas venham primeiro, das mais ouvidas para as menos ouvidas, e que regravações do próprio artista (como as “Taylor's Version”) venham depois.
12. Como ouvinte, quero que versões ao vivo, remixes, demos e regravações de outros artistas fiquem escondidas nos resultados de músicas.
13. Como ouvinte, quero que clicar numa música abra o álbum original com a faixa destacada e visível, pronta para o ♥.
14. Como ouvinte, quero que clicar num álbum abra a página do álbum, com atalho para o artista, e que uma escuta registrada ali conte na minha jornada com esse artista, se eu tiver uma.
15. Como ouvinte, quero que Enter abra uma página com tudo sobre o que escrevi, com um filtro para cada tipo ([0102](decisoes/0102-busca-com-pagina-de-resultados.md)).

### Artista

16. Como ouvinte, quero que a página do artista tenha um cabeçalho com foto, nome, minha nota média e o progresso da jornada, visível em todas as abas, para saber onde estou.
17. Como ouvinte, quero que a página do artista tenha as abas Visão geral, Discografia, Jornada e Biografia, nesta ordem, e abra na Visão geral, com a minha jornada sempre à vista no cabeçalho, para que o método de escuta seja o centro do app ([0017](decisoes/0017-pagina-do-artista.md)).
18. Como ouvinte que ainda não tem jornada com um artista, quero cair na Visão geral com um botão “Começar jornada”, para entender quem ele é antes de começar.
19. Como ouvinte que já tem jornada com um artista, quero ver na Visão geral o disco da vez, na faixa e marcado na grade, para continuar sem procurar ([0017](decisoes/0017-pagina-do-artista.md), [0053](decisoes/0053-ajustes-finais-da-critica-de-design.md)).
20. Como ouvinte, quero ver na Visão geral a ficha do artista (origem, início, integrantes atuais e antigos, gêneros), para ter contexto, e a bio completa numa aba Biografia, que só abre quando eu escolho, por costumar trazer opinião e prêmios ([0017](decisoes/0017-pagina-do-artista.md)).
21. Como ouvinte, quero ver a discografia em ordem de lançamento, com capa, tipo e ano de cada disco, para enxergar a carreira inteira ([0017](decisoes/0017-pagina-do-artista.md)).
22. Como ouvinte, quero que a discografia mostre por padrão só os discos originais (o primeiro lançamento de cada álbum de estúdio, sem versões deluxe, ao vivo ou remaster), para não me perder em singles, coletâneas e reedições.
23. Como ouvinte, quero ligar filtros para ver EPs, singles, ao vivo, coletâneas, trilhas, remixes e demos, para explorar quando quiser.
24. Como ouvinte, quero que remasters e reedições apareçam dentro do disco original e nunca como entradas separadas na discografia, para a ordem cronológica não se perder.
25. Como ouvinte, quero ver uma capa gerada (gradiente com iniciais) quando o disco não tiver capa, para a discografia não ficar com buracos.

### Jornada

26. Como ouvinte, quero escolher o modo Essencial (só estúdio), Completo (estúdio, EPs e singles) ou Arqueólogo (também ao vivo, remixes e demos; decisão [0040](decisoes/0040-modos-da-jornada.md)), para ajustar a jornada ao meu interesse.
27. Como ouvinte, quero trocar de modo a qualquer momento sem perder o que já ouvi, para aumentar ou reduzir a jornada no meio do caminho.
28. Como ouvinte, quero ver o progresso como “ouvidos do modo ÷ total do modo”, para saber quanto falta.
29. Como ouvinte, quero que o próximo disco seja sempre o mais antigo ainda não ouvido do modo, pulando os que estão na situação Abandonado, para seguir a ordem de lançamento. Os pulados continuam contando no total do modo.
30. Como ouvinte, quero ver as Primeiras impressões (faixas e álbum mais ouvidos do artista) na aba Jornada, até o primeiro disco ouvido ([0021](decisoes/0021-jornada-na-f1-8.md), [0052](decisoes/0052-artista-album-e-jornada-sem-repeticao.md)), para provar o estilo antes de encarar a discografia. Quando o ListenBrainz pede um token para as faixas, aparece só o álbum ([0022](decisoes/0022-faixas-populares-pedem-token.md)).
31. Como ouvinte, quero que as Primeiras impressões não apareçam quando não houver dados, sem mensagem de erro, para a tela não ficar poluída.
32. Como ouvinte, quero que as Primeiras impressões funcionem sem eu criar conta nem colar chave em lugar nenhum.

Parar a jornada, sem história própria, está na [0021](decisoes/0021-jornada-na-f1-8.md).

### Álbum

33. Como ouvinte, quero abrir o álbum e ver capa, data original, tipo e lista de faixas da edição original, para ouvir o disco como foi lançado.
34. Como ouvinte, quero um botão que abra no Spotify a edição escolhida no seletor (por padrão, a original), nunca uma busca, para começar a ouvir com um toque.
35. Como ouvinte, quero ver as edições do disco (Original, Remaster, Edição especial) num seletor que troca o link do Spotify e as faixas, e que lembre a edição escolhida da próxima vez, para escolher a versão que vou ouvir.
36. Como ouvinte, quero saber quando o link do Spotify vem de uma edição diferente da original, sem aviso quando for o mesmo disco relançado em digital ([0020](decisoes/0020-original-e-reedicao.md)), e poder colar o link manualmente quando o MusicBrainz não tiver nenhum, para não ficar sem ouvir.
37. Como ouvinte, quero que o link colado tenha prioridade sobre o do MusicBrainz, para corrigir links errados.
38. Como ouvinte, quero marcar com ♥ as faixas que mais gostei, para guardá-las.
39. Como ouvinte, quero que o ♥ dado numa faixa continue valendo quando troco de edição, para não perder favoritas por causa de um remaster.
40. Como ouvinte, quero usar o + ao lado de uma faixa para colocá-la em uma lista existente ou criar uma lista na hora.
41. Como ouvinte, quero que uma faixa possa estar em várias listas.
42. Como ouvinte, quero dar ao álbum, na própria página dele, uma situação e o ♥ (ver Biblioteca), para organizar sem sair do disco.

### Registro

43. Como ouvinte, quero marcar um disco como ouvido, para registrar a escuta, e registrar de novo quando ouvir outra vez (reescuta) ([0019](decisoes/0019-registro-na-f1-7.md)).
44. Como ouvinte, quero registrar que ouvi ontem ou na semana passada, para não perder escutas que esqueci de marcar.
45. Como ouvinte, quero dar nota de 0,5 a 5 estrelas em meias estrelas ([0045](decisoes/0045-nota-minima-de-meia-estrela.md)): Sua nota, a opinião de agora, e uma nota a cada escuta ([0019](decisoes/0019-registro-na-f1-7.md)).
46. Como ouvinte, quero que 0 estrelas seja uma nota válida, diferente de “sem nota”, para registrar que detestei.
47. Como ouvinte, quero poder registrar uma escuta sem nota, para avaliar depois.
48. Como ouvinte, quero escrever uma resenha do disco, sem limite de tamanho, em cada escuta ([0058](decisoes/0058-resenha-sem-limite-explorar-e-volta-do-login.md)).
49. Como ouvinte, quero ver um aviso com “Desfazer” por alguns segundos depois de marcar ouvido, dar ♥ ou nota, para corrigir um toque errado.
50. Como ouvinte, quero que, ao registrar uma escuta, o álbum apareça como Ouvido no lugar de Quero ouvir, Ouvindo ou Abandonado, e que a situação anterior volte se eu apagar a última escuta.
51. Como ouvinte, quero que nenhuma escuta, nota ou ♥ seja registrada sem uma ação minha, e que dar nota ou ♥ não marque o disco como ouvido, para que o registro reflita só o que eu fiz.

### Crítica, contexto e estudo

52. Como ouvinte, quero que a crítica de um disco (notas da crítica, prêmios, estudo e bloco “Na época”) fique escondida até eu marcar o disco como ouvido, para não ser influenciado.
53. Como ouvinte, quero revelar a crítica de um disco específico antes de ouvi-lo, confirmando num pop-up, quando eu decidir.
54. Como ouvinte, quero uma configuração para sempre mostrar a crítica de todos os discos, para não precisar esperar a escuta.
55. Como ouvinte, quero que, ao registrar a escuta (ou ao revelar a crítica), apareça um bloco “Na época” com o primeiro parágrafo de contexto da Wikipedia, o ano, a formação (quando for banda) e o que mudou desde o disco anterior, para entender o momento do disco.
56. Como ouvinte, quero um link do bloco “Na época” para o estudo completo do disco.
57. Como ouvinte, quero ver a média da crítica convertida em estrelas, com a nota do público, ao lado da minha nota, para comparar na mesma escala ([0027](decisoes/0027-critica-depois-da-escuta.md)).
58. Como ouvinte, quero ver cada fonte da crítica com a nota no formato original (8/10, A−, 92%), para saber de onde veio a média.
59. Como ouvinte, quero ver “sem notas da crítica” quando não houver dados, para não achar que é um erro.
60. Como ouvinte, quero ver os prêmios e indicações do disco depois de ouvi-lo.
61. Como ouvinte, quero ler um estudo do disco depois de ouvi-lo, organizado em contexto, gravação, recepção e legado, mostrado como texto, sem executar nada do artigo.
62. Como ouvinte, quero que o estudo venha da Wikipedia em português e, se não houver, da inglesa com um aviso “em inglês”.
63. Como ouvinte, quero que trechos do artigo que não se encaixem nas quatro partes apareçam em “Mais”, para não perder conteúdo.

### Ouvindo agora

64. Como ouvinte, quero uma tela focada no disco atual, com capa, faixas grandes e ♥, para usar enquanto ouço. (Pela [0047](decisoes/0047-nota-e-anotacao-da-faixa.md), com Sua nota e, em cada faixa, nota e anotação.)
65. Como ouvinte, quero o link do Spotify na tela Ouvindo agora.
66. Como ouvinte, quero um botão “Registrar escuta” que abra a nota e a resenha, para registrar a escuta assim que o disco acabar.
67. Como ouvinte, quero que a tela não apague enquanto o Ouvindo agora estiver aberto, quando o navegador permitir.

### Biblioteca

68. Como ouvinte, quero dar a um álbum a situação Quero ouvir, Ouvindo ou Abandonado, para organizar o que vem pela frente e o que deixei no meio ([0019](decisoes/0019-registro-na-f1-7.md)).
69. Como ouvinte, quero que a situação Ouvido venha das minhas escutas, sem marcar duas vezes, para biblioteca e diário nunca divergirem.
70. Como ouvinte, quero marcar um álbum com ♥, para guardar os favoritos, separado do ♥ das faixas ([0019](decisoes/0019-registro-na-f1-7.md)).
71. Como ouvinte, quero que a situação Abandonado e o ♥ convivam com as escutas, sem apagar nada do que registrei ([0019](decisoes/0019-registro-na-f1-7.md)).
72. Como ouvinte, quero marcar um artista como Quero ouvir.
73. Como ouvinte, quero uma tela Biblioteca com todos os álbuns que têm situação, ♥, Sua nota ou escuta, em grade de capas ou em lista ([0026](decisoes/0026-biblioteca.md)).
74. Como ouvinte, quero filtrar a Biblioteca por situação e por ♥, vendo quantos álbuns há em cada filtro.
75. Como ouvinte, quero ordenar a Biblioteca por última escuta, nota, artista ou ano de lançamento.

### Coleção

76. Como ouvinte, quero ver em Minhas Músicas todas as faixas com ♥, agrupadas por artista e em ordem cronológica.
77. Como ouvinte, quero copiar Minhas Músicas como texto “Artista — Faixa”, para colar onde quiser.
78. Como ouvinte, quero ver minhas listas de faixas, criar, renomear e apagar listas e remover faixas delas.

### Início

79. Como ouvinte, quero ver no Início os álbuns e os artistas Quero ouvir, os mexidos por último primeiro, numa fileira de capas ([0026](decisoes/0026-biblioteca.md)).
80. Como ouvinte, quero ver no Início o próximo disco de cada jornada em andamento, para continuar de onde parei.
94. Como ouvinte, quero ver no Início as minhas últimas resenhas, a mais nova primeiro, com o caminho para o Diário ([0032](decisoes/0032-inicio-em-duas-colunas.md)).
95. Como ouvinte, quero registrar uma escuta a partir do Início, achando o disco pelo nome, sem sair dele.
96. Como ouvinte, quero ver discos de artistas parecidos com os que ouvi e avaliei bem, com o motivo de cada um.
97. Como ouvinte, quero ver os álbuns e os artistas mais ouvidos da semana.
98. Como ouvinte, quero ver os álbuns lançados nos últimos quatro meses pelos artistas que ouvi ou sigo numa jornada.

### Diário e backup

81. Como ouvinte, quero ver minhas escutas por data, da mais recente para a mais antiga, com capa, nota e trecho da resenha, e poder editar ou apagar cada uma, para dar a nota depois ou corrigir um registro.
82. Como ouvinte, quero filtrar o diário por ano.
83. Como ouvinte, quero ver a distribuição das minhas notas no ano.
84. Como ouvinte, quero exportar todos os meus dados em JSON a qualquer momento, desde o primeiro registro, para ter backup, e que o app peça ao navegador para não apagar meus dados e me lembre de exportar de tempos em tempos.
85. Como ouvinte, quero importar um backup, sabendo que ele substitui todos os meus dados (o cache não entra), com confirmação antes e sem apagar nada se o arquivo for inválido.
86. Como ouvinte, quero que o app baixe um backup automático do estado atual antes de importar, para não perder nada por engano.

### Uso e qualidade

87. Como ouvinte, quero que o app funcione em português do Brasil em todos os textos.
88. Como ouvinte, quero que discografias já carregadas abram sem esperar a rede enquanto o cache estiver válido (7 dias), para não depender do MusicBrainz a cada visita.
89. Como ouvinte, quero mensagens claras quando estiver sem internet, quando uma API estiver fora ou quando o limite de requisições for atingido.
90. Como ouvinte, quero navegar pelo teclado e que as capas tenham texto alternativo.
91. Como ouvinte, quero copiar o endereço de um artista ou álbum e abri-lo depois direto na mesma tela.
92. Como dono do app, quero testar cada entrega em um ambiente QA antes de ela chegar ao endereço que uso no dia a dia.
93. Como dono do app, quero que os dados do QA nunca se misturem com os meus dados reais.

## Alternativas consideradas

| Decisão | Alternativa descartada | Motivo | Registro |
| --- | --- | --- | --- |
| Site estático no GitHub Pages, repositório público | GitHub Pro para Pages privado; serviço externo de previews | Custo; mais uma conta para manter | [0001](decisoes/0001-ambientes-e-github-pages.md) |
| Rotas com `#` (trocada pela [0061](decisoes/0061-enderecos-sem-hash-e-previa.md)) | `404.html` que redireciona para o app | Mais frágil | [0002](decisoes/0002-rotas-com-hash.md) |
| Dados só no navegador até a Fase 8 | Servidor próprio desde a Fase 1 | O app continua estático e gratuito; o primeiro servidor só se justifica com conta e sincronização | Roteiro; [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md); [0018](decisoes/0018-conta-obrigatoria-na-fase-8.md) |
| Cada escuta é um registro próprio | Campos ouvido, nota e resenha por álbum, como no protótipo | Não sustenta diário por data, data retroativa nem re-escutas sem migração | [0003](decisoes/0003-escutas-e-ids-do-musicbrainz.md) |
| Cache das APIs persistente no IndexedDB | Cache só em memória, como no protótipo | Com 1 req/s, cada recarga refaria todas as consultas | [0004](decisoes/0004-cache-persistente.md) |
| ListenBrainz para Primeiras impressões e popularidade | Last.fm | O Last.fm exige chave de API; o ListenBrainz não exige, e já usa IDs do MusicBrainz. As faixas mais ouvidas às vezes pedem um token ([0022](decisoes/0022-faixas-populares-pedem-token.md)) | [0005](decisoes/0005-listenbrainz-no-lugar-do-lastfm.md) |
| Busca em duas camadas (local e MusicBrainz) | Mínimo de 3 letras com espera; buscar os três tipos a cada pausa | Pouco fluido; cerca de 3 s de fila | [0007](decisoes/0007-busca-em-duas-camadas.md) |
| Conta obrigatória a partir da Fase 8; comunidade opcional | Conta opcional, com o app funcionando também sem ela | Dois caminhos de dados em cada tela, e os recursos do site (contagens, Em alta, ranking) fora do alcance de quem não tem conta | [0018](decisoes/0018-conta-obrigatoria-na-fase-8.md), que substitui a [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) neste ponto |
| Spotify conectado só na Fase 10 | Playlists do Spotify como prioridade | Cota de 5 usuários em Modo de Desenvolvimento | [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) |
| Ouvido calculado a partir das escutas | Ouvido marcado à mão; status “Na biblioteca” | Biblioteca e diário divergiriam; com streaming não existe “ter o disco” | [0009](decisoes/0009-status-e-marcadores.md) |
| Estudo do disco direto da Wikipedia | Estudos gerados pelo Claude | Custo por uso da API | [especificacao.md](especificacao.md), Fontes |
| Notas da crítica do Wikidata | Sites agregadores, como o Metacritic | Sem API pública aberta; usar exigiria raspar as páginas do site | [0010](decisoes/0010-decisoes-da-revisao-da-fase-1.md) |

## Riscos e mitigações

| Risco | Efeito | Mitigação | Onde |
| --- | --- | --- | --- |
| MusicBrainz ocupado: em 6 dez 2026, metade das tentativas voltou 503, e o limite é 1 req/s ([0007](decisoes/0007-busca-em-duas-camadas.md)) | Telas lentas ou com erro | Camada local na busca; cache persistente; nova tentativa em 503 | F1-2, F1-5 |
| Verificação antirrobô na frente da API do ListenBrainz: intermitente, devolve 200 com uma página HTML e não libera com identificação (conferido em 8 e 15 dez 2026; relatos e fontes na [#7](https://github.com/VictorBrLima/discoteca/issues/7)) | O script do índice pode ficar sem ranking; no navegador, o pedido prévio do CORS também falha | Script: resposta que não é JSON para a geração sem gravar nada, e o dono roda de novo mais tarde; com o ranking de artistas indisponível, os artistas saem dos álbuns. Para refazer o índice sem o ListenBrainz, `--a-partir-do-atual` parte do índice publicado ([0016](decisoes/0016-dados-do-artista-no-indice.md)). App: o índice é opcional, e as Primeiras impressões somem sem erro | F1-4, F1-8 |
| O ListenBrainz às vezes exige token nas faixas mais ouvidas, contra robôs (401 e, horas depois, 200 em 19 dez 2026); o bloqueio pode virar permanente ou chegar ao álbum | Primeiras impressões só com o álbum, ou ausentes | O bloco mostra o que houver, e as faixas voltam sozinhas; se virar permanente, o token fica no servidor da Fase 8 ([0022](decisoes/0022-faixas-populares-pedem-token.md)) | F1-8 |
| Cobertura fraca do ListenBrainz e do Wikidata para artistas brasileiros e menores ([0005](decisoes/0005-listenbrainz-no-lugar-do-lastfm.md)) | Primeiras impressões e crítica ausentes | Cada bloco some sem erro (histórias 31 e 59) | F1-8, F1-11 |
| Poucas notas da crítica no Wikidata: 25% do top 1000, 3% dos brasileiros ([0027](decisoes/0027-critica-depois-da-escuta.md)) | “Sem notas da crítica” é o caso comum | Escala pela fonte; nota do público do MusicBrainz ao lado | F1-11 |
| Regra de reedição por data ([0006](decisoes/0006-levantamento-links-do-spotify.md)) | Aviso falso de “reedição” em 21,7% do top 1000 | Corrigida na [#2](https://github.com/VictorBrLima/discoteca/issues/2): o número de faixas decide, não a data ([0020](decisoes/0020-original-e-reedicao.md)) | Antes da F1-9 |
| O navegador apaga o IndexedDB por falta de espaço, ou o Safari após 7 dias sem visita | Perda de todos os dados | Exportação JSON desde a F1-7; pedido de armazenamento persistente; lembrete de backup (história 84) | F1-7, F1-14 |
| Textos da Wikipedia trazem opinião e prêmios (bio do artista, artigo do disco) | Influência antes da escuta | A bio do artista fica numa aba própria, que só abre quando o usuário escolhe (história 20, [0017](decisoes/0017-pagina-do-artista.md)); o artigo do disco segue a regra da crítica | F1-6, F1-12 |
| Texto da Wikipedia inserido como HTML | Execução de código na página (XSS) | Texto puro da API de extratos; nenhum HTML do artigo é inserido | F1-6, F1-12 |
| Importar um arquivo inválido | Apaga os dados e não restaura nada | Validar formato e versão antes de apagar; trocar tudo numa única transação; backup automático antes | F1-14 |
| Repositório público | Vazamento de segredo | Não há segredo no código: ListenBrainz sem chave, Spotify futuro via PKCE ([0001](decisoes/0001-ambientes-e-github-pages.md)) | — |
| Resenhas e buscas num domínio público, com QA e PRD na mesma origem | Exposição de dados pessoais | Aceito: os dados ficam só no navegador, em bancos separados por ambiente | — |

## Decisões de implementação

### Escopo e entrega

Esta é a lista de referência das entregas. A tabela de `setup-inicial.md` aponta para cá. Os arquivos de cada entrega e os casos de teste detalhados ficam no plano da sessão de cada issue (ritual em `setup-inicial.md`). Esse plano segue o esquema e as regras abaixo, que valem para todas as entregas.

| Entrega | Issue | Conteúdo | Histórias | Depende de | Provisório até |
| --- | --- | --- | --- | --- | --- |
| F1-1 Base do app | [#3](https://github.com/VictorBrLima/discoteca/issues/3) | Rotas com `#`, layout inicial, Tailwind, Vitest com Testing Library, MSW, `fake-indexeddb` e `@testing-library/user-event`, `strict` explícito no `tsconfig`, regra contra `any` no oxlint, workflow de publicação de QA e PRD, faixa QA | 87, 91–93 | — | O layout passou a seguir o `DESIGN.md` na [#6](https://github.com/VictorBrLima/discoteca/issues/6) |
| F1-2 Cliente das APIs | [#4](https://github.com/VictorBrLima/discoteca/issues/4) | Fila do MusicBrainz, novas tentativas, cache, erros e mensagens | 88, 89 | F1-1 | — |
| F1-3 Regras de domínio | [#5](https://github.com/VictorBrLima/discoteca/issues/5) | Tipo de lançamento, original × reedição, edição original, datas, progresso, próximo disco, link do Spotify, nota da crítica | — | F1-1 | Reedição corrigida na #2 ([0020](decisoes/0020-original-e-reedicao.md)) |
| F1-4 Índice de busca | [#7](https://github.com/VictorBrLima/discoteca/issues/7) | Script e arquivo do índice local (artistas e álbuns) | — | F1-2 | Músicas entram no índice na F1-15 |
| F1-5 Busca | [#8](https://github.com/VictorBrLima/discoteca/issues/8) | Início com a busca e as abas Artistas e Álbuns | 1–9, 14, 15 | F1-3, F1-4, `DESIGN.md` (#6) | A camada “itens do usuário” começa vazia; F1-7 (escutas e status), F1-8 (jornadas) e F1-9 (♥) acrescentam suas fontes |
| F1-6 Página do artista | [#9](https://github.com/VictorBrLima/discoteca/issues/9) | Cabeçalho, Visão geral com a ficha, Discografia e Biografia ([0017](decisoes/0017-pagina-do-artista.md)) | 16, 17, 20–25 | F1-3, F1-5 | Nota média na F1-7; progresso, “Começar jornada” e a aba Jornada na F1-8 |
| F1-7 Banco local | [#10](https://github.com/VictorBrLima/discoteca/issues/10) | Esquema, escutas e reescutas, situação, Sua nota e ♥ do álbum, registro pela tabela da Discografia, nota média do artista, desfazer, Configurações com exportação, armazenamento persistente ([0019](decisoes/0019-registro-na-f1-7.md)) | 43–51, 68–72, 84 | F1-6 | ♥ das faixas na F1-9; coluna Crítica descartada na F1-11 |
| F1-8 Jornada | [#11](https://github.com/VictorBrLima/discoteca/issues/11) | Modos, progresso, próximo disco, Primeiras impressões, “Começar jornada”, “Continue sua jornada” no Início e Ouvir no Spotify no disco da vez ([0021](decisoes/0021-jornada-na-f1-8.md)) | 18, 19, 26–32, 80 | F1-7, #2 | — |
| F1-9 Página do álbum | [#12](https://github.com/VictorBrLima/discoteca/issues/12) | Em duas partes ([0024](decisoes/0024-pagina-do-album.md)). F1-9a: edições, Spotify, link colado, ♥ das faixas, situação e ♥ no álbum, histórico de escutas com o diálogo de escuta da F1-7. F1-9b: +, Listas e Minhas Músicas ([0025](decisoes/0025-listas-e-minhas-musicas.md)) | 33–42, 76–78 | F1-8, #2 | — |
| F1-10 Biblioteca | [#14](https://github.com/VictorBrLima/discoteca/issues/14) | Tela, filtros, ordenação, fileira Quero ouvir no Início | 73–75, 79 | F1-9 | — |
| F1-11 Você × crítica | [#15](https://github.com/VictorBrLima/discoteca/issues/15) | Notas e prêmios do Wikidata, revelação por pop-up e pela configuração | 52–54, 57–60 | F1-9, levantamento do Wikidata ([#13](https://github.com/VictorBrLima/discoteca/issues/13)) | — |
| F1-12 Estudo e “Na época” | [#16](https://github.com/VictorBrLima/discoteca/issues/16) | Estudo pela Wikipedia, bloco “Na época” | 55, 56, 61–63 | F1-11 | — |
| F1-13 Ouvindo agora | [#17](https://github.com/VictorBrLima/discoteca/issues/17) | Tela focada no disco | 64–67 | F1-9 | — |
| F1-14 Diário e importação | [#18](https://github.com/VictorBrLima/discoteca/issues/18) | Diário, importação do backup, lembrete de backup | 81–83, 85, 86 | F1-7 | — |
| F1-15 Aba Músicas | [#19](https://github.com/VictorBrLima/discoteca/issues/19) | Músicas no índice local e na busca, com as regras decididas no planejamento da entrega | 10–13 | F1-9; feita por último, depois do marco e com o app em uso | — |
| F1-16 Início em duas colunas | [#48](https://github.com/VictorBrLima/discoteca/issues/48) | Jornadas em cima; Quero ouvir, últimas resenhas e recomendados à esquerda; registrar, Em alta e lançamentos na coluna da direita ([0032](decisoes/0032-inicio-em-duas-colunas.md)) | 94–98 | F1-15 | Timeline na Fase 9; boas-vindas na Fase 8 |

Além das entregas, duas issues preparam o caminho: a direção visual em `DESIGN.md` ([#6](https://github.com/VictorBrLima/discoteca/issues/6)), que bloqueia a F1-5, e o levantamento da cobertura de notas da crítica no Wikidata ([#13](https://github.com/VictorBrLima/discoteca/issues/13), `pendência`), que bloqueia a F1-11. Os bloqueios também estão registrados como vínculos nativos “Blocked by” no GitHub.

### Ambientes e publicação

- **Três ambientes:** Dev (servidor local), QA e PRD. Os dois últimos ficam no GitHub Pages do repositório público `VictorBrLima/discoteca`: PRD em `/discoteca/`, a partir do branch `main`, e QA em `/discoteca/qa/`, a partir do branch `qa`.
- **Modo do Vite:** escolhe o ambiente no build (`vite build --mode qa`). Ele define:
  - o `base`;
  - o nome do banco do usuário (`discoteca` / `discoteca-qa`; no Dev, `discoteca-dev`);
  - o nome do banco do cache (`discoteca-cache` / `discoteca-qa-cache`; no Dev, `discoteca-dev-cache`);
  - a faixa “QA” no topo.
- **Workflow:** um único workflow do GitHub Actions dispara em push para `main` ou `qa`. Ele faz checkout dos dois branches, gera os dois builds, põe o do QA na subpasta `qa/` e publica tudo junto no GitHub Pages.
- **Fluxo de trabalho:** o pull request de cada issue vai para `qa`. Depois do merge, o dono do app testa no QA. A promoção `qa → main` é decisão dele.
- **Rotas sem `#`** desde a [0061](decisoes/0061-enderecos-sem-hash-e-previa.md), que substituiu a [0002](decisoes/0002-rotas-com-hash.md). As rotas:

  | Rota | Tela |
  | --- | --- |
  | `/` | Início |
  | `/artista/<mbid>` | Artista, na aba escolhida pelas histórias 18 e 19 |
  | `/artista/<mbid>/<aba>` | Artista na aba `jornada`, `discografia` ou `visao-geral` |
  | `/album/<release-group>` | Álbum, na edição preferida ou na original |
  | `/album/<release-group>/estudo` | O estudo completo do disco ([0028](decisoes/0028-estudo-e-na-epoca.md)) |
  | `/album/<release-group>?edicao=<release>&faixa=<recording>` | Álbum numa edição, com a faixa destacada |
  | `/ouvindo/<release-group>` | Ouvindo agora |
  | `/biblioteca` | Biblioteca; no celular, com as abas Discos, Músicas (`/minhas-musicas`), Listas (`/listas`) e Trilhas ([0093](decisoes/0093-navegacao-no-celular.md)) |
  | `/biblioteca/trilhas` e `/biblioteca/trilhas/todas` | Suas trilhas |
  | `/minhas-musicas` | Minhas Músicas |
  | `/listas` e `/listas/<id>` | Listas |
  | `/jornadas/nova`, `/jornadas/<id>` e `/jornadas/<id>/editar` | Jornadas criadas pela pessoa ([0089](decisoes/0089-jornadas-proprias.md)) |
  | `/diario?ano=<ano>` | Diário |
  | `/configuracoes` e `/configuracoes/<aba>` | Configurações, na aba `preferencias`, `conexoes` ou `backup`; sem aba, Conta ([0087](decisoes/0087-configuracoes-em-abas.md)) |

- **Sem protótipos HTML por tela:** a aprovação visual acontece no QA.

### Camadas

- **Fluxo de dados:**
  - As telas pedem dados a hooks.
  - Os hooks usam `src/api` (dados remotos) e `src/db` (dados do usuário). As leituras do banco usam `useLiveQuery`, do `dexie-react-hooks`.
  - As regras puras ficam em `src/dominio`.
  - As rotas usam `createHashRouter`, do React Router.
  - O `vite-plugin-pwa`, já instalado, fica desligado até a Fase 7 (ligado na [0036](decisoes/0036-app-instalavel-e-avisos-locais.md)).
- **Cliente das APIs (F1-2).** Toda chamada externa passa por ele.
  - **Fila do MusicBrainz:**
    - fila única de 1 req/s para todas as chamadas ao MusicBrainz;
    - duas prioridades: alta (busca e tela visível) e baixa (pré-carga e revalidação);
    - pedidos de uma tela que o usuário deixou são cancelados com `AbortSignal`, e buscas antigas saem da fila.
  - **Outras fontes:** Wikipedia, Wikidata, ListenBrainz e Cover Art Archive não passam por essa fila, mas usam o mesmo cache e a mesma política de nova tentativa. O ListenBrainz tem fila própria, também de 1 req/s, porque o limite dele é o mesmo ([0014](decisoes/0014-identificacao-no-navegador.md)).
  - **Nova tentativa:**
    - até 4 tentativas para 503, 429, outros 5xx e erro de rede;
    - a espera é de 1 s, 3 s e 6 s ([0077](decisoes/0077-catalogo-no-servidor.md)), ou o tempo do `Retry-After` quando ele vier;
    - cada nova tentativa volta à fila;
    - é a política de `scripts/levantamento-spotify.mjs`;
    - o TanStack Query roda com `retry: false`, para não multiplicar as tentativas.
  - **Erro final:** `ErroApi`, com tipo `sem-rede`, `fora` ou `limite` (ver Erros).
  - **Identificação** ([0014](decisoes/0014-identificacao-no-navegador.md)): Wikipedia e Wikidata recebem `Api-User-Agent: Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)`, e a API `action` recebe `origin=*`. MusicBrainz, ListenBrainz e Cover Art Archive não recebem cabeçalho próprio, porque o CORS deles recusa `Api-User-Agent` e o navegador não deixa o `fetch` definir o `User-Agent`.
  - **Cache:**
    - fica num banco próprio, separado do banco do usuário, para que mudar o cache nunca exija migrar dados do usuário; pode ser apagado a qualquer momento;
    - validade por tipo:

      | Dado | Validade |
      | --- | --- |
      | Busca | 1 dia |
      | Discografia | 7 dias |
      | Edições e faixas | 30 dias |
      | Artista (ficha e integrantes) | 30 dias |
      | ListenBrainz | 7 dias |
      | Em alta e lançamentos do Início (F1-16) | 12 horas |
      | Wikipedia e Wikidata | 30 dias |

    - as capas são imagens do Cover Art Archive e ficam no cache do próprio navegador;
    - a validade diz quando atualizar, não quando apagar: se a rede falha, o app serve o dado vencido e avisa.
    - na F1-2, o dado vencido é atualizado na hora, com a prioridade de quem pediu. Mostrar o vencido primeiro e revalidar em segundo plano (prioridade baixa) entra na primeira entrega com hooks do TanStack Query (F1-5 ou F1-6).
    - uma resposta 200 que não é JSON (manutenção, proxy, verificação antirrobô) conta como a fonte fora do ar;
    - as Primeiras impressões guardam só o resumo (cinco faixas e um álbum), porque a resposta do ListenBrainz passa de 1 MB por artista.
  - **Edições de um álbum:**
    - uma consulta paginada (`release?release-group=<id>&inc=url-rels+release-groups+media&limit=100`), como no levantamento [0006](decisoes/0006-levantamento-links-do-spotify.md), em vez de uma consulta por edição;
    - as faixas (`inc=recordings`) só da edição exibida.
- **Fontes:**

  | Fonte | O que fornece |
  | --- | --- |
  | MusicBrainz | Busca, discografia, edições, faixas, integrantes, links do Spotify |
  | Cover Art Archive | Capas |
  | Wikidata | Notas da crítica, prêmios e foto do artista (propriedade P18, servida pelo Wikimedia Commons; sem foto, iniciais) |
  | Wikipedia | Bio, estudo e bloco “Na época” |
  | ListenBrainz | Primeiras impressões; as faixas às vezes pedem token ([0022](decisoes/0022-faixas-populares-pedem-token.md)) |

  O Last.fm não entra na Fase 1.
- **Erros (história 89):**
  - Cada tela mostra o que tiver em cache e a mensagem numa faixa no topo.
  - Sem nada em cache, a mensagem ocupa o lugar do conteúdo, com o botão “Tentar de novo”.
  - As mensagens:

    | Tipo | Mensagem |
    | --- | --- |
    | `sem-rede` | “Sem internet. Mostrando o que já estava salvo.” |
    | `fora` | “A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.” ([0070](decisoes/0070-concluir-depois-do-login-e-textos-da-discoteca.md)) |
    | `limite` | “Muitos pedidos seguidos. Aguarde alguns segundos.” |

    Sem nada em cache, `sem-rede` não promete o que estava salvo: “Sem internet.” e, abaixo, “Este conteúdo ainda não foi salvo neste aparelho.”

### Termos

- **Disco original:** o filtro padrão (história 22). É o primeiro lançamento de cada álbum de estúdio, sem versões deluxe, ao vivo ou remaster.
- **Edição original de um álbum:** a edição (release) que o app mostra por padrão. A regra está em Regras de domínio.
- **Álbum de origem de uma música:** o álbum de estúdio mais antigo em que a gravação aparece; sem álbum de estúdio, o lançamento mais antigo.
- **Versão original de uma música:** a gravação que não é ao vivo, remix, demo nem regravação.

### Busca

Ver [0007](decisoes/0007-busca-em-duas-camadas.md). O MusicBrainz sozinho não sustenta uma busca fluida. Medido em 6 dez 2026, cada busca levou de 0,5 s a 1,2 s, e metade das tentativas voltou “servidor ocupado” (503), além do limite de 1 req/s. Por isso a busca tem duas camadas.

- **Índice local (F1-4; dados dos artistas na F1-5, [0016](decisoes/0016-dados-do-artista-no-indice.md)):**
  - **Geração:** `node scripts/gerar-indice.mjs` gera `public/indice-busca-<AAAA-MM-DD>.json` e grava em `src/api/indice-atual.json` o nome desse arquivo, que o app importa no build; o índice da data anterior é apagado. A paginação do ranking e a nova tentativa ficam em `scripts/rede.ts`, as mesmas do levantamento de `scripts/levantamento-spotify.mjs`. Toda a rede acontece antes de qualquer escrita: com o ranking de álbuns bloqueado, nada é gravado. Com `--a-partir-do-atual`, o script parte do índice publicado em vez dos rankings: os mesmos artistas e álbuns, nas mesmas posições, com o nome sem acentos refeito e os dados dos artistas consultados de novo. Com `--so-artistas`, só entram os artistas das trilhas e os brasileiros mais ouvidos que faltam ([0098](decisoes/0098-o-mesmo-app-em-toda-tela-e-busca-da-casa.md)). Com `--so-musicas`, só as músicas são consultadas.
  - **Álbuns:** os do ranking geral de álbuns do ListenBrainz que `tipoDeLancamento` classifica como disco de estúdio, com o tipo consultado no MusicBrainz em lotes de 100 (`release-group?query=rgid:A OR rgid:B …`). O script lê até 3000 posições do ranking para juntar 1000.
  - **Conteúdo:** até 1000 artistas, 1000 álbuns e 1000 músicas (F1-15). O formato fica em `src/api/indice.ts`:
    - artista: MBID, nome, nome sem acentos, posição no ranking e, quando a fonte tem o dado, país e tipo como o MusicBrainz os escreve (`GB`, `Group`), desambiguação e o nome do arquivo da foto no Commons;
    - álbum: MBID, nome, nome sem acentos, crédito do artista, MBID do primeiro artista, ano do primeiro lançamento e posição no ranking de álbuns, contando os que não são de estúdio;
    - música: MBID da gravação, nome, nome sem acentos, crédito e MBID do artista, título e MBID do álbum de origem, MBID da edição, posição no ranking de músicas e, se for o caso, a marca de regravação.
  - **Músicas:** as do ranking geral do ListenBrainz, com as edições de cada gravação consultadas no MusicBrainz em lotes de 100 e as regras da [0031](decisoes/0031-aba-musicas.md). O ranking vai até a posição 1000, e as repetidas e as escondidas saem. Um lote recusado é pedido de novo no fim; sem o ranking, ficam as músicas do índice publicado.
  - **Dados dos artistas:** país, tipo e desambiguação vêm da busca do MusicBrainz por `arid:`, em lotes de 100; a foto, do Wikidata, numa consulta SPARQL por lote de 50 (P434 → P18). Um lote que falha deixa só os artistas dele sem o dado, com um aviso.
  - **Nome sem acentos:** `normalizar` (`src/dominio/texto.ts`), a mesma função que a busca aplica ao texto digitado.
  - **Atualização:** o dono do app roda o script de novo quando quiser; sem o ListenBrainz, com `--a-partir-do-atual`.
  - **Download:** o app baixa o arquivo na primeira busca, a partir de `import.meta.env.BASE_URL` (que funciona também em `/qa/`), pelo `cliente.obter`, e o guarda no banco do cache, sem prazo de validade. Quando a data no nome do arquivo muda, a cópia guardada é trocada. Sem rede, vale a cópia de uma versão anterior; sem nenhuma, a busca segue só com o MusicBrainz, sem erro. Antes da primeira geração, `indice-atual.json` tem `"arquivo": null`, e o app segue sem índice.
  - **Alternativa:** se o ranking de artistas falhar (bloqueado pela verificação antirrobô ou fora do ar), o índice usa os artistas dos álbuns, cada um na posição do seu álbum mais bem colocado (ver Riscos).
- **Camada local:** o índice e os itens do usuário. Os itens do usuário são:
  - artistas com jornada ou Quero ouvir;
  - discos com escuta, situação, Sua nota ou ♥;
  - faixas com ♥ ([0025](decisoes/0025-listas-e-minhas-musicas.md));
  - resultados que o usuário abriu antes. “Buscas anteriores” são esses resultados, não o texto digitado. Cada um guarda o que a linha mostrava (nome, ano e artista ou país e tipo, foto), um por resultado, e a busca lembra os 100 mais recentes.
  - Um item do usuário que também está no índice ganha os dados de lá (país, tipo, foto); um disco com registro mostra o ano e o artista do registro.
- **Comparação tolerante:**
  - o texto é comparado em minúsculas, sem acentos e sem pontuação, casando pelo início das palavras;
  - aceita 1 erro (letra trocada, faltando, sobrando ou invertida) em termos de 4 a 7 letras, e 2 erros a partir de 8;
  - caso de aceite: “Beyonse” e “Beyonce” acham “Beyoncé”;
  - não usa biblioteca: 3000 itens cabem no limite de 100 ms.
- **Camada MusicBrainz:**
  - consultada depois de 0,2 s sem digitação, só para o texto mais recente e, nas sugestões, só se nada daqui responde pelo nome ([0102](decisoes/0102-busca-com-pagina-de-resultados.md));
  - as buscas antigas saem da fila;
  - na página de resultados, cada filtro consulta só o tipo dele;
  - traz até 25 resultados, com linhas de esqueleto enquanto chegam;
  - enquanto ela não responde, um aviso acima do esqueleto diz “Buscando…”; depois de 6 s, “Está demorando. Os resultados locais continuam aqui.” O leitor de tela anuncia os dois;
  - resultados com um MBID já mostrado são descartados;
  - artistas de propósito especial do MusicBrainz (`[unknown]`, `[no artist]`, Various Artists e outros, que catalogam discos sem artista definido) ficam fora dos resultados.
- **Uma lista só, com o tipo em cada linha,** até oito; Enter abre a página de resultados ([0102](decisoes/0102-busca-com-pagina-de-resultados.md)).
- **Ordem dentro de cada tipo** (entre eles, vale a da [0102](decisoes/0102-busca-com-pagina-de-resultados.md)):
  1. itens do usuário;
  2. relevância: a nota `score` da busca do MusicBrainz e, para itens locais, a qualidade do casamento;
  3. popularidade: a posição no índice. Itens que só vieram do MusicBrainz não têm popularidade e mantêm a ordem dele.
- **O que cada tipo mostra:**
  - **Artistas:** foto ou iniciais, nome, país • tipo, desambiguação.
  - **Álbuns:** capa, nome, ano • artista; só discos originais. Clicar abre a página do álbum.
  - **Músicas (F1-15, [0031](decisoes/0031-aba-musicas.md)):** cada música uma vez, com a capa do álbum de origem, o nome e “álbum • artista”. Clicar abre o álbum na edição mais antiga, com a faixa destacada.
    - Ficam escondidas as gravações ao vivo, remixes, demos e outras versões, e as de outro artista com o mesmo título e menos de 10% das escutas da mais ouvida.
    - As regravações do próprio artista vêm depois das originais; entre iguais no casamento, a mais ouvida vem antes (escutas do ListenBrainz, num pedido só).
    - O texto pode trazer o artista junto do título (“creep tlc”).
- **O texto é o nome de um disco ([0078](decisoes/0078-busca-pelo-nome-do-disco.md)):** os artistas trazem quem o gravou, com “Disco: …” na linha, e as músicas, as faixas da edição original na ordem do disco. Entram antes dos resultados só parecidos, sem deslocar o que já está na tela.
- **Sem selo de faixa explícita:** o MusicBrainz não fornece esse dado.

### Regras de domínio

Migradas do protótipo, com testes, em `src/dominio`. Onde a migração diverge do protótipo, vale a [0015](decisoes/0015-regras-da-f1-3-que-divergem-do-prototipo.md).

- **Tipo de lançamento:** usa a classificação do protótipo (`kindOf`): estúdio, EP, single, ao vivo, coletânea, trilha, remix, demo e outros.
  - Os tipos secundários do MusicBrainz têm precedência sobre o primário, nesta ordem: Live, Compilation, Soundtrack, Remix/DJ-mix, Demo.
  - Outros tipos secundários (Mixtape/Street, Interview, Spokenword) viram “outros”.
- **Original × reedição:**
  - Uma edição com “remaster” no texto é Remaster; com “deluxe”, “anniversary”, “edition” e afins, Edição especial. O texto é o título mais a desambiguação.
  - Sem marca no texto, uma edição lançada mais de um ano depois do álbum é o **mesmo disco** se tiver o número de faixas de uma edição do lançamento, e Reedição se tiver faixas a mais ou a menos ([0020](decisoes/0020-original-e-reedicao.md)).
  - Uma nova mixagem posterior (“2019 mix”, “Dolby Atmos mix”) é Edição especial.
  - No seletor, a edição original é “Original”; o mesmo disco relançado leva o formato e o ano: “Original (digital, 2016)”.
- **Edição original de um álbum:** entre as edições com status Official (se não houver nenhuma, entre todas) e sem marca de reedição, a que tem a data do primeiro lançamento do álbum; sem ela, a mais antiga. Se nenhuma estiver sem marca, a mais antiga de todas ([0024](decisoes/0024-pagina-do-album.md)).
  - Empate de data: vence a que tem link do Spotify, depois a ordem do MusicBrainz.
  - O seletor junta edições equivalentes: o mesmo disco, por formato e número de faixas; as outras, também por ano. Links diferentes do Spotify nunca se juntam.
  - O seletor agrupa as opções (Originais, Remasters, Reedições, Edições especiais) e marca com “sem link” as que o botão não teria como abrir, pela mesma regra dele.
  - O seletor mostra até 30 opções. A original, a preferida e as que têm link ficam sempre.
- **Datas:**
  - Datas parciais completam para o primeiro dia: “1997” vale 1997-01-01.
  - Empate de data: título em ordem alfabética.
  - Discos sem data ficam no fim e contam no total do modo.
  - Discos ainda não lançados não contam no total e não viram próximo disco.
  - A discografia carrega até 600 álbuns por artista (6 páginas), só os que têm edição oficial ou sem status ([0023](decisoes/0023-so-lancamentos-oficiais.md)).
- **Modos da jornada** (decisão [0040](decisoes/0040-modos-da-jornada.md)): Essencial = estúdio; Completo = estúdio + EP + single; Arqueólogo = estúdio + EP + single + ao vivo + remix + demo. Coletâneas, trilhas e outros tipos não entram em nenhum modo.
- **Progresso:** discos do modo com escuta ÷ total de discos do modo.
- **Próximo disco:** o mais antigo do modo sem escuta e fora da situação Abandonado ([0013](decisoes/0013-regras-que-mudaram-no-mockup.md)). Os pulados continuam no total do modo.
- **Link do Spotify:**
  - **Normalização:** pela regra do protótipo (`cleanSpotify`). Ela aceita `open.spotify.com/album/…`, com ou sem `intl-xx`, e `spotify:album:…`, ignora parâmetros como `?si=` e devolve sempre `https://open.spotify.com/album/<id>`. Um link inválido não é aceito, e um que o MusicBrainz marca como encerrado não conta.
  - **Escolha do botão, nesta ordem:**
    1. o link colado para a edição exibida;
    2. o link do MusicBrainz da edição exibida;
    3. se a edição exibida for a original e não tiver link, o da edição mais antiga com link que seja o mesmo disco, sem aviso; sem nenhuma, o da edição mais antiga que tiver, com aviso de qual edição é ([0020](decisoes/0020-original-e-reedicao.md)).
  - O link colado fica guardado por edição.
  - A edição preferida e o link colado valem em todo botão Ouvir no Spotify: no álbum, no Início e na jornada.
  - O botão nunca gera link de busca do Spotify.
- **Nota da crítica:**
  - Cada nota vira um valor de 0 a 100 pela regra do protótipo (`normScore`). O sinal de menos Unicode (“−”) vira “-” antes da conversão, e resultados inválidos são descartados.
  - A média dos valores convertidos é arredondada para a dezena mais próxima e dividida por 20, o que dá meias estrelas.
  - Notas que não convertem aparecem no formato original e ficam fora da média.
- **O que reaproveitar do protótipo:**
  - `cover`, `hue` e `initials`: capa gerada e iniciais;
  - `fmtDate`: datas parciais em pt-BR;
  - `starsHTML`: meias estrelas;
  - o tratamento dos integrantes com datas, para o bloco “Na época”;
  - a busca do artigo da Wikipedia pelo Wikidata;
  - a consulta de notas e prêmios ao Wikidata.
- **O que não migrar do protótipo:**
  - No protótipo, dar nota ou salvar resenha marca o disco como ouvido. Isso viola “nada de marcação automática” e não entra.
  - O mapeamento de faixas do protótipo descarta o ID da gravação; a migração o mantém.

### Dados do usuário (Dexie)

**Esquema** (a partir da F1-7):

| Tabela | Chave | Campos |
| --- | --- | --- |
| `escutas` | `id` (UUID) | `albumId` (release group), `data` (AAAA-MM-DD, até hoje; ausente num disco já conhecido, [0051](decisoes/0051-proximo-disco-e-discos-ja-conhecidos.md)), `nota` (0,5 a 5 em passos de 0,5, ou ausente), `resenha` (texto, sem limite), `retrato` (álbum), `criadoEm`, `alteradoEm` |
| `jornadas` | `artistaId` | `nome` (do artista), `modo` (`essencial`, `completo` ou `arqueologo`), `inicio`, `discos` (a lista do artista: id, título, data e tipo), `criadoEm`, `alteradoEm` |
| `biblioteca` | `albumId` | `situacao` (`quero-ouvir`, `ouvindo`, `abandonado` ou ausente), `favorito` (`true` ou ausente), `nota` (Sua nota: 0,5 a 5 em passos de 0,5, ou ausente), `edicaoPreferida` (release), `retrato` (álbum), `criadoEm`, `alteradoEm` |
| `favoritas` | `id` (UUID) | `gravacaoId`, `albumId`, `edicaoId`, `retrato` (faixa), `criadoEm` |
| `listas` | `id` (UUID) | `nome`, `criadoEm`, `alteradoEm` |
| `itensLista` | `id` (UUID) | `listaId`, `gravacaoId`, `albumId`, `edicaoId`, `retrato` (faixa), `criadoEm` (define a ordem de inclusão) |
| `anotacoes` | `gravacaoId` | `albumId`, `edicaoId`, `retrato` (faixa), `nota?`, `texto?`, `criadoEm`, `alteradoEm` ([0047](decisoes/0047-nota-e-anotacao-da-faixa.md)) |
| `artistasQueroOuvir` | `artistaId` | `retrato` (nome do artista), `criadoEm` |
| `linksSpotify` | `edicaoId` | `albumId`, `url`, `criadoEm` |
| `revelacoes` | `alvo` (`disco:<id>` ou `artista:<id>`) | `criadoEm` |
| `buscasAbertas` | `id` (UUID) | `tipo` (`artista`, `album` ou `musica`), `alvoId`, `retrato`, `criadoEm` |
| `configuracoes` | `chave` | `valor`: `sempreMostrarCritica`, `ultimaExportacao`, `lembreteAdiadoAte`, `persistencia`, `avisoDeArmazenamento`, `visaoDaBiblioteca` (`grade` ou `lista`, a partir da F1-10) |

**Identificadores e datas**
- Registros que podem se repetir (escutas, favoritas, listas, itens de lista, buscas abertas) usam UUID (`crypto.randomUUID()`).
- Registros que existem um por item usam o ID do MusicBrainz como chave.
- Datas de registro em ISO 8601.
- A escuta pertence ao álbum (release group); trocar de edição não perde a escuta.
- Excluir apaga o registro. Marcas de exclusão, necessárias para juntar dados de vários aparelhos, ficam para a Fase 8.

**Retratos**
- **Retrato de álbum:** título, artista, `artistaId`, ano original, `data` do primeiro lançamento (a partir da F1-9b; sem ela, vale o ano ([0025](decisoes/0025-listas-e-minhas-musicas.md))) e `albumId`. A capa vem do Cover Art Archive pelo release group.
- **Retrato de faixa:** título, posição (disco e faixa, como “2.5”) e o retrato do álbum.
- São cópias para exibir sem rede, gravadas quando o registro é criado e atualizadas sempre que o app recarrega o álbum. A fonte continua sendo o MusicBrainz, e vale o dado mais novo.
- A jornada guarda a lista de discos do artista, atualizada ao recarregar a discografia. O próximo disco e o progresso são calculados na leitura, com as escutas e as situações do momento. Assim o “Continue sua jornada” do Início não depende da rede ([0021](decisoes/0021-jornada-na-f1-8.md)).

**♥**
- o ♥ fica na gravação clicada, com o álbum e a edição;
- aparece em qualquer edição que tenha a mesma gravação;
- sem gravação em comum, casa pelo título normalizado dentro do álbum: minúsculas, sem acentos e sem sufixos como “- Remastered 2011” ou “(Remaster)”;
- Minhas Músicas mostra todos os ♥, inclusive os de faixas bônus;
- itens de lista usam a mesma regra, e por ela uma faixa entra uma vez só em cada lista.

**Nota e escutas**
- A nota vai de 0,5 a 5 em meias estrelas (dez valores); “sem nota” é a ausência de nota. O 0 dado antes da [0045](decisoes/0045-nota-minima-de-meia-estrela.md) continua valendo onde já está.
- Sua nota é a opinião de agora, guardada no álbum (`biblioteca.nota`), e muda no toque das estrelas. Cada escuta tem a nota daquele dia.
- Até a primeira reescuta, as duas são uma só: mudar Sua nota muda a da escuta, e tirar a nota no diálogo tira as duas. Um registro antigo em que elas já diferem fica como está ([0082](decisoes/0082-tres-achados-da-critica-final.md)).
- Salvar a escuta mais recente com nota também põe essa nota em Sua nota. “Mais recente” é pela data da escuta; no empate, pela data de criação.
- A nota média do artista é a média de Sua nota nos discos dele que têm nota.
- A data de uma escuta é um dia e não pode ser no futuro. Um disco que a pessoa já conhecia pode ficar sem data: conta como Ouvido, vem antes de qualquer escuta com data e fica fora do Diário e dos Números ([0051](decisoes/0051-proximo-disco-e-discos-ja-conhecidos.md)).
- Registrar de novo um disco Ouvido cria uma reescuta ([0019](decisoes/0019-registro-na-f1-7.md)).

**Situação e ♥ do álbum** (ver [0013](decisoes/0013-regras-que-mudaram-no-mockup.md) e [0019](decisoes/0019-registro-na-f1-7.md), que substituem a [0009](decisoes/0009-status-e-marcadores.md))
- A situação guardada é Quero ouvir, Ouvindo ou Abandonado. Ouvido é calculado: um álbum com pelo menos uma escuta é Ouvido, e isso vence a situação guardada. Apagar a última escuta devolve a situação guardada.
- O ♥ do álbum é independente da situação e das escutas.
- Um álbum está na Biblioteca quando tem situação, ♥, Sua nota ou escuta.

**Desfazer:** salvar e apagar escuta, dar ♥ e dar nota mostram um aviso com “Desfazer” por 6 segundos, com o tempo parado enquanto o mouse ou o foco estão nele (DESIGN.md, Aviso com Desfazer).

**Armazenamento persistente:** o app pede ao navegador na primeira gravação. Se o navegador recusar, as Configurações mostram um aviso.

**Lembrete de backup (F1-14):** quando a última exportação tiver mais de 30 dias e houver registros novos desde então (sem nenhuma exportação, 30 dias depois do primeiro registro, [0030](decisoes/0030-diario-e-importacao.md)), aparece no Início uma faixa discreta com “Exportar agora” e “Depois”. “Depois” adia o lembrete por 7 dias.

**Backup**
- **Formato:** `{ "formato": "discoteca-backup", "versao": 1, "exportadoEm": "<ISO 8601>", "dados": { "<tabela>": [ … ] } }`. Inclui todas as tabelas acima e nunca o cache.
- **Nome do arquivo:** `discoteca-backup-AAAA-MM-DD.json`.
- **Exportação:** desde a F1-7.
- **Importação (F1-14), nesta ordem:**
  1. escolher o arquivo;
  2. validar o arquivo inteiro (formato, versão conhecida, campos e tipos de cada tabela). Se algo falhar, o app para com uma mensagem, sem tocar nos dados;
  3. confirmar;
  4. baixar automaticamente o backup do estado atual, se houver registros ([0030](decisoes/0030-diario-e-importacao.md));
  5. substituir tudo numa única transação.

**Migrações:** cada mudança de esquema é uma nova versão do Dexie, com teste, a partir da F1-7. O banco começa vazio: não há importação dos dados do protótipo.

### Opinião primeiro

Ver [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) e [0010](decisoes/0010-decisoes-da-revisao-da-fase-1.md).

- **O que fica oculto:** a lista é fechada. De um disco: notas da crítica, prêmios, estudo e bloco “Na época”. A bio do artista não fica oculta: fica na aba Biografia, que só abre quando o usuário escolhe ([0017](decisoes/0017-pagina-do-artista.md)).
- **Quando o disco libera:** o conteúdo do disco aparece quando o álbum é Ouvido. Ao registrar uma escuta, com nota ou sem, aparece a revelação: você × crítica, prêmios e o bloco “Na época”, com link para o estudo completo.
- **Como revelar antes:**
  - o botão “Revelar”, no item, pede confirmação num pop-up, vale só para aquele disco e a revelação fica guardada em `revelacoes`;
  - a configuração “Sempre mostrar a crítica” libera tudo.
- **Bloco “Na época”, em partes. Cada parte some sem erro se faltar o dado:**
  - **Contexto:** o primeiro parágrafo da parte “Contexto” do estudo; sem essa parte, o primeiro parágrafo do artigo.
  - **Ano de lançamento.**
  - **Formação na data do disco:** pelas relações de integrante do MusicBrainz, com datas. Integrantes sem datas ficam fora da formação e da comparação, salvo os marcados como originais, que contam desde o começo ([0028](decisoes/0028-estudo-e-na-epoca.md)).
  - **O que mudou desde o disco anterior:** anos de intervalo, quem entrou e quem saiu. O disco anterior é o anterior no modo da jornada; sem jornada, o álbum de estúdio anterior.

### Estudo do disco (F1-12)

- **Artigo:** achado pelo Wikidata do release group, pela propriedade P436 ([0028](decisoes/0028-estudo-e-na-epoca.md)). Usa o artigo em português; se não houver, o em inglês, com o aviso “em inglês”.
- **Texto:** vem da API de extratos da Wikipedia, em texto puro com os títulos de seção. Nenhum HTML do artigo é inserido na página, o que resolve o risco de XSS.
- **Seções:** os títulos são comparados sem acentos e sem maiúsculas, pelo início.

  | Parte | Títulos em português | Títulos em inglês |
  | --- | --- | --- |
  | Contexto | Antecedentes, Contexto, Histórico, História, Concepção | Background, History, Conception |
  | Gravação | Gravação, Produção, Composição | Recording, Production, Composition, Writing |
  | Recepção | Recepção, Recepção crítica, Lançamento | Reception, Critical reception, Release |
  | Legado | Legado, Impacto, Influência | Legacy, Impact, Influence |

  Lista de faixas, créditos, paradas, certificações, referências, ligações externas e notas são ignorados. O resto vai para “Mais”.
- **Wikidata (F1-11):**
  - Os rótulos de prêmios e fontes vêm em português, com o inglês como reserva.
  - A consulta reaproveita a do protótipo: P444 para notas, prêmios ganhos e indicações.
  - Uma indicação some quando o mesmo prêmio foi ganho.
  - Uma nota repetida da mesma fonte conta uma vez.
  - Uma nota sem escala usa a da fonte, quando conhecida ([0027](decisoes/0027-critica-depois-da-escuta.md)).

### Telas

- **Início:**
  - a busca, com o menu de resultados em abas;
  - “Continue sua jornada”: o próximo disco de cada jornada em andamento; as completas ficam numa lista abaixo ([0021](decisoes/0021-jornada-na-f1-8.md));
  - as fileiras Quero ouvir (discos) e Quero conhecer (artistas), separadas pela [0043](decisoes/0043-quero-ouvir-e-quero-conhecer.md): os mexidos por último primeiro, seis à vista e um botão que mostra o resto;
  - o lembrete de backup, quando for o caso.
- **Artista:**
  - cabeçalho na faixa cobalto com foto, nome, nota média e a coluna Sua jornada, em todas as abas; no celular, curto fora da Visão geral, com um botão que o estende ([0052](decisoes/0052-artista-album-e-jornada-sem-repeticao.md));
  - quatro abas, nesta ordem: Visão geral, Discografia, Jornada (a partir da F1-8) e Biografia;
  - abre sempre na Visão geral ([0017](decisoes/0017-pagina-do-artista.md)).
- **Álbum** ([0024](decisoes/0024-pagina-do-album.md)): capa, data original, tipo, seletor de edição com Ouvir no Spotify ao lado, situação, ♥, Sua nota, histórico de escutas, jornada lateral, e faixas com ♥ e + (F1-9b). A partir da F1-11 e da F1-12, depois de ouvido ou revelado: você × crítica, prêmios, “Na época” e estudo.
- **Biblioteca** ([0026](decisoes/0026-biblioteca.md)): mostra e abre; quem registra é o Álbum.
  - álbuns em grade de capas ou lista, com a situação, Sua nota e o ♥; a escolha entre as duas fica guardada;
  - filtros com contagem: uma situação de cada vez (Quero ouvir, Ouvindo, Ouvido ou Abandonado), combinada com o ♥;
  - ordenação por última escuta (a inicial), nota, artista ou ano, com os itens sem nota ou sem escuta no fim;
  - filtros e ordem ficam no endereço.
- **Ouvindo agora:**
  - a entrada é um link no título de Faixas, no Álbum ([0029](decisoes/0029-ouvindo-agora.md)); mostra aquele disco e não muda nenhum status;
  - capa, Sua nota, faixas grandes com ♥, nota e anotação ([0047](decisoes/0047-nota-e-anotacao-da-faixa.md)), link do Spotify e “Registrar escuta”, que abre nota e resenha e, salva, fica na tela;
  - a tela fica acesa via Wake Lock, quando o navegador suporta;
  - não tem tocador nem controle do Spotify.
- **Minhas Músicas** ([0025](decisoes/0025-listas-e-minhas-musicas.md)): um link no topo, com as abas Favoritas e Listas. Em Favoritas:
  - todos os ♥, agrupados por artista em ordem alfabética;
  - o nome do artista fica no alto enquanto as faixas dele passam ([0083](decisoes/0083-nome-do-artista-acompanha-a-rolagem.md));
  - dentro de cada artista, na ordem de lançamento dos álbuns e de posição das faixas;
  - tocar numa faixa abre o álbum na edição em que ela foi guardada, com a faixa destacada;
  - o + ao lado de cada faixa, como no Álbum;
  - botão para copiar a lista como “Artista — Faixa”.
- **Listas:** a segunda aba de Minhas Músicas; cada lista tem a sua tela. As listas aparecem em ordem alfabética, aqui e no menu do +. Só listas de faixas, na ordem de inclusão. Dá para criar, renomear, apagar, remover itens e copiar como “Artista — Faixa”. O nome tem de 1 a 60 caracteres e pode se repetir.
- **Diário** ([0030](decisoes/0030-diario-e-importacao.md)): escutas por data, agrupadas por mês, filtro por ano e distribuição das 11 notas no ano. Cada escuta pode ser editada ou apagada.
- **Configurações:**
  - exportar e importar o backup;
  - “Sempre mostrar a crítica”, que vale para todos os discos;
  - o aviso de armazenamento não persistente, quando houver.

### Visual

- **Referências:** o Musicboard inspira as páginas de artista e de álbum. O Letterboxd inspira o Início, o Diário e a forma de avaliar (estrelas grandes, resenha curta). A inspiração é de estrutura e sensação, sem copiar marca nem cores.
- **Documento de design:** a direção visual está em `DESIGN.md`, na raiz do repositório, e os tokens em `src/index.css` (issue #6, decisão [0012](decisoes/0012-mockup-da-direcao-visual.md)). O protótipo não é referência visual. Cada tela nova segue o `DESIGN.md` e passa pelo `/impeccable critique`.

## Decisões de teste

- Os testes descrevem o que o usuário vê e faz, não como o código está organizado. Refatorar não deve quebrar testes.
- Os testes nunca vão à rede: as respostas das APIs ficam gravadas em `tests/fixtures` e são servidas pelo MSW.
- **Três níveis.** O de telas é o principal. Desce-se de nível quando a regra é pura (domínio) ou depende de tempo e de rede (cliente).
  1. **Telas:** o app renderizado com Testing Library, com o MSW servindo fixtures e o `fake-indexeddb`. Cobre:
     - buscar: resultado local em até 100 ms, resultado remoto sem deslocar os locais, troca de aba, busca com o MusicBrainz fora;
     - abrir a discografia;
     - marcar como ouvido, dar nota, desfazer;
     - ver o próximo disco;
     - crítica oculta e revelada, por disco e pela configuração;
     - filtros e contagens da Biblioteca;
     - importar e exportar.
  2. **Regras de domínio:** funções puras testadas por entrada e saída. Cobre:
     - situação Ouvido calculada a partir das escutas;
     - formação na data do disco e mudanças desde o anterior;
     - ordenação dos resultados de busca (e agrupamento das músicas, a partir da F1-15);
     - agrupamento, ordem e álbum de origem das músicas;
     - comparação tolerante;
     - tipo de lançamento;
     - original × reedição;
     - edição original;
     - datas;
     - progresso e próximo disco;
     - nota da crítica;
     - normalização do link do Spotify.
  3. **Cliente das APIs:** fila de 1 req/s com prioridades e descarte de buscas antigas, validade do cache e dado vencido servido sem rede, identificação do app e novas tentativas. Usa um relógio falso para não esperar de verdade.
- **Casos obrigatórios das partes arriscadas:**
  - importar um arquivo inválido ou de versão desconhecida não muda nenhum dado;
  - cada migração do Dexie preserva os dados da versão anterior;
  - texto da Wikipedia com marcação aparece como texto;
  - títulos de seção em português e em inglês caem na parte certa, e o resto vai para “Mais”;
  - um ♥ dado numa edição aparece em outra que tenha a mesma gravação;
  - o “Na época” com dados parciais mostra só o que tem.
- **Playwright:** um fluxo completo (buscar artista → começar jornada → marcar como ouvido → ver o próximo disco), rodado localmente antes de abrir o PR de cada entrega e de promover `qa → main`.
- **Integração contínua:** os testes rodam em cada pull request pelo GitHub Actions.

## Notas

- **Pendências da crítica da busca (F1-5, 16 dez 2026).** O `/impeccable critique` da busca e do Início deu 26/40. A F1-5 corrigiu os quatro achados P1 (menu fora da tela, disco longe do título, Início sem ação, carregamento sem aviso) e o filtro dos artistas de propósito especial. Ficam para as próximas entregas: dica útil no menu sem texto; abas ligadas à lista para o leitor de tela (`tabpanel`); “Tentar de novo” na faixa de erro; botão de limpar o campo; no celular, o topo que some ao rolar, campo de 44px e menu acima do teclado; aviso de lançamento futuro e homônimos na aba Álbuns; atalho `/` para a busca; iniciais em tons da paleta; frase do Início que diga “diário”; título da página do artista sem “Carregando…”; caminho no “Nada encontrado”; texto de 13px no topo fora da escala. O relatório completo fica em `.impeccable/critique/`.
- **Pendências da crítica da página do artista (F1-6, 16 dez 2026).** O `/impeccable critique` deu 28/40, sem achados P0 ou P1. A F1-6 corrigiu os oito P2: índice “Nesta página” e “Voltar ao topo” na Biografia, com o texto em 60ch; tabela da Discografia mais estreita até as colunas da F1-7; número da carreira na grade da Visão geral; grade de colunas automáticas entre 761 e 1180px; links da Ficha em Ouvir e Redes; resumo dos discos de estúdio na faixa, com menos espaço vertical; alvos de 24px nos links de lista. Ficam para as próximas entregas: capa gerada enquanto a capa real carrega (hoje, um quadrado vazio); gêneros do MusicBrainz em inglês e minúsculas, até 4 e com inicial maiúscula; dica nos chips menos óbvios (Outros, Demos); `text-wrap: balance` nos subtítulos da Biografia; `tabIndex` dos painéis das abas, que soma uma parada de Tab. O relatório completo fica em `.impeccable/critique/`.
- **Pendências da revisão de código da F1-6 (17 dez 2026).** A discografia acima de 600 lançamentos: o MusicBrainz não os entrega em ordem de data, então um álbum de estúdio pode ficar de fora e mudar a numeração; o aviso já diz isso, e a solução é pedir primeiro os álbuns (`type=album`) e depois o resto.
- **Pendências da crítica da Jornada (F1-8, 19 dez 2026).** O `/impeccable critique` deu 29/40, com 24 achados. A F1-8 corrigiu os quatro P1 e mais sete: só lançamentos oficiais ([0023](decisoes/0023-so-lancamentos-oficiais.md)), link do disco seguinte já pronto, jornadas completas no Início, um botão do Spotify só na aba Jornada, Desfazer na troca de modo, “Pular a linha do tempo” antes das setas, linha do tempo da jornada completa aberta no fim, Primeiras impressões escondidas no fim e área de toque de “Buscar de novo”. Ficam para as próximas entregas:
  - **P2:** marcar como ouvido no card do Início (hoje são quatro passos; o DESIGN.md pede um botão só, a decidir); explicar o modo Arqueólogo com um exemplo; legenda dos sulcos para quem enxerga; avisos fixos (Desfazer e armazenamento) que cobrem botões; “Disco N de M”, que muda de sentido com o modo.
  - **P3:** “Mostrar as 4 jornadas” que esconde um card só; Parar, que volta o modo para Essencial; paradas do Tab antes do card na aba Jornada; Início com uma jornada só, que melhora com Quero ouvir (F1-10); alturas diferentes dos cards a 1100px. O texto de disco sem link ganha o “colar link” na F1-9.
  - Não testado: leitor de tela e celular de verdade. O relatório completo fica em `.impeccable/critique/`.
- **Pendências da crítica da página do álbum (F1-9a, 20 dez 2026).** O `/impeccable critique` deu 29/40, com 22 achados, sem P0 nem P1. A F1-9a corrigiu os oito P2 e seis P3: faixas antes do histórico no celular; um aviso de ♥ de faixa por vez; a primeira seta do teclado, que salvava nota 0; seletor agrupado, com rótulo e com as edições sem link marcadas; erro do link com ícone e borda; situação do cabeçalho sem cara de botão; números da jornada uma vez só; alvos de 44px. Ficam para as próximas entregas oito P3: botão “Ver suas escutas” num disco Ouvido; “Pular a jornada” mais cedo no Tab; `max-[760px]` e `max-[1000px]`, que não incluem 760 e 1000 como o DESIGN.md diz; cor própria do botão Guardar do link; ano repetido no resumo; espaço vazio da faixa sem jornada; mais presença para Sua nota; título longo, que ocupa oito linhas a 320px. O relatório completo fica em `.impeccable/critique/`.
- **Pendência da revisão de código da F1-9a (20 dez 2026).** No seletor, duas edições com a mesma marca, formato, ano e número de faixas, mas com links diferentes do Spotify, ficariam com o mesmo nome. Nenhum dos discos gravados tem o caso; se aparecer, o nome ganha um desempate, como o país ou o mês.
- **Pendência das coletâneas de vários artistas (F1-9b, 20 dez 2026).** O app guarda o artista creditado no álbum, não o da faixa. Em Minhas Músicas e nas listas, uma faixa de uma coletânea fica no grupo desse crédito, e o texto copiado sai com ele (“Various Artists — Faixa”). Corrigir pede o crédito de cada faixa ao MusicBrainz e um campo novo no retrato da faixa.
- **Pendências da revisão de código da F1-8 (19 dez 2026).** A revisão corrigiu o Desfazer da troca de modo, que devolvia uma lista de discos antiga. Ficam:
  - **F1-9 (feito):** o link colado e a edição preferida valem também no botão do Início, do cabeçalho do artista e da aba Jornada (`OuvirNoSpotify`).
  - **F1-14:** a importação do backup precisa conferir o formato de cada jornada (a lista `discos`): uma jornada sem ela derruba o Início.
  - **Sem entrega definida:** com o app aberto na virada do dia, “Ainda não lançado”, o total e o próximo disco só se atualizam no próximo registro ou ao reabrir a tela.
- **Pendências da crítica do registro na Discografia (F1-7, 18 dez 2026).** O `/impeccable critique` deu 25/40, com 22 achados. A F1-7 corrigiu o P1, os dez P2 e quatro P3. Ficam para as próximas entregas sete P3: estrelas vazias mais discretas na tabela; anel de foco em volta do painel inteiro das abas (junto com o `tabIndex` da lista da F1-6); rótulo “Ouvido: registrar a escuta”, que mistura estado e ação; registrar vários discos de uma vez; título grande demais em Configurações; situação e nota sem rótulo visível na linha do celular; contador da resenha anunciado ao leitor de tela ao passar de 280 caracteres. Falta também testar o registro no Safari e no Firefox; até aqui, só no Chrome. O relatório completo fica em `.impeccable/critique/`.
- **Gestão:** decisões fechadas viram notas curtas em `docs/decisoes/`. Pendências e entregas viram issues no GitHub, com as etiquetas `pendência` e `fase-1`. As entregas foram criadas pelo `/to-tickets` em 6 dez 2026, a partir da tabela de Escopo e entrega (issues #3 a #19).
