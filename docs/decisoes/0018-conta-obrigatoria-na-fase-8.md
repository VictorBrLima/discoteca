# 0018 — Conta obrigatória a partir da Fase 8

17 dez 2026 · aceita, substituída em parte pela [0060](0060-catalogo-aberto-sem-conta.md) · substitui em parte a [0008](0008-hub-roteiro-e-opiniao-primeiro.md)

A [0008](0008-hub-roteiro-e-opiniao-primeiro.md) fez da conta um extra: o app funcionaria sem ela, e a conta serviria só para sincronizar. O rumo do produto mudou. A Discoteca quer ser o hub de quem gosta de música, com o diário igual no app e no site, contagem de resenhas por disco, “Em alta na Discoteca”, ranking do site e recap. Tudo isso pede um servidor, e manter dois modos de uso (com e sem conta) dobraria o trabalho de cada tela que lê ou grava dados.

**Decisão:**

- **A partir da Fase 8, todo uso exige conta.** O servidor passa a ser a fonte dos dados: notas, resenhas, favoritas, status, marcadores e progresso. O app instalável (Fase 7) e o site leem e gravam na mesma conta. O navegador guarda uma cópia, para abrir rápido e funcionar sem rede, e sincroniza quando volta a ter conexão.
- **Até a Fase 8, nada muda.** As Fases 1 a 7 continuam sem servidor, com os dados no navegador (IndexedDB via Dexie) e o site estático no GitHub Pages.
- **A chegada da conta não perde nada.** No primeiro login, o que está no navegador sobe para a conta. Os IDs do MusicBrainz como chave ([0003](0003-escutas-e-ids-do-musicbrainz.md)) valem igual no navegador e no servidor, o que torna essa subida uma cópia, não uma tradução.
- **Os dados continuam do usuário.** Exportação completa (o backup da Fase 1 continua) e apagar a conta com todos os dados ficam disponíveis desde o primeiro dia da Fase 8. A comunidade (Fase 9) continua opcional: a conta é obrigatória, publicar não.
- **O site continua estático.** O servidor é um serviço à parte, chamado pelo navegador por `cliente.obter`, como as outras fontes. O GitHub Pages segue servindo o app.
- **Os agregados do site** (contagens, Em alta, ranking) saem de consultas no servidor, recalculadas por tarefa agendada, e não a cada visita.

**Candidatos, para decidir quando a Fase 8 começar:** Supabase (Postgres, login pronto, regras de acesso por linha), o recomendado, porque contagens e rankings são consultas de agrupar e ordenar, e o Postgres permite migrar depois; Cloudflare Workers com D1; Firebase; Neon ou Turso com API própria. Os limites dos planos gratuitos mudam com frequência e serão conferidos na hora. Critérios: plano gratuito que comporte o começo, login incluído, SQL para os agregados, e um caminho de saída sem recursos exclusivos do fornecedor.

**Descartado:**

- **Conta opcional, com o app funcionando também sem ela** (a regra da 0008). Cada tela teria dois caminhos de dados, e os recursos do site (contagens, Em alta, ranking) não existiriam para quem não tem conta.
- **Servidor desde já.** Atrasaria a Fase 1 e traria custo e manutenção antes de haver o que sincronizar.
