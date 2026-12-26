# Passagem de sessão (25/12/2026)

Nota para começar uma sessão nova, na nuvem ou na máquina local, sem o histórico do chat anterior. Vale o que está aqui e no [CLAUDE.md](../CLAUDE.md); onde divergirem, vale o CLAUDE.md.

## Onde as coisas estão

| Ambiente | Branch | O que tem |
| --- | --- | --- |
| Produção, https://victorbrlima.github.io/discoteca/ | `main` | Fases 1 a 10 e a crítica de design. A última promoção foi o PR #93. |
| QA, https://victorbrlima.github.io/discoteca/qa/ | `qa` | O mesmo código da `main`. |

### PRs para o `qa`

Os PRs #78 a #92 já estão em produção. O PR das decisões [0058](decisoes/0058-resenha-sem-limite-explorar-e-volta-do-login.md) (resenha sem limite, Explorar e a volta do login) e [0059](decisoes/0059-vinte-trilhas-novas.md) (trilhas novas), com a [0060](decisoes/0060-catalogo-aberto-sem-conta.md) (catálogo aberto sem conta), espera "junte ao qa".

### Issues

- #4, #5, #6, #13 e #23 são antigas (Fase 1, Wikidata, npm audit do vite-plugin-pwa). Pergunte ao usuário antes de fechar ou mexer.

### Endereços e imagem para compartilhar

As decisões [0061](decisoes/0061-enderecos-sem-hash-e-previa.md) (endereços sem `#`, com prévia) e [0062](decisoes/0062-imagem-para-compartilhar.md) (imagem para compartilhar um disco) são a entrega 3 do plano. As páginas com prévia só existem na build (`scripts/previa/`); o `npm run dev` abre qualquer endereço sem elas.

### Correções da comunidade

A entrega 4 do plano está em [correcoes.md](correcoes.md) e na [0063](decisoes/0063-correcoes-da-comunidade.md). Precisa do `supabase/correcoes.sql` rodado no painel; sem ele, o app funciona como antes, só sem as correções.

### Página do álbum completa

A entrega 5 do plano está na [0064](decisoes/0064-pagina-do-album-completa.md): a ficha, os outros streamings, o link das críticas e a regra nova do Spotify. Não precisa de SQL.

### Perfil público, listas de discos e quem vê

A entrega 6 do plano está na [0065](decisoes/0065-perfil-publico-listas-de-discos-e-quem-ve.md). Precisa do `supabase/perfil-e-listas.sql` rodado no painel ([passo a passo](conta-no-supabase.md#quem-vê-cada-publicação-e-os-cinco-discos)); sem ele, só dá para publicar para todos, e os cinco discos não aparecem para os outros.

### Trazer as notas de outros sites

A entrega 7 do plano está na [0066](decisoes/0066-trazer-as-notas-de-outros-sites.md): `/importar`, com `src/dominio/importacao.ts`, `src/dados/trazerNotas.ts` e `src/telas/importar/`. Não precisa de SQL. Falta conferir com um arquivo de verdade do Rate Your Music.

### Gêneros, décadas, "Neste dia" e o ritmo

A entrega 8 do plano está na [0067](decisoes/0067-generos-decadas-neste-dia-e-ritmo.md): `/genero/:id`, `/decada/:ano` e as seções novas do Explorar. Não precisa de SQL. Os discos vêm de `public/paginas/` e de `src/dados/explorar.json`, gerados por `node scripts/gerar-explorar.mjs --guardar <pasta>` (perto de meia hora; com a pasta, continua de onde parou).

### Conversar

A entrega 9 do plano está na [0068](decisoes/0068-conversar.md): a conversa em `src/telas/album/ConversaDoDisco.tsx`, os Avisos e Em destaque na Comunidade e o gosto em comum na página da pessoa. Os comentários precisam do `supabase/conversar.sql` rodado no painel ([passo a passo](conta-no-supabase.md#os-comentários-por-disco)); o resto não.

## O que foi feito nesta sessão

1. **Fase 9 promovida** (PR #76) e o push com o app fechado funcionando no Supabase. Os `grant ... to service_role` em `supabase/comunidade.sql` foram a correção (fbe3eff).
2. **Fase 10, Spotify conectado** (PR #78, no `qa`). Funciona assim:
   - a conexão usa PKCE, sem segredo;
   - as favoritas vão às Músicas Curtidas sozinhas, uns 3 s depois de marcar;
   - as listas viram playlists privadas.

   O usuário testou no QA e funcionou.
3. **Listas automáticas** (PR #79, no `qa`). "Levar todas as listas como playlists" em Configurações, uma conferência a cada 15 minutos com o app aberto, e uma trava (Web Locks) para duas rodadas não criarem a mesma playlist duas vezes.
4. **Modos da jornada** (PR #80) e **cabeçalho do artista** (PR #81), pedidos no meio da sessão.
5. **Trazer as Curtidas** (branch `f10-trazer-curtidas`, decisão [0042](decisoes/0042-trazer-as-curtidas.md)), aprovado pelo usuário como exceção ao "só num sentido" da 0039:
   - **O botão:** "Trazer as Curtidas", em Configurações › Spotify. Cada Curtida vira favorita no disco original, pelo ISRC (`recording?query=isrc:` no MusicBrainz e a regra `origemDaGravacao` da busca). Na dúvida, a Curtida fica de fora e aparece numa lista.
   - **Código:**
     - [src/dominio/curtidas.ts](../src/dominio/curtidas.ts);
     - `gravacoesDoIsrc` em [src/api/musicbrainz.ts](../src/api/musicbrainz.ts);
     - `musicasCurtidas` em [src/spotify/api.ts](../src/spotify/api.ts);
     - `trazerCurtidas` em [src/dados/spotify.ts](../src/dados/spotify.ts);
     - o componente `TrazerAsCurtidas` em [src/telas/SpotifyNasConfiguracoes.tsx](../src/telas/SpotifyNasConfiguracoes.tsx).
   - **Testes:** domínio (com a resposta gravada `tests/fixtures/musicbrainz/isrc-karma-police.json`), dados, API e tela.

## O que falta

1. **Trilhas nacionais:** rodar `node scripts/resolver-trilhas.mjs` numa sessão com acesso a musicbrainz.org e www.wikidata.org, conferir o relatório e pôr cada trilha em `src/dados/trilhas/catalogo.ts`, no grupo "Do Brasil".
2. **As entregas seguintes** (compartilhar e endereços com prévia, correções de dados, listas de álbuns, importar notas): na ordem que o usuário aprovar.
3. **Promover `qa → main`** só quando o usuário pedir.

## Regras de trabalho combinadas com o usuário

Além das regras do [CLAUDE.md](../CLAUDE.md):

### Autonomia ("fazer sozinho")

- O modo pedido nas fases é **"Automático com pausa"**. Faça a entrega inteira sem pedir aceite a cada passo, e pare só para:
  - decisões de rumo (mudar uma decisão de `docs/decisoes/`, um princípio do CLAUDE.md ou a direção visual);
  - gastar dinheiro ou instalar pacotes;
  - apagar o que você não criou.
- Ao começar uma fase, pergunte uma vez, com AskUserQuestion: os pré-requisitos (contas, planos), o escopo e o modo. Depois siga sozinho.
- Fora das fases, o padrão é **passo a passo com aprovação**: explique em português o que cada comando faz e espere o aceite. Rodar o check e fazer commits locais está liberado.
- **Nunca promova `qa → main` sem o usuário pedir** ("Promova o qa para main"). O PR de cada fase diz "Refs #N"; o da promoção, "Closes #N".
- **Junte um PR ao `qa` só quando o usuário pedir** ("junte ao qa"), depois do CI verde, com `gh pr merge N --merge --match-head-commit <sha>`.

### Commits

- Commit só depois do `npm run check` verde, preso ao código de saída: encadeie com `&&` e não ponha pipe antes da trava.
- Antes de cada commit, procure segredos no que vai entrar, por exemplo com `! git diff --cached | grep -E "GOCSP[X]|sb_secre[t]|PRIVATE KE[Y]|client_secre[t]"`. Na máquina local, o usuário tem um padrão mais completo, que não vai para o repositório.
- A mensagem termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; o corpo do PR, com `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

### Ritual de cada entrega

- Leia a fase em `docs/` antes de implementar.
- Grave uma nota em `docs/decisoes/` para cada decisão de rumo.
- Testes sem rede: respostas gravadas com `scripts/gravar-fixture.mjs` (identifica o app e respeita 1 pedido por segundo; se o MusicBrainz responder 503, espere meio minuto).
- Capturas em 320/390/780/1440, nos temas claro e escuro, sem transbordar.
- Siga o DESIGN.md e o piso de qualidade:
  - nada de rótulo pequeno acima dos títulos;
  - contraste de pelo menos 4,5:1 no texto e 3:1 nos gráficos e no foco;
  - nada de barra de destaque de um lado só;
  - nada de caractere unicode no lugar de ícone.
- `npm run e2e` depois da última mudança de código.
- Uma revisão por sub-agente Sonnet por fase.
- No fim, um relatório ao usuário.

### Custo (tokens)

- Não crie sub-agentes sem o usuário pedir; a exceção é a revisão de cada fase.
- A máquina local fica carregada: rode `npm run check -- --maxWorkers=2`. O teste de foco de "Minhas Músicas" e o teste da busca (que mede 100 ms) falham às vezes sob carga e passam rodando sozinhos.
- O lint tem 4 avisos antigos (Carrossel ×2, LinhaDoTempo, JornadaLateral); mantenha em 4.

### Escrita

- Respostas em português do Brasil, explicando, com blocos `★ Insight`.
- Use "they/them" (em português, linguagem neutra) para quem não disse os pronomes.
- Links de arquivo como caminhos relativos em markdown.
- Uma pergunta de aprovação vai num parágrafo próprio, no fim.

### Edições por script

- Use Node, não Python.
- Para trocar texto com JS, use `split/join`, nunca `String.replace` com `$$` no texto novo.
- Cuidado com crases e `$$` dentro de comandos bash.
- Pare só os processos que você subiu e confira as portas 5173, 5174 e 4173.

### Privacidade

- Nunca ponha o nome, o e-mail ou dados pessoais do usuário em pedidos externos.
- O User-Agent é genérico: `Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)`.

## Segredos: onde estão e o que nunca fazer

Nenhum segredo está no repositório, e assim deve continuar.

- **Variáveis do repositório no GitHub** (públicas, usadas no build): `SUPABASE_URL`, `SUPABASE_CHAVE` (a chave publicável), `VAPID_PUBLICA` e `SPOTIFY_CLIENT_ID`.
- **Segredos no painel do Supabase** (Edge Function do push): a chave privada VAPID e o segredo da tarefa. Uma cópia fica só na máquina do usuário, em `chaves-do-push.txt` na raiz do projeto (no `.gitignore`).
- **Credenciais do Google OAuth:** só num `git stash` local do usuário ("anotacao do usuario: credenciais do Google (NAO commitar)"). Nunca faça commit nem push delas, nunca mexa nessa pilha e nunca rode `git stash pop` ou `drop` nela.
- **Chave `secret` / `service_role` do Supabase:** nunca no site.
- **`supabase/push.sql`** mantém o marcador `COLE_AQUI_O_SEGREDO`; o usuário cola o segredo só na hora de rodar no painel.
- **Client secret do Spotify:** nunca é usado; o PKCE dispensa. O Client ID é público.
- **Tokens do Spotify:** ficam no `localStorage` do aparelho, na chave `<banco>-spotify`, presos à conta da Discoteca (`usuario`) e à conexão (`conexao`). Nunca vão ao Supabase.

## Para uma sessão na nuvem (claude.ai/code)

- A nuvem clona o repositório do GitHub e não vê a máquina do usuário: nem a pasta de rascunho, nem o stash, nem `chaves-do-push.txt`, nem a memória local do Claude. O que importa dessas memórias está nesta nota.
- O e2e usa o canal `chrome` do Playwright (`playwright.config.ts`). Se o ambiente não tiver o Chrome, rode o check e deixe o e2e para o CI ou para a máquina local, e diga isso no relatório.
- Os scripts de captura das sessões anteriores ficavam fora do repositório. Na nuvem, escreva um novo com o Playwright, abrindo o app com `npx vite` e um Supabase e um Spotify de mentira (com `page.route`), como em `tests/e2e`.
- Os passos nos painéis do Supabase e do Spotify (SQL, segredos, Redirect URIs, usuários liberados no modo pessoal) são sempre do usuário. Entregue a ele um passo a passo com os links, como em [docs/spotify.md](spotify.md) e [docs/conta-no-supabase.md](conta-no-supabase.md).
- Comandos em Linux: os avisos sobre a letra do disco (`V:` maiúsculo) e o servidor que sobrevive ao TaskStop valem só para a máquina Windows.

## Prompt sugerido para a nova sessão

```text
Você vai cuidar da Discoteca (repositório VictorBrLima/discoteca). Antes de qualquer coisa,
leia o CLAUDE.md, a nota docs/passagem-de-sessao.md e o docs/fase-10.md, e confira o estado
real com git e gh: branches, PRs abertos (#80, #81 e o do branch f10-trazer-curtidas, se já
existir) e a issue #77.

Siga as regras da nota à risca, em especial:
- nunca promova qa → main sem eu pedir;
- junte PRs ao qa só quando eu disser "junte ao qa", com o CI verde e --match-head-commit;
- commit só depois de npm run check verde, com a busca de segredos antes;
- pergunte antes de instalar, gastar, apagar o que você não criou ou mudar uma decisão de
  rumo;
- não crie sub-agentes além da revisão de cada entrega;
- nada de segredos no repositório.

Primeira tarefa: termine o ritual de entrega do "Trazer as Curtidas" no branch
f10-trazer-curtidas, como está em "O que falta" na nota (capturas, critique, revisão, PR para
o qa com "Refs #77"), e me diga o que eu preciso testar no QA. Depois me mostre a lista do que
está pendente e me pergunte por onde seguir.
```
