# 0036 — App instalável e avisos locais

Data: 2026-12-23

## Contexto

A Fase 7 traz o app instalável, o funcionamento sem internet e os avisos de lançamento ([fase-1.md](../fase-1.md), Roteiro). O dono escolheu:
- o modo automático, como nas Fases 2 a 6;
- os avisos no app com notificação local.

O site não tem servidor, então não há push de verdade: nenhuma notificação chega com o app fechado em qualquer aparelho.

## Decisões

1. **Service worker próprio** (`src/sw.ts`, estratégia `injectManifest` do `vite-plugin-pwa`, que já estava instalado). Ele importa o mesmo cliente das APIs e o mesmo banco do app. Assim, a conferência em segundo plano também passa por `cliente.obter`, com o cache, as novas tentativas e a identificação. Os módulos do Workbox que ele usa (`workbox-precaching`, `-routing`, `-strategies`, `-expiration`, `-cacheable-response`) já vinham com o plugin, na versão 7.4.1, e foram declarados no `package.json`.
2. **O app guarda só o próprio código, ícones e fontes latinas.** Os dados das fontes continuam no cache do cliente (IndexedDB), que nunca apaga o vencido. Sem internet, o cliente serve o guardado na hora, sem esperar as novas tentativas; sem nada guardado, ainda tenta a rede.
3. **As capas e fotos de outros sites ficam num cache próprio** (até 200, por 90 dias, servidas e atualizadas por trás). QA e PRD dividem a origem: o escopo entra no nome do cache, e a página do QA tem o próprio service worker. Por isso o service worker não usa a limpeza de precaches antigos do Workbox: ela apaga todo cache cujo nome contém o escopo, e o do PRD (`/discoteca/`) está dentro do nome do cache do QA.
4. **A versão nova espera a pessoa** (`registerType: 'prompt'`): uma faixa oferece "Atualizar agora", para não recarregar no meio de um registro.
5. **Avisos locais.**
   - A conferência roda ao abrir o app e ao seguir alguém, no máximo a cada 6 horas.
   - Cobre os artistas seguidos (Fase 6), e não os das jornadas e escutas: seguir é o pedido explícito de saber dos lançamentos.
   - Onde o navegador permite (Periodic Background Sync, no Chrome com o app instalado), o service worker também confere em segundo plano e notifica. O app pede essa conferência de novo a cada abertura e ao ser instalado, enquanto a notificação estiver ligada.
6. **Os avisos ficam em `configuracoes`**, sem tabela nova nem versão nova do banco, e contam como do navegador, como a permissão de guardar.
7. **No desenvolvimento e nos testes, sem service worker.** O Vitest usa um dublê do registro (`tests/stubs/pwa-register.ts`). O service worker é conferido na build, à mão.

## Consequências

- Quem usa iPhone ou outro navegador recebe o aviso ao abrir o app, não com ele fechado. O push de verdade fica para a Fase 8, com o servidor.
- Em segundo plano, o service worker tem fila própria de 1 req/s; se rodar enquanto o app está aberto, as duas filas podem somar 2 req/s por alguns segundos.
- Uma versão nova só entra depois do toque em "Atualizar agora", ou quando todas as abas do app forem fechadas.
