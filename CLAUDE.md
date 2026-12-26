# Discoteca

Diário de escuta guiado: o usuário percorre a obra de um artista, ou a história de um gênero, na ordem de lançamento, avalia cada disco e guarda as faixas que marcaram. O Spotify serve só para ouvir; notas, resenhas, favoritas e progresso ficam na Discoteca. A visão é ser o hub de quem gosta de música, entregue em fases: veja o Roteiro em [docs/fase-1.md](docs/fase-1.md).

Especificações: [docs/fase-1.md](docs/fase-1.md) (a base) e, para as Fases 2 a 10, [docs/fase-2.md](docs/fase-2.md), [docs/fase-3.md](docs/fase-3.md), [docs/fase-4.md](docs/fase-4.md) ([0033](docs/decisoes/0033-fases-2-a-4-em-modo-automatico.md)) [docs/fase-5.md](docs/fase-5.md) ([0034](docs/decisoes/0034-trilhas-de-genero-curadas.md)), [docs/fase-6.md](docs/fase-6.md) ([0035](docs/decisoes/0035-novidades-e-em-alta-por-pais.md)) e [docs/fase-7.md](docs/fase-7.md) ([0036](docs/decisoes/0036-app-instalavel-e-avisos-locais.md)), [docs/fase-8.md](docs/fase-8.md) ([0037](docs/decisoes/0037-conta-no-supabase.md); o servidor se configura por [docs/conta-no-supabase.md](docs/conta-no-supabase.md)) [docs/fase-9.md](docs/fase-9.md) ([0038](docs/decisoes/0038-comunidade.md)) e [docs/fase-10.md](docs/fase-10.md) ([0039](docs/decisoes/0039-spotify-conectado.md); o app do Spotify se cria por [docs/spotify.md](docs/spotify.md)). A conversa por disco está na [0068](docs/decisoes/0068-conversar.md). As correções da comunidade estão em [docs/correcoes.md](docs/correcoes.md) ([0063](docs/decisoes/0063-correcoes-da-comunidade.md)); ao mexer em `supabase/`, rode `bash scripts/testar-sql.sh`. Leia a da fase antes de implementar qualquer funcionalidade; onde ela e as notas de `docs/decisoes/` divergem da visão original em [docs/especificacao.md](docs/especificacao.md), valem elas. Referência visual: [DESIGN.md](DESIGN.md), com os tokens em `src/index.css`; toda tela nova segue o DESIGN.md e passa pelo `/impeccable critique`. O mockup da direção visual está descrito na [0012](docs/decisoes/0012-mockup-da-direcao-visual.md); o protótipo [prototipo/discoteca.html](prototipo/discoteca.html) serve só para regras e fluxos. Onde a última sessão parou, o que falta e as regras de trabalho combinadas com o usuário: [docs/passagem-de-sessao.md](docs/passagem-de-sessao.md). Roteiro das etapas e ritual de cada sessão: [docs/setup-inicial.md](docs/setup-inicial.md); a lista de entregas da Fase 1 é a de `docs/fase-1.md`.

## Princípios

- **Ordem de lançamento original, sempre.** Remasters e reedições ficam agrupados dentro do disco original e nunca alteram a linha do tempo.
- **Discos originais por padrão.** Disco original é o primeiro lançamento de cada álbum de estúdio, sem versões deluxe, ao vivo ou remaster. EPs, singles, coletâneas, ao vivo e remixes aparecem só com o filtro ligado.
- **Um toque leva ao álbum certo no Spotify.** Link direto para a edição exibida (por padrão, a original), nunca uma busca.
- **Os dados são do usuário.** Até a Fase 7 ficam só no navegador (IndexedDB via Dexie), com backup exportável. A partir da Fase 8, guardar qualquer coisa exige conta, e o catálogo abre para leitura sem ela ([0060](docs/decisoes/0060-catalogo-aberto-sem-conta.md)): o servidor guarda os dados e os sincroniza entre o app e o site, sem perder o que já estava no navegador, e exportar e apagar a conta ficam sempre disponíveis ([0018](docs/decisoes/0018-conta-obrigatoria-na-fase-8.md)). A comunidade é opcional, interna e não publica em outras redes.
- **Opinião própria primeiro.** Notas da crítica, prêmios, estudo e bloco “Na época” ficam ocultos até o disco ser ouvido, salvo se o usuário revelar. A bio do artista fica numa aba própria (Biografia), que só abre quando o usuário escolhe (decisão [0013](docs/decisoes/0013-regras-que-mudaram-no-mockup.md)).
- **Nada de marcação automática.** O usuário marca o que ouviu; o app só registra.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm run check`: oxlint, Prettier, tipos e testes de uma vez; é o mesmo comando do CI
- `npm run e2e`: o fluxo completo no Chrome, com respostas gravadas (Playwright); rode antes de abrir o PR, depois da última mudança de código, e antes de promover `qa → main`
- `npm run formatar`: corrige a formatação que o `check` acusa
- `npm run build`: build de produção (site estático, publicado no GitHub Pages)
- `npm run build:qa`: build do ambiente de QA (publicado em `/discoteca/qa/`)

## Regras

- **Toda chamada externa passa por `cliente.obter`** ([src/api/cliente.ts](src/api/cliente.ts)), que aplica o cache, a fila de 1 req/s (MusicBrainz e ListenBrainz), as novas tentativas e a identificação de cada fonte ([0014](docs/decisoes/0014-identificacao-no-navegador.md)). Um módulo de fonte novo segue o modelo de `src/api/musicbrainz.ts`. A exceção é o servidor da conta (`src/conta/supabase.ts`, `src/conta/supabaseComunidade.ts`, `src/conta/supabaseConversa.ts` e `src/conta/supabaseCorrecoes.ts`), que grava e renova a sessão ([0037](docs/decisoes/0037-conta-no-supabase.md)); a Edge Function do push (`supabase/functions/`) roda no Supabase e se identifica do mesmo jeito. O Spotify conectado (`src/spotify/sessao.ts` e `src/spotify/api.ts`) também fica de fora, porque cada pedido leva o token da pessoa e grava ([0039](docs/decisoes/0039-spotify-conectado.md)).
- **Interface em português.** Todo texto visível ao usuário (rótulos, mensagens, erros) fica em português do Brasil. Nomes no código podem ficar em português, seguindo as pastas (`telas`, `componentes`).
- **Testes sem rede.** Use as respostas gravadas em `tests/fixtures` (grave novas com `scripts/gravar-fixture.mjs`) com MSW; testes ponta a ponta (Playwright) ficam em `tests/e2e`.
- **Decisões de rumo** viram uma nota curta em `docs/decisoes/`.
- **Bibliotecas mais novas que a documentação.** React Router 8, Vite 8, Vitest 5, MSW 3 e TypeScript 7: confirme a API nos tipos de `node_modules`, porque o Context7 pode servir a documentação de versões anteriores (o MSW 3, por exemplo, trocou `onUnhandledRequest` por `onUnhandledFrame`).
