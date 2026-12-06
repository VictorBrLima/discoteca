# Discoteca

Diário de escuta guiado: o usuário percorre a obra de um artista, ou a história de um gênero, na ordem de lançamento, avalia cada disco e guarda as faixas que marcaram. O Spotify serve só para ouvir; notas, resenhas, favoritas e progresso ficam na Discoteca.

Especificação completa: [docs/especificacao.md](docs/especificacao.md). Leia antes de implementar qualquer funcionalidade. Referência visual: [prototipo/discoteca.html](prototipo/discoteca.html). Roteiro das etapas, lista de issues da Fase 1 e ritual de cada sessão: [docs/setup-inicial.md](docs/setup-inicial.md).

## Princípios

- **Ordem de lançamento original, sempre.** Remasters e reedições ficam agrupados dentro do disco original e nunca alteram a linha do tempo.
- **Discos oficiais por padrão.** Singles, coletâneas, ao vivo e remixes aparecem só com o filtro ligado.
- **Um toque leva ao álbum certo no Spotify.** Link direto para a edição original, nunca uma busca.
- **Os dados são do usuário.** Ficam no navegador (IndexedDB via Dexie), com backup exportável; nenhuma dependência de rede social.
- **Nada de marcação automática.** O usuário marca o que ouviu; o app só registra.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm test`: testes (Vitest)
- `npm run build`: build de produção (site estático, publicado no GitHub Pages)

## Regras

- **Toda chamada de API externa passa pelo cache de `src/api`.** Componentes e telas nunca chamam `fetch` direto; usam os módulos de `src/api`, que guardam as respostas e servem do cache antes de ir à rede.
- **MusicBrainz: no máximo 1 requisição por segundo.** O limite é aplicado em `src/api`, com uma fila única para todas as chamadas, e não em cada tela. No navegador vale o `User-Agent` do próprio navegador; scripts Node (como o que grava fixtures) enviam `Discoteca/0.1 ( https://github.com/VictorBrLima/discoteca )`.
- **Interface em português.** Todo texto visível ao usuário (rótulos, mensagens, erros) fica em português do Brasil. Nomes no código podem ficar em português, seguindo as pastas (`telas`, `componentes`).
- **Testes sem rede.** Use as respostas gravadas em `tests/fixtures` com MSW; testes ponta a ponta (Playwright) ficam em `tests/e2e`.
- **Decisões de rumo** viram uma nota curta em `docs/decisoes/`. Leia as notas existentes antes de mexer em `src/api` ou `src/db`.
- **Dados do usuário são guardados pelos IDs do MusicBrainz** (grupo de lançamento, gravação, artista), nunca pela posição da faixa. Veja `docs/decisoes/0002-modelo-de-dados.md`.
