# 0004 — Cache persistente das APIs

6 dez 2026 · aceita

As respostas das APIs ficam salvas no IndexedDB, numa tabela separada dos dados do usuário, com validade por tipo: busca 1 dia; discografia 7 dias; edições e faixas 30 dias; Wikipedia e Wikidata 30 dias. Sem isso, o limite de 1 req/s do MusicBrainz tornaria cada recarga lenta (no protótipo, o cache vivia só na memória).

O TanStack Query cuida apenas dos estados de carregando e erro em memória. O backup exporta os dados do usuário, nunca o cache.
