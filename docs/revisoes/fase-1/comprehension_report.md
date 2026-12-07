# Etapa 6: teste de compreensão de `docs/fase-1.md`

- **Revisor:** `egm-comprehension`, sem padrão de documento e sem contexto. Ele leu só o `fase-1.md`.
- **Intervalos:** FeatureRange 1–170, DetailedRange 171–276.
- **Sobre os resumos:** ficam no inglês original do revisor, sem alteração. Assim dá para comparar com o que você quis dizer. Os achados vêm depois, em português.

## Paraphrase: FeatureRange (lines 1-170)

The document specifies Phase 1 of "Discoteca". It is derived from a parent spec (especificacao.md) and a `/grill-me` session held on 6 Dec 2026. Closed decisions are stored in `decisoes/`, and open items become GitHub issues labelled `pendência`.

**The problem.** Serious music listeners have no tool that helps them work through an artist's catalogue methodically and keep a record of their reactions:
- Spotify mixes remasters, deluxe editions, compilations and singles out of order, and stores no opinions.
- Musicboard and Letterboxd store ratings but do not guide the listening. They show critics' scores before the user forms an opinion, and they teach nothing about the album.
- An existing single-file HTML prototype (`discoteca.html`) proved the "journey" idea. It has no tests, keeps its data in one browser's localStorage, and has no public URL.

**The solution.** A personal music "hub" with these parts:
- Chronological artist journeys and, later, genre journeys.
- Ratings, plus context about each album and its era.
- Critics' scores hidden until the user has listened, with a per-album reveal and a global setting to always show them.
- A library with statuses (Want to listen, Listening, Listened) and markers (Priority, Abandoned, Archived, Favourite).
- Later phases: profile and analytics, news, an internal community with an optional account, and Spotify integration.

Phase 1 delivers search, the artist journey, the album page, logging a listen with the critique revealed afterwards, album context and study, the library, a diary and backup. It has 14 issues, with a usable published milestone after issue 9.

**The roadmap.** Ten phases, one feature area each, each going through the same cycle. Spotify login comes last and depends on conditions, because Spotify's development mode allows at most 5 users.

**The 93 user stories** cover:
- **Unified search:** instant from the first letter, tolerant of typos and accents, with tabs, the user's own items first, stable result ordering, and a fallback when MusicBrainz is down.
- **Artist page:** a fixed header and Journey / Discography / Overview tabs. The first visit opens on Overview, a returning visit opens on Journey. The discography defaults to official releases, with filters, remasters folded into the original, and generated covers when none exists.
- **Journey modes:** Essential, Complete and Archaeologist, with progress shown as listened ÷ total and the next album being the oldest one not yet heard. A "First impressions" block shows the artist's most-played tracks.
- **Album page:** original tracklist, a direct Spotify link, an edition selector, a manually pasted link that overrides MusicBrainz, a ♥ per track, and adding tracks to lists.
- **Logging:** the listen date can be in the past, half-star ratings run from 0 to 5 with 0 being a valid rating, an optional review, and undo.
- **Critique, context and study:** hidden until listened. Includes a "Na época" ("At the time") block, critics' sources in their original formats, awards, and a Wikipedia-based study split into four parts.
- **Other screens:** a "Now playing" screen, the Library with filters and sorting, My Songs and lists, a Home row, and a Diary with export and import.
- **Quality:** Brazilian Portuguese text, caching, clear error messages, accessibility, deep links, and a QA environment whose data is kept separate.

## Paraphrase: DetailedRange (lines 171-276)

**Delivery.** The 14 issues are ordered (1 base app … 14 diary and backup). The app goes to production after issue 9.

**Environments.**
- Dev runs locally. QA and PRD are both served from GitHub Pages of the public repo `VictorBrLima/discoteca`: PRD from `main` at the site root, QA from the `qa` branch under `/qa/`. One Actions workflow builds and publishes both.
- Pull requests go to `qa`, and the owner decides when to promote to `main`.
- Because QA and PRD share an origin, they use different IndexedDB names. QA shows a banner.
- Routing uses the URL hash (`#`). There are no per-screen HTML mockups.

**Layers.** Screens call hooks. Hooks use `src/api` (remote) and `src/db` (user data). Pure rules live in `src/dominio`.
- A single API client queues calls to MusicBrainz at 1 request per second, sets a User-Agent and retries on 503.
- It keeps a persistent IndexedDB cache with a different time-to-live per data type. TanStack Query only handles loading and error states.
- Sources: MusicBrainz, Cover Art Archive, Wikidata, Wikipedia and ListenBrainz. Last.fm is excluded.

**Search has two layers**, because MusicBrainz is slow and often returns 503:
- A local instant layer: an embedded index of about 1000 artists, albums and songs built from ListenBrainz rankings, plus the user's own data, matched fuzzily.
- A remote MusicBrainz layer: queried after about 0.2 s of no typing, only for the active tab and the latest text, with stale queries dropped. Results are appended below the local ones.
- The doc gives display and ordering rules for each tab. "Original album" for a song means its oldest studio album, or its oldest release if it has none. Live, remix, demo and cover versions are hidden. There is no explicit-content badge.

**Domain rules.** Ported from prototype functions (`kindOf`, `reissueTag` unchanged, `cleanSpotify`, `normScore`):
- Mode definitions, the progress formula and the next-album rule.
- Spotify link priority: pasted link, then the original edition's link, then another edition's link with a warning.
- Critic scores are converted to 0–100, rounded to the nearest 10, and divided by 20.

**User data** (Dexie) is keyed by MusicBrainz IDs:
- A listen belongs to the release group.
- A ♥ belongs to the recording on the original edition, and also stores the album it was given from.
- The preferred edition points to a release.
- Each listen is its own row. The album's current rating is the one on its latest listen.
- Statuses: "Want to listen" and "Listening" are stored. "Listened" is computed from listens and overrides the stored status.
- Markers can be combined. An album is in the Library if it has a status, a marker or a listen.
- Backup is versioned JSON without the cache. Import replaces everything after confirmation and an automatic backup. Nothing is imported from the prototype.

**Opinion first.** Critique, awards and study stay hidden until the album is Listened. The ways around this are the per-album "Reveal critique" button, which is remembered, and the "Always show" setting. Logging a listen triggers the reveal. "Na época" is built from:
- the first paragraph of the article's context section;
- the release year;
- the line-up at that date, from MusicBrainz membership dates;
- what changed since the previous album.

**Screens and visual direction.** The doc describes each screen. Musicboard inspires the artist and album pages, and Letterboxd inspires Home, the Diary and how ratings are entered. `/impeccable` records the design direction before issue 5.

**Testing.**
- Tests are behaviour-focused and never touch the network; MSW serves fixtures.
- Preference order: screen tests (Testing Library with a fake IndexedDB), then pure domain tests, then API-client tests with a fake clock. Playwright is used for one or two end-to-end flows before PRD.
- Tests run in CI. TypeScript is strict, with no `any`.

**Out of scope.** Items are mapped to phases 2–10, plus a list with no phase assigned.

**Notes.** The original-vs-reissue rule wrongly labels late digital editions as reissues. A survey found this affects 21.7% of the top 1000 albums. The fix is GitHub issue #2, to be resolved "before issue 3". The doc then states governance and next steps (`/egm:egm-review`, `/to-tickets`).

---

## Achados

O revisor conseguiu resumir as duas partes, então não há bloqueio. Os resumos batem com a intenção do documento. Ele não entendeu errado nenhum trecho importante, mas encontrou lacunas: 12 Major e 9 Nits.

### 🟡 C-1: Dois esquemas de numeração para "issue 2" e "issue 3"
- **Onde:** linhas 175, 207, 273.
- **Problema:** a linha 175 numera as entregas de 1 a 14, então "issue 2" é o cliente do MusicBrainz. Já a linha 273 chama a correção da reedição de "issue #2" do GitHub, "a resolver antes da issue 3".
- **O que fica sem resposta:** se "issue 3" é a terceira entrega ou a #3 do GitHub, e se a lista de 1 a 14 corresponde aos números do GitHub.
- **Concorda com:** ZO-6 da Etapa 5.

### 🟡 C-2: Contradição sobre quando a regra de reedição é corrigida
- **Onde:** linhas 207 × 273.
- **Problema:** a linha 207 diz que a regra migra "sem mudança"; a linha 273 diz que é corrigida antes da issue 3. Não dá para saber o que a issue 3 entrega.
- **Concorda com:** ZO-4 e IC-1 da Etapa 5.

### 🟡 C-3: As regras migradas do protótipo não são descritas
- **Onde:** linhas 206, 207, 210, 211.
- **Problema:** `kindOf`, `reissueTag` e `normScore` aparecem só pelo nome.
- **O mais grave é o `reissueTag`:** o documento nunca diz o que torna uma edição "original" ou "reedição". Essa decisão afeta o seletor de edição, a identidade do ♥, a prioridade do link do Spotify e o agrupamento de remasters (história 24).
- **Também falta:** o `normScore` não diz como "A−" vira um número de 0 a 100.
- **Consequência:** sem o protótipo, não dá para raciocinar sobre nenhum desses comportamentos.

### 🟡 C-4: "Discos oficiais" contradiz os filtros da discografia
- **Onde:** linhas 55, 71–72, 200.
- **Problema:**
  - A linha 200 define "oficiais" como estúdio, EP e ao vivo.
  - A história 22 mostra só discos oficiais por padrão, mas a história 23 oferece filtros para ligar EPs e ao vivo, que pela linha 200 já apareceriam.
  - A história 9 não diz se EPs e discos ao vivo entram na busca.
- **Outra ambiguidade:** "oficial" também se confunde com o status "Official" do MusicBrainz, que é outro conceito.

### 🟡 C-5: As regras de ordenação das músicas se contradizem
- **Onde:** linhas 57–58, 201.
- **Problema:** a história 11 diz que as versões originais vêm "antes de qualquer outra". Mas a história 12 e a linha 201 escondem as versões ao vivo, os remixes, as demos e as regravações. Sobra a pergunta: quais versões não originais ficam para vir depois?
- **Também faltam:** o que é "original" para uma música, em oposição a uma gravação, e como a identidade de uma música é definida para agrupar as gravações.

### 🟡 C-6: A identidade do ♥ entre edições está subespecificada
- **Onde:** linhas 94, 217.
- **Problema:** o ♥ pertence à gravação da edição original. O documento não diz como um ♥ dado numa faixa de remaster volta para essa gravação. Remasters podem ter IDs de gravação diferentes, e faixas bônus podem nem existir no original.

### 🟡 C-7: Editar a nota depois e re-escutas não estão definidos
- **Onde:** linhas 47, 219, 269.
- **O que falta:**
  - A história 47 permite registrar sem nota "para avaliar depois", mas não diz como a nota é dada depois.
  - Se a escuta mais recente não tem nota, o documento não diz se o álbum mostra "sem nota" ou a nota anterior.
  - Re-escutas ficam para depois na interface, então não se sabe o que acontece ao registrar de novo um álbum já Ouvido.

### 🟡 C-8: "Ouvindo agora" não tem ponto de entrada nem definição de "disco atual"
- **Onde:** linhas 128–131, 242.
- **O que falta:**
  - Como o usuário chega a essa tela.
  - Qual disco ela mostra: o próximo da jornada, o que tem status Ouvindo ou o da página de onde o usuário veio.
  - Se abrir a tela muda o status para Ouvindo. A história 51 diz que nada é automático.
- **Concorda com:** ZO-10 da Etapa 5.

### 🟡 C-9: Algumas histórias não têm issue dona
- **Onde:** linhas 175, 144–150.
- **Problema:** a lista das 14 issues não tem lugar claro para Minhas Músicas, as listas de faixas, a tela Início (histórias 76 a 80) e as Configurações. O resumo da linha 24 também omite o Ouvindo agora e as listas.

### 🟡 C-10: O que fica oculto e o que é revelado é inconsistente
- **Onde:** linhas 17, 52–54, 113–116, 232–234, 240.
- **Problema:**
  - A linha 232 esconde crítica, prêmios e estudo. A linha 240 inclui também o "Na época" entre o que aparece depois de ouvir.
  - O botão se chama "Revelar crítica", e não fica claro se ele também revela os prêmios e o estudo. A mesma dúvida vale para a configuração "Sempre mostrar a crítica".
  - Ao apagar a última escuta, não se sabe se a crítica volta a ficar oculta.

### 🟡 C-11: A divisão do estudo da Wikipedia em quatro partes não está especificada
- **Onde:** linhas 61–63, 234.
- **O que falta:**
  - como as seções do artigo viram contexto, gravação, recepção e legado, em português e em inglês;
  - o que conta como a "seção de contexto" que o "Na época" cita;
  - o que acontece se o artigo em português existe mas não tem essa seção.
- **Concorda com:** ZO-5 da Etapa 5.

### 🟡 C-12: O marcador Abandonado não tem comportamento definido
- **Onde:** linhas 18, 70, 224.
- **Problema:** Prioridade muda a ordem no Início e Arquivado esconde o álbum. Abandonado não tem efeito declarado, por exemplo na jornada ou na escolha do próximo disco.
- **Pergunta relacionada:** também não se sabe se um álbum Arquivado ainda pode ser o próximo disco de uma jornada.
- **Concorda com:** ZO-9 da Etapa 5.

### 🟢 C-13: A "nota média" do artista não está definida
- **Onde:** linhas 65, 239.
- **O que falta:** se a média usa todos os discos com nota ou só os do modo, como entram os discos sem nota e se ela aparece em meias estrelas.

### 🟢 C-14: O índice de busca é "embutido" e também "baixado"
- **Onde:** linha 196.
- **O que falta:** se o índice vem no pacote do app ou é buscado à parte. "Atualizado de tempos em tempos" não diz quem atualiza nem com que frequência.

### 🟢 C-15: A "primeira tela" aparece em issues diferentes
- **Onde:** linhas 251 × 262.
- **Problema:** a linha 251 diz que a issue 5 é a primeira tela; a linha 262 diz que a issue 1 cria o primeiro teste de tela.

### 🟢 C-16: Os comandos do projeto não são explicados
- **Onde:** linhas 3, 28, 251, 274–275.
- **Problema:** `/grill-me`, `/impeccable`, `/impeccable critique`, `/to-tickets` e `/egm:egm-review` aparecem sem dizer o que são nem o que produzem.

### 🟢 C-17: Algumas histórias usam termos vagos
- **O que falta:**
  - quanto dura "por alguns segundos" do Desfazer (linhas 49, 226);
  - se a história 44 aceita qualquer data passada ou só atalhos como "ontem" e "semana passada";
  - quantas faixas e álbuns as Primeiras impressões mostram (linha 30);
  - onde ficam os discos sem nota quando a Biblioteca é ordenada por nota (linha 75).

### 🟢 C-18: "Usuário" é ambíguo
- **Onde:** linha 182.
- **Problema:** em "o usuário testa no QA", a palavra se refere ao dono do app, mas o resto do documento usa "ouvinte" e "dono do app".

### 🟢 C-19: Nomes não definidos
- **O que falta:** a sigla AOTY (linha 269) nunca é explicada, e a playlist "Melhores de" (linha 267) não aparece na tabela do roteiro.

### 🟢 C-20: Escopo e fora do escopo se sobrepõem
- **Onde:** linhas 61, 90 × 269.
- **Problema:** "atalhos de teclado" está fora do escopo, mas Enter abre o primeiro resultado e a navegação por teclado é exigida. A diferença entre as duas coisas não está escrita.

### 🟢 C-21: Limites de requisição das outras APIs
- **Onde:** linhas 89, 190, 201.
- **Problema:** só o MusicBrainz tem fila. A história 89 fala em atingir o limite de requisições, mas o documento não diz se ListenBrainz, Wikidata e Wikipedia têm limite, nem se a consulta de popularidade em lote tem.
