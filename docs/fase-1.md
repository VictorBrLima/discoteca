# Discoteca — Fase 1: jornada por artista

Especificação da Fase 1, derivada de [especificacao.md](especificacao.md) e das decisões tomadas no `/grill-me` de 6 dez 2026. Decisões fechadas ficam em [decisoes/](decisoes/); o que ainda está aberto vira issue no GitHub com a etiqueta `pendência`.

## Problema

Quem quer conhecer a obra de um artista de verdade não tem um lugar para fazer isso com método. O Spotify mistura remasters, edições de luxo, coletâneas e singles na mesma página, fora de ordem, e não guarda o que você achou de cada disco. Apps como Musicboard e Letterboxd registram notas, mas não conduzem a escuta: não dizem qual é o próximo disco, não mostram quanto falta, e expõem a nota da crítica antes de você formar a sua.

O protótipo `discoteca.html` provou a ideia, mas é um arquivo único, sem testes, com os dados presos ao localStorage de um navegador e sem endereço para abrir no dia a dia.

## Solução

Um site estático no GitHub Pages onde você busca um artista, escolhe o tamanho da jornada e percorre a discografia na ordem de lançamento original, um disco por vez. Para cada disco: abre o álbum certo no Spotify com um toque, ouve com a lista de faixas à mão marcando as que gostou, dá a nota, e só então vê a crítica, os prêmios e um estudo do disco. O app mostra o progresso e o próximo disco, guarda tudo no navegador e permite exportar um backup.

A Fase 1 entrega a jornada por artista completa, em 12 issues, com um marco publicado e usável ao final da issue 8.

## Histórias de usuário

**Busca e artista**

1. Como ouvinte, quero buscar um artista pelo nome, para começar uma jornada.
2. Como ouvinte, quero ver nos resultados o país, o tipo (banda, pessoa) e a desambiguação, para escolher o artista certo entre homônimos.
3. Como ouvinte, quero que a página do artista tenha um cabeçalho com foto, nome, minha nota média e o progresso da jornada, visível em todas as abas, para saber onde estou.
4. Como ouvinte, quero que a aba Jornada seja a principal da página do artista, para que o método de escuta seja o centro do app.
5. Como ouvinte que nunca abriu um artista, quero cair na Visão geral com um botão “Começar jornada”, para entender quem ele é antes de começar.
6. Como ouvinte que já tem jornada com um artista, quero cair direto na aba Jornada com o próximo disco no topo, para continuar sem procurar.
7. Como ouvinte, quero ver na Visão geral a ficha do artista (origem, início, integrantes atuais e antigos, gêneros) e a bio, para ter contexto.
8. Como ouvinte, quero ver a discografia como linha do tempo com capas e selos de tipo, para enxergar a carreira inteira.
9. Como ouvinte, quero que a discografia mostre só discos oficiais por padrão, para não me perder em singles e coletâneas.
10. Como ouvinte, quero ligar filtros para ver EPs, singles, ao vivo, coletâneas, trilhas, remixes e demos, para explorar quando quiser.
11. Como ouvinte, quero que remasters e reedições apareçam dentro do disco original e nunca como entradas separadas na linha do tempo, para a ordem cronológica não se perder.
12. Como ouvinte, quero ver uma capa gerada (gradiente com iniciais) quando o disco não tiver capa, para a linha do tempo não ficar com buracos.

**Jornada**

13. Como ouvinte, quero escolher o modo Essencial (só estúdio), Completo (estúdio, EPs e ao vivo) ou Arqueólogo (tudo), para ajustar a jornada ao meu interesse.
14. Como ouvinte, quero trocar de modo a qualquer momento sem perder o que já ouvi, para aumentar ou reduzir a jornada no meio do caminho.
15. Como ouvinte, quero ver o progresso como “ouvidos do modo ÷ total do modo”, para saber quanto falta.
16. Como ouvinte, quero que o próximo disco seja sempre o mais antigo ainda não ouvido do modo, para seguir a ordem de lançamento.
17. Como ouvinte, quero ver as Primeiras impressões (faixas e álbum mais ouvidos do artista) acima da jornada, para provar o estilo antes de encarar a discografia.
18. Como ouvinte, quero que as Primeiras impressões simplesmente não apareçam quando não houver dados, sem mensagem de erro, para a tela não ficar poluída.
19. Como ouvinte, quero que as Primeiras impressões funcionem sem eu criar conta nem colar chave em lugar nenhum.

**Álbum**

20. Como ouvinte, quero abrir o álbum e ver capa, data original, tipo e lista de faixas da edição original, para ouvir o disco como foi lançado.
21. Como ouvinte, quero um botão que abra o álbum certo no Spotify, nunca uma busca, para começar a ouvir com um toque.
22. Como ouvinte, quero ver as edições do disco (Original, Remaster, Edição especial) num seletor que troca o link do Spotify e as faixas, para escolher a versão que vou ouvir.
23. Como ouvinte, quero ser avisado quando o MusicBrainz não tiver link do Spotify e poder colar o link manualmente, para não ficar sem ouvir.
24. Como ouvinte, quero que o link colado tenha prioridade sobre o do MusicBrainz, para corrigir links errados.
25. Como ouvinte, quero marcar com ♥ as faixas que mais gostei, para guardá-las.
26. Como ouvinte, quero que o ♥ dado numa faixa continue valendo quando troco de edição, para não perder favoritas por causa de um remaster.
27. Como ouvinte, quero usar o + ao lado de uma faixa para colocá-la em uma lista existente ou criar uma lista na hora.
28. Como ouvinte, quero que uma faixa possa estar em várias listas.
29. Como ouvinte, quero marcar um álbum como “Quero ouvir”, para lembrar dele depois.

**Registro**

30. Como ouvinte, quero marcar um disco como ouvido, para registrar a escuta.
31. Como ouvinte, quero registrar que ouvi ontem ou na semana passada, para não perder escutas que esqueci de marcar.
32. Como ouvinte, quero dar nota de 0 a 5 estrelas em meias estrelas, para expressar minha opinião com precisão.
33. Como ouvinte, quero que 0 estrelas seja uma nota válida, diferente de “sem nota”, para registrar que detestei.
34. Como ouvinte, quero poder registrar uma escuta sem nota, para avaliar depois.
35. Como ouvinte, quero escrever uma resenha curta do disco.
36. Como ouvinte, quero ver um aviso com “Desfazer” por alguns segundos depois de marcar ouvido, dar ♥ ou nota, para corrigir um toque errado.
37. Como ouvinte, quero que marcar um álbum como ouvido o tire do Quero ouvir.
38. Como ouvinte, quero que nada seja marcado automaticamente, para que o registro reflita só o que eu fiz.

**Crítica, prêmios e estudo**

39. Como ouvinte, quero que a nota da crítica e os prêmios fiquem escondidos até eu dar a minha nota, para não ser influenciado.
40. Como ouvinte, quero ver a média da crítica convertida em estrelas ao lado da minha nota, para comparar na mesma escala.
41. Como ouvinte, quero ver cada fonte da crítica com a nota no formato original (8/10, A−, 92%), para saber de onde veio a média.
42. Como ouvinte, quero ver “sem notas da crítica” quando não houver dados, para não achar que é um erro.
43. Como ouvinte, quero ver os prêmios e indicações do disco depois de avaliar.
44. Como ouvinte, quero ler um estudo do disco depois de avaliar, organizado em contexto, gravação, recepção e legado.
45. Como ouvinte, quero que o estudo venha da Wikipedia em português e, se não houver, da inglesa com um aviso “em inglês”.
46. Como ouvinte, quero que trechos do artigo que não se encaixem nas quatro partes apareçam em “Mais”, para não perder conteúdo.

**Ouvindo agora**

47. Como ouvinte, quero uma tela focada no disco atual, com capa, faixas grandes e ♥, para usar enquanto ouço.
48. Como ouvinte, quero o link do Spotify na tela Ouvindo agora.
49. Como ouvinte, quero um botão “Terminei” que abra a nota e a resenha, para fechar o ritual do disco.
50. Como ouvinte, quero que a tela não apague enquanto o Ouvindo agora estiver aberto, quando o navegador permitir.

**Coleção**

51. Como ouvinte, quero ver em Minhas Músicas todas as faixas com ♥, agrupadas por artista e em ordem cronológica.
52. Como ouvinte, quero copiar Minhas Músicas como texto “Artista — Faixa”, para colar onde quiser.
53. Como ouvinte, quero ver minhas listas de faixas, criar, renomear e apagar listas e remover faixas delas.
54. Como ouvinte, quero ver no Início os artistas e álbuns marcados como Quero ouvir, numa fileira de capas.
55. Como ouvinte, quero ver no Início o próximo disco de cada jornada em andamento, para continuar de onde parei.

**Diário e backup**

56. Como ouvinte, quero ver minhas escutas por data, da mais recente para a mais antiga, com capa, nota e trecho da resenha.
57. Como ouvinte, quero filtrar o diário por ano.
58. Como ouvinte, quero ver a distribuição das minhas notas no ano.
59. Como ouvinte, quero exportar todos os meus dados em JSON, para ter backup.
60. Como ouvinte, quero importar um backup, sabendo que ele substitui tudo, com confirmação antes.
61. Como ouvinte, quero que o app baixe um backup automático do estado atual antes de importar, para não perder nada por engano.

**Uso e qualidade**

62. Como ouvinte, quero que o app funcione em português do Brasil em todos os textos.
63. Como ouvinte, quero que discografias já carregadas abram rápido na segunda vez, sem esperar a rede.
64. Como ouvinte, quero mensagens claras quando estiver sem internet, quando uma API estiver fora ou quando o limite de requisições for atingido.
65. Como ouvinte, quero navegar pelo teclado e que as capas tenham texto alternativo.
66. Como ouvinte, quero copiar o endereço de um artista ou álbum e abri-lo depois direto na mesma tela.
67. Como dono do app, quero testar cada entrega em um ambiente QA antes de ela chegar ao endereço que uso no dia a dia.
68. Como dono do app, quero que os dados do QA nunca se misturem com os meus dados reais.

## Decisões de implementação

**Escopo e entrega**

- A Fase 1 são as 12 issues da lista em [setup-inicial.md](setup-inicial.md), nesta ordem: base do app; cliente do MusicBrainz; regras de domínio; busca de artista; página do artista; banco local; jornada; página do álbum; você × crítica e prêmios; estudo do disco; ouvindo agora; diário e backup.
- Marco usável ao fim da issue 8: publicado em produção e usado de verdade antes das issues 9 a 12.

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
- **Fontes:** MusicBrainz (discografia, edições, faixas, integrantes, links do Spotify), Cover Art Archive (capas), Wikidata (notas da crítica e prêmios), Wikipedia (bio e estudo), ListenBrainz (Primeiras impressões, pelos endpoints de popularidade por artista, sem chave). O Last.fm não entra na Fase 1.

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
- Outras tabelas: jornadas (artista, modo, início), favoritas (♥), listas e itens de lista (só faixas), quero ouvir (álbuns e artistas), links do Spotify colados, configurações.
- Desfazer: marcar ouvido, ♥ e nota mostram um aviso com “Desfazer” por alguns segundos.
- Backup: exporta em JSON todos os dados do usuário, com número de versão do formato, sem o cache. Importar substitui tudo, depois de confirmação e de baixar automaticamente um backup do estado atual.
- Começa do zero: não há importação dos dados do protótipo.

**Telas**

- **Início:** busca; continuar de onde parei (próximo disco de cada jornada); Quero ouvir como fileira de capas.
- **Artista:** cabeçalho fixo (foto, nome, nota média, progresso) e três abas, nesta ordem: Jornada (em destaque), Discografia e Visão geral. A aba aberta ao entrar depende de haver jornada (histórias 5 e 6).
- **Álbum:** capa, data original, tipo, seletor de edição, botão do Spotify, ouvido com data, nota, resenha, Quero ouvir, faixas com ♥ e +. Depois da nota: você × crítica, prêmios e estudo.
- **Ouvindo agora:** capa, faixas grandes com ♥, link do Spotify, “Terminei” (abre nota e resenha), tela acesa via Wake Lock quando suportado. Sem tocador nem controle do Spotify.
- **Minhas Músicas:** faixas com ♥ por artista, em ordem cronológica; copiar lista.
- **Listas:** só listas de faixas; criar, renomear, apagar, remover item; ordem de inclusão.
- **Diário:** escutas por data, filtro por ano, distribuição das 11 notas no ano.
- **Configurações:** exportar e importar backup.

**Visual**

- Mistura de referências: o Musicboard inspira as páginas de artista e álbum; o Letterboxd inspira o Início, o Diário e a forma de avaliar (estrelas grandes, resenha curta). Inspiração de estrutura e sensação, sem copiar marca nem cores.
- A direção é registrada pelo `/impeccable` num documento de design antes da issue 4; o visual do protótipo deixa de ser a base. Cada tela nova passa pelo `/impeccable critique`.

## Decisões de teste

- Um bom teste descreve o que o usuário vê e faz, não como o código está organizado. Refatorar não deve quebrar testes.
- Testes nunca vão à rede: as respostas das APIs ficam gravadas em `tests/fixtures` e são servidas pelo MSW.
- Três pontos de teste, nesta ordem de preferência:
  1. **Telas** (principal): o app renderizado com Testing Library, com MSW servindo fixtures e um IndexedDB falso. Cobre buscar, abrir discografia, marcar ouvido, dar nota, desfazer, ver o próximo disco, importar e exportar.
  2. **Regras de domínio**: funções puras testadas por entrada e saída (tipo de lançamento, original × reedição, progresso, próximo disco, conversão de nota da crítica, normalização do link do Spotify). Cada correção na regra de reedição ganha um fixture real.
  3. **Cliente das APIs**: fila de 1 req/s, validade do cache, `User-Agent` e nova tentativa em 503, com relógio falso para não esperar de verdade.
- Playwright só para um ou dois fluxos completos antes de publicar em PRD (buscar artista → começar jornada → marcar ouvido → ver próximo disco).
- Ainda não há testes no repositório; a issue 1 cria a configuração e o primeiro teste de tela.
- Os testes rodam em cada pull request pelo GitHub Actions; TypeScript em modo estrito, sem `any`.

## Fora do escopo

Ficam para fases seguintes: Em alta, Lançamentos e Recomendações no Início; abas Participações, Prêmios da carreira e Estudo do artista; ranking da discografia, playlist “Melhores de” e ramificações ao completar um artista; trilhas de gênero; login do Spotify (curtir no Spotify, criar e atualizar playlists); app instalável (PWA) e funcionamento offline completo; tags pessoais; fila ordenável do Quero ouvir; Perfil e estatísticas; nota por faixa e aba Álbum › Faixas; listas de álbuns, reordenação e comentário por item; re-escutas na interface; retrospectiva anual; exportação CSV e importação do AOTY; busca nas resenhas; cores da capa; atalhos de teclado; cartão para compartilhar; Last.fm; sincronização entre aparelhos; importação dos dados do protótipo.

## Notas

- **Pendência: regra original × reedição.** Muitos discos anteriores ao streaming só têm link do Spotify numa edição digital lançada anos depois (no MusicBrainz, o *OK Computer* tem link só nas edições de 2016 e 2017). A regra atual marca essas edições como “Reedição” por data, e o app avisaria que o link aponta para uma reedição quando provavelmente é o mesmo disco. O levantamento dos 1000 álbuns mais ouvidos do ListenBrainz ([decisoes/0006](decisoes/0006-levantamento-links-do-spotify.md)) mostrou que isso afeta 21,7% deles (37% do top 100); só 3,1% não têm link nenhum. A correção é uma issue `pendência` a resolver antes da issue 3.
- **Gestão:** esta especificação é o documento de referência; decisões fechadas viram notas curtas em `docs/decisoes/`; pendências e entregas viram issues no GitHub (etiquetas `pendência` e `fase-1`), as entregas criadas pelo `/to-tickets`.
- **Próximos passos do roteiro:** `/egm:egm-review docs/fase-1.md` e, depois, `/to-tickets`.
