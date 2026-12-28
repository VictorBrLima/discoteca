# Discoteca

Diário de escuta guiado: o usuário percorre a obra de um artista, ou a história de um gênero, na ordem de lançamento, avalia cada disco e guarda as faixas que marcaram. Os streamings servem só para ouvir; notas, resenhas, favoritas e progresso ficam na Discoteca. A visão é ser o hub de quem gosta de música, entregue em fases: veja o Roteiro em [docs/fase-1.md](docs/fase-1.md).

**Comece pelo [docs/mapa.md](docs/mapa.md):** para cada área do app, ele diz as telas, as regras, a especificação e as decisões. Leia a especificação e as decisões da área antes de implementar; onde elas divergem de [docs/especificacao.md](docs/especificacao.md), a visão original, valem elas.

- **Estado do projeto** (PRs, testes, o que está publicado): `npm run situacao`.
- **Entregar** (commit, PR, revisão, segredos e as regras combinadas com o usuário): [docs/passagem-de-sessao.md](docs/passagem-de-sessao.md).
- **Visual:** [DESIGN.md](DESIGN.md), com os tokens em `src/index.css`; toda tela nova segue o DESIGN.md e passa pelo `/impeccable critique`.
- **Servidor:** [docs/conta-no-supabase.md](docs/conta-no-supabase.md); ao mexer em `supabase/`, rode `bash scripts/testar-sql.sh`.

## Economia de tokens

Cada passo relê a conversa inteira, então o que entra nela é pago de novo até o fim.

- **Leia por seção.** Em arquivo de mais de 20 KB (`docs/fase-1.md`, `DESIGN.md`, os testes de tela), ache a seção com `grep -n` e abra só ela.
- **Saída longa vai para um arquivo,** e só o fim ou os erros entram na conversa.
- **Junte num passo só** as leituras e os comandos que não dependem um do outro.
- **Capturas:** `npm run capturar`, em 390 e 1280, e abra só as imagens da tela que mudou. As outras larguras e o outro tema entram na conferência final; delas, leia a linha que diz se cabe e abra só a que falhar.
- **Uma entrega por conversa.** Depois do PR, a próxima entrega começa em outra.

## Princípios

- **Ordem de lançamento original, sempre.** Remasters e reedições ficam agrupados dentro do disco original e nunca alteram a linha do tempo. A exceção é a jornada criada pela pessoa: começa na ordem de lançamento, pode ter outra, e a tela diz qual é ([0089](docs/decisoes/0089-jornadas-proprias.md)).
- **Discos originais por padrão.** Disco original é o primeiro lançamento de cada álbum de estúdio, sem versões deluxe, ao vivo ou remaster. EPs, singles, coletâneas, ao vivo e remixes aparecem só com o filtro ligado.
- **Um toque leva ao álbum certo, no streaming de cada um.** Link direto para a edição exibida (por padrão, a original), nunca uma busca ([0086](docs/decisoes/0086-escutar-em-qualquer-streaming.md)).
- **Os dados são do usuário.** Até a Fase 7 ficam só no navegador (IndexedDB via Dexie), com backup exportável. A partir da Fase 8, guardar qualquer coisa exige conta, e o catálogo abre para leitura sem ela ([0060](docs/decisoes/0060-catalogo-aberto-sem-conta.md)): o servidor guarda os dados e os sincroniza entre o app e o site, sem perder o que já estava no navegador, e exportar e apagar a conta ficam sempre disponíveis ([0018](docs/decisoes/0018-conta-obrigatoria-na-fase-8.md)). A comunidade é opcional, interna e não publica em outras redes.
- **Opinião própria primeiro.** Notas da crítica, prêmios, estudo e bloco “Na época” ficam ocultos até o disco ser ouvido, salvo se o usuário revelar. A bio do artista fica numa aba própria (Biografia), que só abre quando o usuário escolhe (decisão [0013](docs/decisoes/0013-regras-que-mudaram-no-mockup.md)).
- **Nada de marcação automática.** O usuário marca o que ouviu; o app só registra.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm run check`: oxlint, Prettier, tipos e testes de uma vez; é o mesmo comando do CI
- `npm run e2e`: o fluxo completo no Chrome, com respostas gravadas (Playwright); rode antes de abrir o PR, depois da última mudança de código, e antes de promover `qa → main`
- `npm run situacao`: PRs abertos, testes, o que falta ir para a produção e se cada ambiente está publicado
- `npm run capturar -- /rota`: capturas com as respostas gravadas, avisando o que passa da largura
- `npm run formatar`: corrige a formatação que o `check` acusa
- `npm run build`: build de produção (site estático, publicado no GitHub Pages)
- `npm run build:qa`: build do ambiente de QA (publicado em `/discoteca/qa/`)

## Regras

- **Toda chamada externa passa por `cliente.obter`** ([src/api/cliente.ts](src/api/cliente.ts)), que aplica o cache, a fila de 1 req/s (MusicBrainz e ListenBrainz), as novas tentativas e a identificação de cada fonte ([0014](docs/decisoes/0014-identificacao-no-navegador.md)). Um módulo de fonte novo segue o modelo de `src/api/musicbrainz.ts`. A exceção é o servidor da conta (`src/conta/supabase.ts`, `src/conta/supabaseComunidade.ts`, `src/conta/supabaseConversa.ts`, `src/conta/supabaseCorrecoes.ts` e `src/conta/supabaseJornadas.ts`), que grava e renova a sessão ([0037](docs/decisoes/0037-conta-no-supabase.md)); as Edge Functions (`supabase/functions/`) rodam no Supabase e se identificam do mesmo jeito. O catálogo guardado lá (`src/api/catalogo.ts`) é consultado pelo próprio `cliente.obter`, antes da fonte ([0077](docs/decisoes/0077-catalogo-no-servidor.md)); ao mudar `src/api/pacote.ts` ou o que ele usa, rode `npm run gerar-funcao`. O Spotify conectado (`src/spotify/sessao.ts` e `src/spotify/api.ts`) também fica de fora, porque cada pedido leva o token da pessoa e grava ([0039](docs/decisoes/0039-spotify-conectado.md)).
- **Interface em português.** Todo texto visível ao usuário (rótulos, mensagens, erros) fica em português do Brasil. Nomes no código podem ficar em português, seguindo as pastas (`telas`, `componentes`).
- **Testes sem rede.** Use as respostas gravadas em `tests/fixtures` (grave novas com `scripts/gravar-fixture.mjs`) com MSW; testes ponta a ponta (Playwright) ficam em `tests/e2e`.
- **Decisões de rumo** viram uma nota curta em `docs/decisoes/`.
- **Bibliotecas mais novas que a documentação.** React Router 8, Vite 8, Vitest 5, MSW 3 e TypeScript 7: confirme a API nos tipos de `node_modules`, porque o Context7 pode servir a documentação de versões anteriores (o MSW 3, por exemplo, trocou `onUnhandledRequest` por `onUnhandledFrame`).
