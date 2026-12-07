<!--
Proposta para substituir as linhas 221 a 322 de docs/fase-1.md (de "## Decisões de implementação" até o fim).
Trechos marcados com ⟨PENDENTE Item E-n⟩ dependem de uma decisão sua; o texto ao lado é a recomendação.
-->

## Decisões de implementação

### Escopo e entrega

Esta é a lista de referência das entregas. A tabela de `setup-inicial.md` aponta para cá. Os arquivos de cada entrega e os casos de teste detalhados ficam no plano da sessão de cada issue (ritual em `setup-inicial.md`). Esse plano segue o esquema e as regras abaixo, que valem para todas as entregas.

| Entrega | Conteúdo | Histórias | Depende de | Provisório até |
| --- | --- | --- | --- | --- |
| F1-1 Base do app | Rotas com `#`, layout provisório, Tailwind, Vitest com Testing Library, MSW, `fake-indexeddb` e `@testing-library/user-event`, `strict` explícito no `tsconfig`, regra contra `any` no oxlint, workflow de publicação de QA e PRD, faixa QA | 87, 91–93 | — | Layout definitivo vem do `DESIGN.md`, antes da F1-5 |
| F1-2 Cliente das APIs | Fila do MusicBrainz, novas tentativas, cache, erros e mensagens | 88, 89 | F1-1 | — |
| F1-3 Regras de domínio | Tipo de lançamento, original × reedição (comportamento atual), edição original, datas, progresso, próximo disco, link do Spotify, nota da crítica | — | F1-1 | Correção da #2 antes da F1-9 |
| F1-4 Índice de busca | Script e arquivo do índice local (artistas e álbuns) | — | F1-2 | Músicas entram no índice na F1-15 |
| F1-5 Busca | Início com a busca e as abas Artistas e Álbuns | 1–9, 14, 15 | F1-3, F1-4 | A camada “itens do usuário” começa vazia; F1-7 (escutas e status), F1-8 (jornadas) e F1-9 (♥) acrescentam suas fontes |
| F1-6 Página do artista | Cabeçalho, Discografia, Visão geral com a ficha e a bio oculta | 16, 17, 20–25 | F1-3, F1-5 | Nota média na F1-7; progresso e “Começar jornada” na F1-8; revelar a bio na F1-11 |
| F1-7 Banco local | Esquema, escutas, status e marcadores, painel de registro aberto pela discografia, desfazer (escuta e nota), Configurações com exportação, armazenamento persistente | 43–51, 68–72, 84 | F1-6 | ♥ e seu desfazer na F1-9 |
| F1-8 Jornada | Modos, progresso, próximo disco, Primeiras impressões, “Começar jornada”, “Continuar de onde parei” no Início | 18, 19, 26–32, 80 | F1-7 | — |
| F1-9 Página do álbum | Edições, Spotify, ♥, +, Minhas Músicas e Listas, status e marcadores no álbum, painel de registro | 33–42, 76–78 | F1-8, #2 | — |
| F1-10 Biblioteca | Tela, filtros, ordenação, fileira Quero ouvir no Início | 73–75, 79 | F1-9 | — |
| F1-11 Você × crítica | Notas e prêmios do Wikidata, revelação por pop-up e pela configuração, revelar a bio | 52–54, 57–60 | F1-9 | — |
| F1-12 Estudo e “Na época” | Estudo pela Wikipedia, bloco “Na época” | 55, 56, 61–63 | F1-11 | — |
| F1-13 Ouvindo agora | Tela focada no disco | 64–67 | F1-9 | — |
| F1-14 Diário e importação | Diário, importação do backup, lembrete de backup | 81–83, 85, 86 | F1-7 | — |
| F1-15 Aba Músicas | Músicas no índice local e na busca, com as regras decididas no planejamento da entrega | 10–13 | F1-14 | — |

### Ambientes e publicação

- **Três ambientes:** Dev (servidor local), QA e PRD. Os dois últimos ficam no GitHub Pages do repositório público `VictorBrLima/discoteca`: PRD em `/discoteca/`, a partir do branch `main`, e QA em `/discoteca/qa/`, a partir do branch `qa`.
- **Modo do Vite:** escolhe o ambiente no build (`vite build --mode qa`). Ele define:
  - o `base`;
  - o nome do banco do usuário (`discoteca` / `discoteca-qa`);
  - o nome do banco do cache (`discoteca-cache` / `discoteca-qa-cache`);
  - a faixa “QA” no topo.
- **Workflow:** um único workflow do GitHub Actions dispara em push para `main` ou `qa`. Ele faz checkout dos dois branches, gera os dois builds, põe o do QA na subpasta `qa/` e publica tudo junto no GitHub Pages.
- **Fluxo de trabalho:** o pull request de cada issue vai para `qa`. Depois do merge, o dono do app testa no QA. A promoção `qa → main` é decisão dele.
- **Rotas com `#`:** o GitHub Pages não serve rotas de aplicação de página única ([0002](../../decisoes/0002-rotas-com-hash.md)). As rotas:

  | Rota | Tela |
  | --- | --- |
  | `#/` | Início |
  | `#/artista/<mbid>` | Artista, na aba escolhida pelas histórias 18 e 19 |
  | `#/artista/<mbid>/<aba>` | Artista na aba `jornada`, `discografia` ou `visao-geral` |
  | `#/album/<release-group>` | Álbum, na edição preferida ou na original |
  | `#/album/<release-group>?edicao=<release>&faixa=<recording>` | Álbum numa edição, com a faixa destacada |
  | `#/ouvindo/<release-group>` | Ouvindo agora |
  | `#/biblioteca` | Biblioteca |
  | `#/minhas-musicas` | Minhas Músicas |
  | `#/listas` e `#/listas/<id>` | Listas |
  | `#/diario?ano=<ano>` | Diário |
  | `#/configuracoes` | Configurações |

- **Sem protótipos HTML por tela:** a aprovação visual acontece no QA.

### Camadas

- **Fluxo de dados:**
  - As telas pedem dados a hooks.
  - Os hooks usam `src/api` (dados remotos) e `src/db` (dados do usuário). As leituras do banco usam `useLiveQuery`, do `dexie-react-hooks`.
  - As regras puras ficam em `src/dominio`.
  - As rotas usam `createHashRouter`, do React Router.
  - O `vite-plugin-pwa`, já instalado, fica desligado até a Fase 7.
- **Cliente das APIs (F1-2).** Toda chamada externa passa por ele.
  - **Fila do MusicBrainz:**
    - fila única de 1 req/s para todas as chamadas ao MusicBrainz;
    - duas prioridades: alta (busca e tela visível) e baixa (pré-carga e revalidação);
    - pedidos de uma tela que o usuário deixou são cancelados com `AbortSignal`, e buscas antigas saem da fila.
  - **Outras fontes:** Wikipedia, Wikidata, ListenBrainz e Cover Art Archive não passam por essa fila, mas usam o mesmo cache e a mesma política de nova tentativa.
  - **Nova tentativa:**
    - até 4 tentativas para 503, 429, outros 5xx e erro de rede;
    - a espera é de 3 s × número da tentativa, ou o tempo do `Retry-After` quando ele vier;
    - cada nova tentativa volta à fila;
    - é a política de `scripts/levantamento-spotify.mjs`;
    - o TanStack Query roda com `retry: false`, para não multiplicar as tentativas.
  - **Erro final:** `ErroApi`, com tipo `sem-rede`, `fora` ou `limite` (ver Erros).
  - **Identificação:** navegadores não deixam o `fetch` definir o `User-Agent`. A F1-2 começa conferindo, na documentação atual, como um cliente de navegador se identifica no MusicBrainz e na Wikimedia (a Wikimedia aceita o cabeçalho `Api-User-Agent`), e ajusta a regra do `CLAUDE.md` com o resultado. O identificador é `Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)`.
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
      | Wikipedia e Wikidata | 30 dias |

    - as capas são imagens do Cover Art Archive e ficam no cache do próprio navegador;
    - a validade diz quando atualizar, não quando apagar: se a rede falha, o app serve o dado vencido e avisa.
  - **Edições de um álbum:**
    - uma consulta paginada (`release?release-group=<id>&inc=url-rels+release-groups&limit=100`), como no levantamento [0006](../../decisoes/0006-levantamento-links-do-spotify.md), em vez de uma consulta por edição;
    - as faixas (`inc=recordings`) só da edição exibida.
- **Fontes:**

  | Fonte | O que fornece |
  | --- | --- |
  | MusicBrainz | Busca, discografia, edições, faixas, integrantes, links do Spotify |
  | Cover Art Archive | Capas |
  | Wikidata | Notas da crítica, prêmios e foto do artista (propriedade P18, servida pelo Wikimedia Commons; sem foto, iniciais) |
  | Wikipedia | Bio, estudo e bloco “Na época” |
  | ListenBrainz | Primeiras impressões e popularidade das músicas, sem chave |

  O Last.fm não entra na Fase 1.
- **Erros (história 89):**
  - Cada tela mostra o que tiver em cache e a mensagem numa faixa no topo.
  - Sem nada em cache, a mensagem ocupa o lugar do conteúdo, com o botão “Tentar de novo”.
  - As mensagens:

    | Tipo | Mensagem |
    | --- | --- |
    | `sem-rede` | “Sem internet. Mostrando o que já estava salvo.” |
    | `fora` | “O <fonte> não respondeu. Tente de novo em alguns minutos.” |
    | `limite` | “Muitas consultas seguidas. Aguarde alguns segundos.” |

### Termos

- **Disco original:** o filtro padrão (história 22). É o primeiro lançamento de cada álbum de estúdio, sem versões deluxe, ao vivo ou remaster.
- **Edição original de um álbum:** a edição (release) que o app mostra por padrão. A regra está em Regras de domínio.
- **Álbum de origem de uma música:** o álbum de estúdio mais antigo em que a gravação aparece; sem álbum de estúdio, o lançamento mais antigo.
- **Versão original de uma música:** a gravação que não é ao vivo, remix, demo nem regravação.

### Busca

Ver [0007](../../decisoes/0007-busca-em-duas-camadas.md). O MusicBrainz sozinho não sustenta uma busca fluida. Medido em 6 dez 2026, cada busca levou de 0,5 s a 1,2 s, e metade das tentativas voltou “servidor ocupado” (503), além do limite de 1 req/s. Por isso a busca tem duas camadas.

- **Índice local (F1-4):**
  - **Geração:** o script `scripts/gerar-indice.mjs` reaproveita a paginação do ranking do ListenBrainz de `scripts/levantamento-spotify.mjs` e gera `public/indice-busca-<AAAA-MM-DD>.json`.
  - **Conteúdo:** até 1000 artistas e 1000 álbuns; as 1000 músicas entram na F1-15. Cada item tem MBID, nome, nome sem acentos, artista, ano e posição no ranking.
  - **Atualização:** o dono do app roda o script de novo quando quiser.
  - **Download:** o app baixa o arquivo na primeira busca, a partir de `import.meta.env.BASE_URL` (que funciona também em `/qa/`), e o guarda no banco do cache. Quando a data no nome do arquivo muda, a cópia guardada é trocada.
  - **Alternativa:** se o ranking de artistas ou de músicas estiver bloqueado, o índice usa os álbuns e os artistas desses álbuns (ver Riscos).
- **Camada local:** o índice e os itens do usuário. Os itens do usuário são:
  - artistas com jornada ou Quero ouvir;
  - discos com escuta ou status;
  - faixas com ♥;
  - resultados que o usuário abriu antes. “Buscas anteriores” são esses resultados, não o texto digitado.
- **Comparação tolerante:**
  - o texto é comparado em minúsculas, sem acentos e sem pontuação, casando pelo início das palavras;
  - aceita 1 erro (letra trocada, faltando, sobrando ou invertida) em termos de 4 a 7 letras, e 2 erros a partir de 8;
  - caso de aceite: “Beyonse” e “Beyonce” acham “Beyoncé”;
  - não usa biblioteca: 3000 itens cabem no limite de 100 ms.
- **Camada MusicBrainz:**
  - consultada depois de 0,2 s sem digitação, só para a aba ativa e só para o texto mais recente;
  - as buscas antigas saem da fila;
  - trocar de aba consulta aquele tipo;
  - traz até 25 resultados, que entram abaixo dos locais sem deslocá-los, com linhas de esqueleto enquanto chegam;
  - resultados com um MBID já mostrado são descartados.
- **Abas:** Artistas (padrão) | Álbuns | Músicas (a partir da F1-15). Enter abre o primeiro resultado da aba ativa.
- **Ordem dos resultados:**
  1. itens do usuário;
  2. relevância: a nota `score` da busca do MusicBrainz e, para itens locais, a qualidade do casamento;
  3. popularidade: a posição no índice. Itens que só vieram do MusicBrainz não têm popularidade e mantêm a ordem dele.
- **O que cada aba mostra:**
  - **Artistas:** foto ou iniciais, nome, país • tipo, desambiguação.
  - **Álbuns:** capa, nome, ano • artista; só discos originais. Clicar abre a página do álbum.
  - **Músicas (F1-15, depois do marco):** as regras (agrupamento das gravações, álbum de origem, versões escondidas e ordem) são decididas no planejamento dessa entrega, com o app já em uso. Até lá, a aba não aparece.
- **Sem selo de faixa explícita:** o MusicBrainz não fornece esse dado.

### Regras de domínio

Migradas do protótipo, com testes.

- **Tipo de lançamento:** usa a classificação do protótipo (`kindOf`): estúdio, EP, single, ao vivo, coletânea, trilha, remix, demo e outros.
  - Os tipos secundários do MusicBrainz têm precedência sobre o primário, nesta ordem: Live, Compilation, Soundtrack, Remix/DJ-mix, Demo.
  - Outros tipos secundários (Mixtape/Street, Interview, Spokenword) viram “outros”.
- **Original × reedição:**
  - A F1-3 migra o `reissueTag` sem mudança, com testes que travam o comportamento atual. Ele já serve para agrupar as reedições dentro do disco original na linha do tempo.
  - A correção da pendência #2, que trata do aviso de link de reedição, entra como mudança própria antes da F1-9, a primeira entrega que mostra esse aviso. Foi o decidido em [0006](../../decisoes/0006-levantamento-links-do-spotify.md): corrigir “antes de ir para a interface”.
  - Cada correção ganha um fixture real. A saída do levantamento 0006 (`scripts/saida/`) já tem os casos.
- **Edição original de um álbum:** entre as edições com status Official (se não houver nenhuma, entre todas), a mais antiga sem marca de reedição; se nenhuma estiver sem marca, a mais antiga.
  - Empate de data: vence a que tem link do Spotify, depois a ordem do MusicBrainz.
  - Edições repetidas (mesmo título, desambiguação, ano e link) contam uma vez.
  - O seletor mostra até 30 edições.
- **Datas:**
  - Datas parciais completam para o primeiro dia: “1997” vale 1997-01-01.
  - Empate de data: título em ordem alfabética.
  - Discos sem data ficam no fim e contam no total do modo.
  - Discos ainda não lançados não contam no total e não viram próximo disco.
  - A discografia carrega até 600 álbuns por artista (6 páginas).
- **Modos da jornada:** Essencial = estúdio; Completo = estúdio + EP + ao vivo; Arqueólogo = todos os tipos.
- **Progresso:** discos do modo com escuta ÷ total de discos do modo.
- **Próximo disco:** o mais antigo do modo sem escuta e sem os marcadores Abandonado ou Arquivado. Os pulados continuam no total do modo.
- **Link do Spotify:**
  - **Normalização:** pela regra do protótipo (`cleanSpotify`). Ela aceita `open.spotify.com/album/…`, com ou sem `intl-xx`, e `spotify:album:…`, ignora parâmetros como `?si=` e devolve sempre `https://open.spotify.com/album/<id>`. Um link inválido não é aceito.
  - **Escolha do botão, nesta ordem:**
    1. o link colado para a edição exibida;
    2. o link do MusicBrainz da edição exibida;
    3. se a edição exibida for a original e não tiver link, o da edição mais antiga que tiver, com aviso de qual edição é.
  - O link colado fica guardado por edição.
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
| `escutas` | `id` (UUID) | `albumId` (release group), `data` (AAAA-MM-DD, até hoje), `nota` (0 a 5 em passos de 0,5, ou ausente), `resenha` (ou ausente), `retrato` (álbum), `criadoEm`, `alteradoEm` |
| `jornadas` | `artistaId` | `modo` (`essencial`, `completo` ou `arqueologo`), `inicio`, `proximo` (retrato do próximo disco), `criadoEm`, `alteradoEm` |
| `biblioteca` | `albumId` | `status` (`quero-ouvir`, `ouvindo` ou ausente), `marcadores` (lista com `prioridade`, `abandonado`, `arquivado`, `favorito`), `edicaoPreferida` (release), `retrato` (álbum), `criadoEm`, `alteradoEm` |
| `favoritas` | `id` (UUID) | `gravacaoId`, `albumId`, `edicaoId`, `retrato` (faixa), `criadoEm` |
| `listas` | `id` (UUID) | `nome`, `criadoEm`, `alteradoEm` |
| `itensLista` | `id` (UUID) | `listaId`, `gravacaoId`, `albumId`, `retrato` (faixa), `criadoEm` (define a ordem de inclusão) |
| `artistasQueroOuvir` | `artistaId` | `retrato` (nome do artista), `criadoEm` |
| `linksSpotify` | `edicaoId` | `albumId`, `url`, `criadoEm` |
| `revelacoes` | `alvo` (`disco:<id>` ou `artista:<id>`) | `criadoEm` |
| `buscasAbertas` | `id` (UUID) | `tipo` (`artista`, `album` ou `musica`), `alvoId`, `retrato`, `criadoEm` |
| `configuracoes` | `chave` | `valor`: `sempreMostrarCritica`, `ultimaExportacao`, `lembreteAdiadoAte`, `persistencia` |

**Identificadores e datas**
- Registros que podem se repetir (escutas, favoritas, listas, itens de lista, buscas abertas) usam UUID (`crypto.randomUUID()`).
- Registros que existem um por item usam o ID do MusicBrainz como chave.
- Datas de registro em ISO 8601.
- A escuta pertence ao álbum (release group); trocar de edição não perde a escuta.
- Excluir apaga o registro. Marcas de exclusão, necessárias para juntar dados de vários aparelhos, ficam para a Fase 8.

**Retratos**
- **Retrato de álbum:** título, artista, `artistaId`, ano original e `albumId`. A capa vem do Cover Art Archive pelo release group.
- **Retrato de faixa:** título, posição e o retrato do álbum.
- São cópias para exibir sem rede, gravadas quando o registro é criado e atualizadas sempre que o app recarrega o álbum. A fonte continua sendo o MusicBrainz, e vale o dado mais novo.
- O retrato do próximo disco da jornada é recalculado ao registrar uma escuta e ao recarregar a discografia. Assim o “Continuar de onde parei” do Início não depende da rede.

**♥**
- o ♥ fica na gravação clicada, com o álbum e a edição;
- aparece em qualquer edição que tenha a mesma gravação;
- sem gravação em comum, casa pelo título normalizado dentro do álbum: minúsculas, sem acentos e sem sufixos como “- Remastered 2011” ou “(Remaster)”;
- Minhas Músicas mostra todos os ♥, inclusive os de faixas bônus;
- itens de lista usam a mesma chave.

**Nota e escutas**
- A nota vai de 0 a 5 em meias estrelas (11 valores). Zero é nota válida; “sem nota” é a ausência de nota.
- A nota atual de um álbum é a da escuta mais recente que tem nota. “Mais recente” é pela data da escuta; no empate, pela data de criação.
- A data de uma escuta é um dia e não pode ser no futuro.
- Marcar como ouvido um disco que já está Ouvido abre a escuta existente para edição. Re-escutas ficam para depois.

**Status e marcadores** (ver [0009](../../decisoes/0009-status-e-marcadores.md))
- O status guardado é Quero ouvir ou Ouvindo. Ouvido é calculado: um álbum com pelo menos uma escuta é Ouvido, e isso vence o status guardado. Apagar a última escuta devolve o status guardado.
- Os marcadores são combináveis.
- Um álbum está na Biblioteca quando tem status, marcador ou escuta.

**Desfazer:** marcar como ouvido, dar ♥ e dar nota mostram um aviso com “Desfazer” por 5 segundos.

**Armazenamento persistente:** o app pede ao navegador na primeira gravação. Se o navegador recusar, as Configurações mostram um aviso.

**Lembrete de backup (F1-14):** quando a última exportação tiver mais de 30 dias e houver registros novos desde então, aparece no Início uma faixa discreta com “Exportar agora” e “Depois”. “Depois” adia o lembrete por 7 dias.

**Backup**
- **Formato:** `{ "formato": "discoteca-backup", "versao": 1, "exportadoEm": "<ISO 8601>", "dados": { "<tabela>": [ … ] } }`. Inclui todas as tabelas acima e nunca o cache.
- **Nome do arquivo:** `discoteca-backup-AAAA-MM-DD.json`.
- **Exportação:** desde a F1-7.
- **Importação (F1-14), nesta ordem:**
  1. escolher o arquivo;
  2. validar o arquivo inteiro (formato, versão conhecida, campos e tipos de cada tabela). Se algo falhar, o app para com uma mensagem, sem tocar nos dados;
  3. confirmar;
  4. baixar automaticamente o backup do estado atual;
  5. substituir tudo numa única transação.

**Migrações:** cada mudança de esquema é uma nova versão do Dexie, com teste, a partir da F1-7. O banco começa vazio: não há importação dos dados do protótipo.

### Opinião primeiro

Ver [0008](../../decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) e [0010](../../decisoes/0010-decisoes-da-revisao-da-fase-1.md).

- **O que fica oculto:** a lista é fechada. De um disco: notas da crítica, prêmios, estudo e bloco “Na época”. De um artista: a bio.
- **Quando o disco libera:** o conteúdo do disco aparece quando o álbum é Ouvido. Ao registrar uma escuta, com nota ou sem, aparece a revelação: você × crítica, prêmios e o bloco “Na época”, com link para o estudo completo.
- **Quando a bio libera:** na primeira escuta de qualquer disco do artista. Antes disso, quem cai na Visão geral vê a ficha (origem, início, integrantes, gêneros) e o botão “Revelar bio”.
- **Como revelar antes:**
  - o botão “Revelar”, no item, pede confirmação num pop-up, vale só para aquele disco ou artista e a revelação fica guardada em `revelacoes`;
  - a configuração “Sempre mostrar a crítica” libera tudo.
- **Bloco “Na época”, em partes. Cada parte some sem erro se faltar o dado:**
  - **Contexto:** o primeiro parágrafo da parte “Contexto” do estudo; sem essa parte, o primeiro parágrafo do artigo.
  - **Ano de lançamento.**
  - **Formação na data do disco:** pelas relações de integrante do MusicBrainz, com datas. Integrantes sem datas ficam fora da formação e da comparação.
  - **O que mudou desde o disco anterior:** anos de intervalo, quem entrou e quem saiu. O disco anterior é o anterior no modo da jornada; sem jornada, o álbum de estúdio anterior.

### Estudo do disco (F1-12)

- **Artigo:** achado pelo Wikidata do release group, pelo link do MusicBrainz para o Wikidata ou pela propriedade P436. Usa o artigo em português; se não houver, o em inglês, com o aviso “em inglês”.
- **Texto:** vem da API de extratos da Wikipedia, em texto puro com os títulos de seção. Nenhum HTML do artigo é inserido na página, o que resolve o risco de XSS.
- **Seções:** os títulos são comparados sem acentos e sem maiúsculas, pelo início.

  | Parte | Títulos em português | Títulos em inglês |
  | --- | --- | --- |
  | Contexto | Antecedentes, Contexto, Histórico, Concepção | Background, History, Conception |
  | Gravação | Gravação, Produção, Composição | Recording, Production, Composition, Writing |
  | Recepção | Recepção, Recepção crítica, Lançamento | Reception, Critical reception, Release |
  | Legado | Legado, Impacto, Influência | Legacy, Impact, Influence |

  Lista de faixas, créditos, paradas, certificações, referências, ligações externas e notas são ignorados. O resto vai para “Mais”.
- **Wikidata (F1-11):**
  - Os rótulos de prêmios e fontes vêm em português, com o inglês como reserva.
  - A consulta reaproveita a do protótipo: P444 para notas, prêmios ganhos e indicações.
  - Uma indicação some quando o mesmo prêmio foi ganho.
  - Uma nota repetida da mesma fonte conta uma vez.

### Telas

- **Início:**
  - a busca, com o menu de resultados em abas;
  - “Continuar de onde parei”: o retrato do próximo disco de cada jornada;
  - a fileira Quero ouvir: discos e artistas, com Prioridade primeiro;
  - o lembrete de backup, quando for o caso.
- **Artista:**
  - cabeçalho fixo com foto, nome, nota média e progresso;
  - três abas, nesta ordem: Jornada (primeira e em destaque), Discografia e Visão geral;
  - a aba aberta ao entrar depende de haver jornada (histórias 18 e 19).
- **Álbum:** capa, data original, tipo, seletor de edição, botão do Spotify, botão “Ouvindo agora”, ouvido com data, nota, resenha, status e marcadores, e faixas com ♥ e +. Depois de ouvido, ou revelado: você × crítica, prêmios, “Na época” e estudo.
- **Biblioteca:**
  - álbuns em grade de capas ou lista;
  - filtros por status (Quero ouvir, Ouvindo, Ouvido) e por marcador, com contagem e combinados com “e”;
  - ordenação por última escuta, nota, artista ou ano, com os itens sem nota ou sem escuta no fim;
  - os arquivados só aparecem no filtro próprio.
- **Ouvindo agora:**
  - aberta pelo botão na página do álbum, mostra aquele disco e não muda nenhum status;
  - capa, faixas grandes com ♥, link do Spotify e “Terminei”, que abre nota e resenha;
  - a tela fica acesa via Wake Lock, quando o navegador suporta;
  - não tem tocador nem controle do Spotify.
- **Minhas Músicas:**
  - todos os ♥, agrupados por artista em ordem alfabética;
  - dentro de cada artista, na ordem de lançamento dos álbuns e de posição das faixas;
  - botão para copiar a lista como “Artista — Faixa”.
- **Listas:** só listas de faixas, na ordem de inclusão. Dá para criar, renomear, apagar e remover itens.
- **Diário:** escutas por data, filtro por ano e distribuição das 11 notas no ano. Cada escuta pode ser editada ou apagada.
- **Configurações:**
  - exportar e importar o backup;
  - “Sempre mostrar a crítica”, que vale para discos e bios;
  - o aviso de armazenamento não persistente, quando houver.

### Visual

- **Referências:** o Musicboard inspira as páginas de artista e de álbum. O Letterboxd inspira o Início, o Diário e a forma de avaliar (estrelas grandes, resenha curta). A inspiração é de estrutura e sensação, sem copiar marca nem cores.
- **Documento de design:** o `/impeccable` registra a direção em `DESIGN.md`, na raiz do repositório, antes da F1-5. O protótipo deixa de ser referência visual, e o layout da F1-1 é provisório. Cada tela nova passa pelo `/impeccable critique`.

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
     - status calculado a partir das escutas;
     - formação na data do disco e mudanças desde o anterior;
     - ordenação dos resultados de busca (e agrupamento das músicas, a partir da F1-15);
     - álbum de origem de uma música (F1-15);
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
- **Playwright:** um fluxo completo (buscar artista → começar jornada → marcar como ouvido → ver o próximo disco), rodado localmente antes de promover `qa → main`.
- **Integração contínua:** os testes rodam em cada pull request pelo GitHub Actions.

## Notas

- **Pendência: regra original × reedição.** Muitos discos anteriores ao streaming só têm link do Spotify numa edição digital lançada anos depois. No MusicBrainz, o *OK Computer* tem link só nas edições de 2016 e 2017. A regra atual marca essas edições como “Reedição” por data, e o app avisaria que o link aponta para uma reedição quando provavelmente é o mesmo disco. O levantamento dos 1000 álbuns mais ouvidos do ListenBrainz ([0006](../../decisoes/0006-levantamento-links-do-spotify.md)) mostrou que isso afeta 21,7% deles (37% do top 100); só 3,1% não têm link nenhum. A correção é a issue [#2](https://github.com/VictorBrLima/discoteca/issues/2) (`pendência`), a resolver antes da F1-9.
- **Gestão:** decisões fechadas viram notas curtas em `docs/decisoes/`. Pendências e entregas viram issues no GitHub, com as etiquetas `pendência` e `fase-1`. As entregas são criadas pelo `/to-tickets` a partir da tabela de Escopo e entrega.
