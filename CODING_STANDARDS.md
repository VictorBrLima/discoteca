# Padrões de código da Discoteca

Regras de julgamento para a revisão. As regras mecânicas ficam no `npm run check` (oxlint, Prettier e TypeScript `strict`); as regras do produto, no `CLAUDE.md`; as de teste, em `docs/fase-1.md`, seção "Decisões de teste".

## Testes

- **O nome do teste descreve um comportamento observável, não a implementação.** O que se observa depende do nível (`docs/fase-1.md`, "Decisões de teste"):
  - telas: o que o usuário vê ou faz ("marcar como ouvido mostra o próximo disco");
  - domínio: a regra, por entrada e saída ("remaster de 2009 fica dentro do disco de 1997");
  - cliente das APIs: o que a rede e o cache fazem ("503 tenta de novo depois de 3 s × número da tentativa").

  O `describe` pode nomear o módulo; cada `it` diz o comportamento. Testes das próprias ferramentas de teste (como `tests/ferramentas.test.ts`) são exceção declarada no topo do arquivo.
- **Fixtures são respostas gravadas** das APIs reais, guardadas em `tests/fixtures` com o nome do recurso. Uma fixture escrita à mão diz isso no nome (começa com `exemplo`) e não sustenta regra de domínio.
- **O valor esperado vem da especificação ou de um exemplo real**, nunca recalculado do jeito que o código calcula.

## Rede

- Só `src/api` fala com a rede. O oxlint barra `fetch` e `XMLHttpRequest` em todo o `src` fora de `src/api`; a revisão cobre o que ele não vê, como `window.fetch`, `globalThis.fetch` ou um `fetch` passado por parâmetro.

## Textos

- Todo texto visível fica em português do Brasil, inclusive `aria-label`, `alt`, `title` e mensagens de erro mostradas ao usuário.

## Decisões

- Cada nota em `docs/decisoes/` trata de uma decisão só: o que foi decidido, por quê e a alternativa descartada.
- Uma mudança que contraria `docs/fase-1.md` vem com a atualização da `fase-1.md` ou com uma nota nova; a revisão aponta a divergência quando falta uma das duas.
