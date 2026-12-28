# Passagem de sessão

As regras de trabalho combinadas com o usuário, para começar uma sessão sem o histórico das anteriores. Onde divergir do [CLAUDE.md](../CLAUDE.md), vale o CLAUDE.md.

Esta nota não guarda o estado do projeto, que envelhecia a cada PR juntado:

- **PRs, testes, publicação e o que falta ir para a produção:** `npm run situacao`.
- **Onde está o código e a decisão de cada área:** [mapa.md](mapa.md).
- **O que depende do usuário e os links dos artefatos:** a memória do projeto no Claude (`estado-atual.md` e `links.md`).

| Ambiente | Branch |
| --- | --- |
| Produção, https://victorbrlima.github.io/discoteca/ | `main` |
| QA, https://victorbrlima.github.io/discoteca/qa/ | `qa` |

As issues #4, #5, #6, #13 e #23 são antigas (Fase 1, Wikidata, npm audit do vite-plugin-pwa). Pergunte ao usuário antes de fechar ou mexer.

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
- A mensagem termina com a linha `Co-Authored-By` do modelo da sessão; o corpo do PR, com `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

### Ritual de cada entrega

- Ache a área no [mapa.md](mapa.md) e leia a especificação e as decisões dela antes de implementar. Área ou arquivo principal novo entra no mapa, no mesmo PR.
- Grave uma nota em `docs/decisoes/` para cada decisão de rumo.
- Testes sem rede: respostas gravadas com `scripts/gravar-fixture.mjs` (identifica o app e respeita 1 pedido por segundo; se o MusicBrainz responder 503, espere meio minuto).
- Capturas com `npm run capturar`: 390 e 1280 enquanto constrói; 320, 390, 780 e 1440, nos temas claro e escuro, uma vez no fim, sem transbordar.
- Siga o DESIGN.md e o piso de qualidade:
  - nada de rótulo pequeno acima dos títulos;
  - contraste de pelo menos 4,5:1 no texto e 3:1 nos gráficos e no foco;
  - nada de barra de destaque de um lado só;
  - nada de caractere unicode no lugar de ícone.
- `npm run e2e` depois da última mudança de código.
- Uma revisão por sub-agente Sonnet por fase.
- No fim, um relatório ao usuário e o `estado-atual.md` da memória atualizado.

### Custo (tokens)

- As regras de leitura e de capturas estão em "Economia de tokens", no CLAUDE.md.
- Uma conversa que passa de 20 milhões de tokens, contando a leitura de cache, é encerrada, com um prompt para continuar em outra. Meça a cada entrega.
- Não crie sub-agentes sem o usuário pedir; a exceção é a revisão de cada fase.
- A máquina local fica carregada: rode `npm run check -- --maxWorkers=2`. O teste de foco de "Minhas Músicas" e o teste da busca (que mede 100 ms) falham às vezes sob carga e passam rodando sozinhos.
- O lint tem 9 avisos antigos; não acrescente nenhum.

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
- `npm run capturar` abre o app sem conta. Uma tela que depende da conta ou do Spotify precisa de um servidor de mentira (com `page.route`), como em `tests/e2e`.
- O site publicado não abre da nuvem: confira a publicação com `npm run situacao`.
- Os passos nos painéis do Supabase e do Spotify (SQL, segredos, Redirect URIs, usuários liberados no modo pessoal) são sempre do usuário. Entregue a ele um passo a passo com os links, como em [docs/spotify.md](spotify.md) e [docs/conta-no-supabase.md](conta-no-supabase.md).
- Comandos em Linux: os avisos sobre a letra do disco (`V:` maiúsculo) e o servidor que sobrevive ao TaskStop valem só para a máquina Windows.

## Prompt para uma conversa nova

```text
Discoteca (VictorBrLima/discoteca). Tarefa: <uma entrega só>.
Rode npm run situacao, ache a área em docs/mapa.md e leia só o que ela indica.
Siga docs/passagem-de-sessao.md. Entregue um PR para o qa e pare aí.
```
