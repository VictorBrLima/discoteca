# 0002 — Dados do usuário guardados pelos IDs do MusicBrainz

Data: 2026-12-06 · Situação: aceita

## Contexto

O protótipo guarda as favoritas pela posição da faixa (`grupo|disco|posição`) e uma única nota e resenha por disco. Isso quebra quando o usuário troca de edição (original × remaster) e não comporta re-escutas nem o Diário por data. Mudar isso depois de haver dados reais exigiria migração.

## Decisão

Toda referência a música usa o MBID do MusicBrainz: grupo de lançamento para o disco, lançamento para a edição escolhida, gravação para a faixa e artista para o artista. O banco Dexie `discoteca` tem estas tabelas:

| Tabela | Chave | Campos principais |
| --- | --- | --- |
| `discos` | MBID do grupo de lançamento | nota (inteiro de 1 a 10, meias estrelas), resenha, querOuvir, curtido, edição escolhida, link do Spotify manual; título, artista e data copiados para funcionar offline |
| `escutas` | id automático | MBID do disco, data (aceita retroativa), nota do dia, trecho da resenha |
| `faixas` | MBID da gravação | MBID do disco, curtida, nota opcional, título, posição na edição original, ID da faixa no Spotify (quando existir) |
| `jornadas` | id | tipo (artista ou gênero), alvo, modo (Essencial, Completo, Arqueólogo), iniciada em, concluída em |
| `listas` e `itensLista` | UUID | tipo (faixas ou álbuns), nome; item com referência, ordem fracionária e comentário |
| `ajustesTrilha` | trilha + item | adicionado, removido, nota pessoal |
| `config` | chave | chave do Last.fm, preferências, data do último backup |

Regras gerais:

- Todo registro tem `atualizadoEm`; apagar marca `apagadoEm` em vez de remover, para permitir sincronização futura.
- O progresso de uma jornada é calculado (lista ordenada × `discos`), não guardado.
- O backup tem o formato `{ formato: "discoteca", versao, exportadoEm, dados }`; a importação valida e migra versões antigas. A chave do Last.fm e tokens do Spotify não entram no backup.
- O app pede `navigator.storage.persist()` e lembra o usuário de fazer backup.
- Um importador converte o backup JSON do protótipo (`discoteca-v2`), traduzindo favoritas por posição em MBIDs de gravação.
- O banco e o backup chegam na mesma issue, antes de o app ser usado de verdade.
