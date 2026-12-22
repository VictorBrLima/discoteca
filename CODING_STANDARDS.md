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
- **Um teste de "não aparece" parte da tela com o item visível** e confere que ele some depois da ação. Se o item nunca chega a aparecer no caso, o teste espera antes a resposta que o traria. Sem isso, ele passa só porque conferiu cedo demais (aconteceu com as Primeiras impressões, na F1-8).
- **O que chega depois é conferido dentro de `waitFor`, buscando o elemento de novo.** O foco muda num efeito, logo depois de o título aparecer; e o `findBy` devolve o elemento daquele momento, que a tela pode trocar por outro igual quando o carregamento termina. Dois testes da jornada falhavam de vez em quando por isso (F1-9a). Um teste que falha às vezes é repetido e explicado, não só rodado de novo. O mesmo vale para um texto que vem de outro pedido: ver o seletor de edições não garante que o cabeçalho do álbum já chegou (F1-9b).
- **No Playwright, o nome é exato (`exact: true`) quando outro elemento o contém.** "The Bends" também achava "Ouvir no Spotify: The Bends", e o teste da jornada falhava quando os dois já estavam na tela (F1-9b).
- **Um teste de tela usa um nome de banco só dele** (`crypto.randomUUID()`). O Dexie guarda as consultas em memória por 3 s, pelo nome do banco, mesmo depois de ele ser apagado: com um nome fixo, um teste pode ler os dados do anterior. Em Minhas Músicas, 14 de 200 rodadas falhavam por isso (F1-9b).

## Domínio

- **As telas usam as regras de `src/dominio`.** Um cálculo de regra feito num componente (filtrar disco original, ordenar por data, escolher o próximo disco ou o link do Spotify) vira função em `src/dominio`, com teste de entrada e saída.

## Telas

- **Uma tela cujo componente sobrevive à troca de parâmetro da rota** (`/artista/A` → `/artista/B`) recomeça o estado local com `key` pelo parâmetro, e um teste navega de um para o outro. Sem isso, o estado do anterior vaza para o seguinte (na F1-6, uma foto que falhou escondia a do artista seguinte).
- **Um painel ou menu que abre por um botão tem um teste que o fecha pelo mesmo botão.** Quando ele também fecha ao perder o foco, esse tratamento ignora o próprio botão e o foco sem destino (`relatedTarget` nulo, comum no Safari). Sem isso, o clique fecha pela perda de foco e abre de novo em seguida (aconteceu com o painel de nota, na F1-7).
- **Um atalho de teclado é testado com o foco onde a ação o deixa,** não só no corpo da página. Na F1-8, o aviso da troca de modo mostrava "Ctrl+Z", mas o foco ficava num botão de opção, onde o atalho era ignorado.
- **Um estado nunca aparece só pela cor:** a forma ou o texto também muda, e um teste compara os dois estados. Na F1-9b, o + de uma faixa já posta numa lista só trocava de cor, com quase o mesmo brilho no tema claro.
- **Quando a tela troca o título que tem o foco, o foco vai para o título novo,** e um teste confere. Senão ele cai no corpo da página, e o Tab recomeça do topo. Na F1-9b, acontecia quando "Lista não encontrada" entrava no lugar da lista.

## Dados

- **O Desfazer volta só o que a própria ação mudou**, nunca o registro inteiro. Com mais de um aviso na tela, um teste desfaz primeiro a ação mais antiga e confere que a mais nova continua (na F1-7, desfazer a nota levaria junto o ♥ dado depois). Se outra ação, mesmo automática, grava no mesmo registro, um teste a executa entre a ação e o Desfazer (na F1-8, desfazer a troca de modo devolvia a lista de discos antiga).
- **Uma gravação não espera um pedido ao navegador nem à pessoa**, como a permissão de armazenamento persistente. O pedido corre à parte, e a falha dele não impede o registro.
- **A tela que muda antes de o banco responder volta ao que o banco tem,** nunca a um valor lembrado, quando a gravação falha ou é desfeita. Um teste dá dois toques em que o segundo falha, e outro muda o dado por fora antes do Desfazer (na F1-9a, as estrelas mostravam "Sem nota" com a nota guardada).
- **Uma promessa guardada para reuso é descartada quando falha.** Senão, a falha vale até a página ser recarregada.

## Rede

- Só `src/api` fala com a rede. O oxlint barra `fetch` e `XMLHttpRequest` em todo o `src` fora de `src/api`; a revisão cobre o que ele não vê, como `window.fetch`, `globalThis.fetch` ou um `fetch` passado por parâmetro.

## Textos

- Todo texto visível fica em português do Brasil, inclusive `aria-label`, `alt`, `title` e mensagens de erro mostradas ao usuário.
- **Numa gravação que falha, só a mensagem de `RecusaDoRegistro` vai direto para a tela.** As do navegador e do Dexie vêm em inglês: nesses casos, a tela usa uma frase própria (`textoDaFalha`, em `src/dados/registro.ts`).

## Decisões

- Cada nota em `docs/decisoes/` trata de uma decisão só: o que foi decidido, por quê e a alternativa descartada.
- Uma mudança que contraria `docs/fase-1.md` vem com a atualização da `fase-1.md` ou com uma nota nova; a revisão aponta a divergência quando falta uma das duas.
- **Um bloqueio ou erro de API só vira decisão depois de conferido de novo, pelo menos uma hora depois.** Até lá, a nota diz "visto em tal data", sem tratar como regra. Na F1-8, a [0022](docs/decisoes/0022-faixas-populares-pedem-token.md) foi escrita com o endereço fora do ar e corrigida no mesmo dia, quando ele voltou.
