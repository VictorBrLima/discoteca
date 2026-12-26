# 0061. Endereços sem # e links com prévia

Data: 25/12/2026. Escolha do usuário no cartão "Trocar os endereços com # para os links terem prévia?": "Sim, endereços sem #". Substitui a [0002](0002-rotas-com-hash.md).

Com o `#`, o WhatsApp, as redes e o Google viam todo link como a mesma página: sem título, sem capa e sem jeito de achar um disco.

## Decisões

1. **As telas têm endereço de verdade:** `/discoteca/album/<id>` no lugar de `/discoteca/#/album/<id>`. A lista de rotas continua a de [fase-1.md](../fase-1.md).
2. **A build grava uma página para cada disco, artista e trilha que a Discoteca conhece** (o índice da busca e as trilhas, cerca de 2.000). É o `index.html` com o título, a descrição, a capa e o endereço daquela tela. O código está em `scripts/previa/`.
3. **O resto passa pelo `404.html`.** O GitHub Pages o mostra quando não há arquivo; ele leva a rota ao app, que abre a tela certa e corrige o endereço. A pessoa não percebe; só não há prévia própria.
4. **Os links antigos continuam abrindo.** O app troca `#/album/<id>` pelo endereço novo antes de abrir a tela. O servidor do push ainda manda a rota com `#`, que as duas versões do app entendem.
5. **Sem internet, qualquer endereço abre** pelo app guardado. O service worker do PRD não toca nos endereços do QA, que ficam dentro dos dele.
6. **O login limpa só o que é dele.** O código do Google ou do e-mail sai do endereço antes de a tela abrir, porque a busca (`?edicao=`, `?aba=`) agora fica no mesmo lugar.
7. **O QA fica fora do Google** (`noindex`). A produção tem um mapa do site, `/discoteca/sitemap.xml`.

## Limites

- Um disco fora do índice e das trilhas abre, mas o link dele não tem prévia.
- A capa da prévia vem do Cover Art Archive. Se ele demorar, a rede social pode mostrar só o texto.
- O Google acha as páginas aos poucos. Enviar o mapa do site no Search Console ajuda, e só o dono do site pode fazer isso.
- O workflow diário roda com o arquivo da `main`. Até esta decisão chegar à produção, um endereço do QA sem arquivo pode dar 404 depois da publicação das 6h; o próximo push no `qa` corrige.
