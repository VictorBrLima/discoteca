# 0001 — Repositório público e publicação no GitHub Pages

Data: 2026-12-06 · Situação: aceita

## Contexto

A especificação prevê um site estático no GitHub Pages. O GitHub Free só publica Pages de repositórios públicos, e o repositório nasceu privado. O código não tem segredo: os dados do usuário ficam no navegador e a chave do Last.fm é colada pelo próprio usuário.

## Decisão

O repositório fica público e o app é publicado no GitHub Pages da conta VictorBrLima, em `https://victorbrlima.github.io/discoteca/`.

## Consequências

- `vite.config.ts` usa `base: '/discoteca/'`.
- O GitHub Pages não conhece as rotas do React: o build copia `index.html` para `404.html`, para que recarregar uma página interna funcione.
- O redirect do Spotify é registrado com a URL exata de produção, além de `http://127.0.0.1:5173/callback` para desenvolvimento.
- Nenhuma chave, token ou dado pessoal entra no repositório. O histórico foi conferido antes de abrir (só e-mail noreply do GitHub nos commits).
- Todo app publicado em `victorbrlima.github.io` divide o mesmo armazenamento do navegador; o banco usa o nome `discoteca` para não colidir.
