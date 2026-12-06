# Discoteca

Diário de escuta guiado: o usuário percorre a obra de um artista, ou a história de um gênero, na ordem de lançamento, avalia cada disco e guarda as faixas que marcaram. O Spotify serve só para ouvir; notas, resenhas, favoritas e progresso ficam na Discoteca. A visão é ser o hub de quem gosta de música, entregue em fases: veja o Roteiro em [docs/fase-1.md](docs/fase-1.md).

Especificação completa: [docs/especificacao.md](docs/especificacao.md). Leia antes de implementar qualquer funcionalidade. Referência visual: [prototipo/discoteca.html](prototipo/discoteca.html). Roteiro das etapas, lista de issues da Fase 1 e ritual de cada sessão: [docs/setup-inicial.md](docs/setup-inicial.md).

## Princípios

- **Ordem de lançamento original, sempre.** Remasters e reedições ficam agrupados dentro do disco original e nunca alteram a linha do tempo.
- **Discos oficiais por padrão.** Singles, coletâneas, ao vivo e remixes aparecem só com o filtro ligado.
- **Um toque leva ao álbum certo no Spotify.** Link direto para a edição original, nunca uma busca.
- **Os dados são do usuário; conta e comunidade são opcionais.** Ficam no navegador (IndexedDB via Dexie), com backup exportável. O app funciona sem conta; a comunidade, quando existir, é interna e não publica em outras redes.
- **Opinião própria primeiro.** Crítica, prêmios e estudo ficam ocultos até o disco ser ouvido, salvo se o usuário revelar.
- **Nada de marcação automática.** O usuário marca o que ouviu; o app só registra.

## Comandos

- `npm run dev`: servidor de desenvolvimento
- `npm test`: testes (Vitest)
- `npm run build`: build de produção (site estático, publicado no GitHub Pages)

## Regras

- **Toda chamada de API externa passa pelo cache de `src/api`.** Componentes e telas nunca chamam `fetch` direto; usam os módulos de `src/api`, que guardam as respostas e servem do cache antes de ir à rede.
- **MusicBrainz: no máximo 1 requisição por segundo.** O limite é aplicado em `src/api`, com uma fila única para todas as chamadas, e não em cada tela. Envie um `User-Agent` identificando o app, como a API exige.
- **Interface em português.** Todo texto visível ao usuário (rótulos, mensagens, erros) fica em português do Brasil. Nomes no código podem ficar em português, seguindo as pastas (`telas`, `componentes`).
- **Testes sem rede.** Use as respostas gravadas em `tests/fixtures` com MSW; testes ponta a ponta (Playwright) ficam em `tests/e2e`.
- **Decisões de rumo** viram uma nota curta em `docs/decisoes/`.
