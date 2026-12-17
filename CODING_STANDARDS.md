# Padrões de código da Discoteca

Regras de julgamento para a revisão. As regras mecânicas ficam no `npm run check` (oxlint, Prettier e TypeScript `strict`); as regras do produto, no `CLAUDE.md`; as de teste, em `docs/fase-1.md`, seção "Decisões de teste".

## Testes

- **O nome do teste descreve um comportamento observável, não a implementação.** O que se observa depende do nível (`docs/fase-1.md`, "Decisões de teste"):
  - telas: o que o usuário vê ou faz ("marcar como ouvido mostra o próximo disco");
  - domínio: a regra, por entrada e saída ("remaster de 2009 fica dentro do disco de 1997");
  - cliente das APIs: o que a rede e o cache fazem ("503 tenta de novo depois de 3 s × número da tentativa").

  O `describe` pode nomear o módulo; cada `it` diz o comportamento. Testes das próprias ferramentas de teste (como `tests/ferramentas.test.ts`) são exceção declarada no topo do arquivo.
- **Fixtures são respostas gravadas** das APIs reais, guardadas em `tests/fixtures` com o nome do recurso e gravadas com `scripts/gravar-fixture.mjs`. Um arquivo de fixture escrito à mão diz isso no nome (começa com `exemplo`) e não sustenta regra de domínio.
- **Entrada montada no próprio teste isola um caso;** a regra também tem pelo menos um caso sobre fixture gravada. Objetos criados dentro do `it` ou por um auxiliar do arquivo de teste não são fixtures.
- **O valor esperado vem da especificação ou de um exemplo real**, nunca recalculado do jeito que o código calcula. Numa regra migrada sem mudança do protótipo, o esperado pode vir da função do protótipo rodada sobre a fixture, e um comentário no teste diz isso.

## Domínio

- **As telas usam as regras de `src/dominio`.** Um cálculo de regra feito num componente (filtrar disco original, ordenar por data, escolher o próximo disco ou o link do Spotify) vira função em `src/dominio`, com teste de entrada e saída.

## Telas

- **Uma tela cujo componente sobrevive à troca de parâmetro da rota** (`/artista/A` → `/artista/B`) recomeça o estado local com `key` pelo parâmetro, e um teste navega de um para o outro. Sem isso, o estado do anterior vaza para o seguinte (na F1-6, uma foto que falhou escondia a do artista seguinte).

## Rede

- Só `src/api` fala com a rede. O oxlint barra `fetch` e `XMLHttpRequest` em todo o `src` fora de `src/api`; a revisão cobre o que ele não vê, como `window.fetch`, `globalThis.fetch` ou um `fetch` passado por parâmetro.

## Textos

- Todo texto visível fica em português do Brasil, inclusive `aria-label`, `alt`, `title` e mensagens de erro mostradas ao usuário.

## Decisões

- Cada nota em `docs/decisoes/` trata de uma decisão só: o que foi decidido, por quê e a alternativa descartada.
- Uma mudança que contraria `docs/fase-1.md` vem com a atualização da `fase-1.md` ou com uma nota nova; a revisão aponta a divergência quando falta uma das duas.
