# 0003 — Cache das APIs num banco separado e fila única do MusicBrainz

Data: 2026-12-06 · Situação: aceita

## Contexto

O MusicBrainz aceita cerca de 1 requisição por segundo por IP e, ao exceder, recusa todas com 503. O protótipo faz até 6 chamadas por disco para achar o link do Spotify. Há três lugares possíveis para cache (service worker, React Query e IndexedDB), o que gera dados divergentes se todos guardarem respostas.

## Decisão

- As respostas das APIs ficam num banco Dexie separado, `discoteca-cache`, gerenciado só por `src/api`. Pode ser apagado sem perda de dados do usuário e não entra no backup.
- Validade por tipo: busca 1 dia, discografia 7 dias, edições e faixas 30 dias.
- React Query cuida só dos estados de tela (carregando, erro, recarregar), lendo dos módulos de `src/api`.
- O service worker guarda só a casca do app e as capas (com limite de entradas).
- Uma fila única em `src/api/fila.ts` espaça as chamadas ao MusicBrainz em 1,1 s e espera mais a cada 503. Entre abas, a fila usa Web Locks.
- Edições e links do Spotify são buscados quando o disco é aberto ou entra na jornada, não para a discografia inteira.
- No navegador, o JavaScript não consegue trocar o `User-Agent`: vale o do navegador. O script Node que grava fixtures envia `Discoteca/0.1 ( https://github.com/VictorBrLima/discoteca )`.
- Chamadas à Wikidata e à Wikipedia enviam o cabeçalho `Api-User-Agent`, como pede a Wikimedia.
