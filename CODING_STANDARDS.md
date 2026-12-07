# Padrões de código da Discoteca

Regras de julgamento para a revisão. As regras mecânicas ficam no `npm run check` (oxlint e TypeScript `strict`); as regras do produto, no `CLAUDE.md`; as de teste, em `docs/fase-1.md`, seção "Decisões de teste".

## Testes

- **O nome do teste descreve o que o usuário vê ou faz** ("marcar como ouvido mostra o próximo disco"), não a função ou a biblioteca testada. Testes das próprias ferramentas de teste (como `tests/ferramentas.test.ts`) são exceção declarada no topo do arquivo.
- **Fixtures são respostas gravadas** das APIs reais, guardadas em `tests/fixtures` com o nome do recurso. Uma fixture escrita à mão diz isso no nome (começa com `exemplo`) e não sustenta regra de domínio.
- **O valor esperado vem da especificação ou de um exemplo real**, nunca recalculado do jeito que o código calcula.

## Rede

- Só `src/api` fala com a rede. O oxlint barra `fetch` em telas, componentes e hooks; a revisão cobre o que ele não vê, como `window.fetch`, `XMLHttpRequest` ou um `fetch` passado por parâmetro.

## Textos

- Todo texto visível fica em português do Brasil, inclusive `aria-label`, `alt`, `title` e mensagens de erro mostradas ao usuário.

## Decisões

- Cada nota em `docs/decisoes/` trata de uma decisão só: o que foi decidido, por quê e a alternativa descartada.
- Uma mudança que contraria `docs/fase-1.md` vem com a atualização da `fase-1.md` ou com uma nota nova; a revisão aponta a divergência quando falta uma das duas.
