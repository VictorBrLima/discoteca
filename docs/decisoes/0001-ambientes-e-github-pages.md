# 0001 — Ambientes Dev, QA e PRD no GitHub Pages

6 dez 2026 · aceita

O app é um site estático publicado de graça no GitHub Pages, o que exige repositório público no plano gratuito; o repositório `VictorBrLima/discoteca` foi tornado público (não há segredo no código: ListenBrainz sem chave, Spotify futuro via PKCE).

Três ambientes:

- **Dev:** servidor local.
- **QA:** subpasta `/qa/`, publicada a partir do branch `qa`. Pull requests de issue vão para `qa`; o usuário testa ali.
- **PRD:** raiz do site, publicada a partir de `main`. A promoção `qa → main` é decisão do usuário.

Um único workflow gera os dois builds e publica juntos. Como QA e PRD têm a mesma origem, o IndexedDB é separado pelo nome do banco (`discoteca-qa` × `discoteca`), e o QA mostra uma faixa “QA”.

Alternativas descartadas: GitHub Pro para Pages privado (custo); serviço externo de previews (mais uma conta).
