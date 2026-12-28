# 0035 — Novidades e Em alta por país

Data: 2026-12-23

## Contexto

A Fase 6 traz seguir artistas, Por vir, Em alta e Lançamentos por país, Talvez você goste e Saia da caixa ([fase-1.md](../fase-1.md), Roteiro). O dono escolheu:
- o modo automático, como nas Fases 2 a 5;
- um job diário no GitHub para o Em alta por país;
- os seguidos separados das jornadas.

O ListenBrainz não tem ranking por país. A Apple Music publica os mais tocados de cada país num feed aberto, mas sem o cabeçalho CORS, e por isso o navegador não consegue lê-lo.

## Decisões

1. **O Em alta por país vem de um arquivo gerado por dia.** O workflow `publicar.yml` ganhou um horário diário (9h UTC). Ele roda `scripts/gerar-em-alta.mjs`, que lê o feed da Apple Music de Brasil, Portugal, Estados Unidos e Reino Unido e acha cada álbum no MusicBrainz. Depois grava `dados/em-alta.json` no site e no QA.
   - A geração roda só no horário diário e no disparo manual, para não atrasar cada push.
   - Antes, toda publicação baixa o arquivo já publicado, que fica como reserva. O passo não derruba a publicação: se falhar, o site sai com o arquivo do dia anterior (ou sem nenhum, e a seção avisa).
   - O script desiste depois de 5 falhas seguidas do MusicBrainz. (Mudou na [0105](0105-em-alta-que-nao-para.md): ele reaproveita o arquivo publicado e tenta de novo.)
   - Ele usa a identificação genérica da Discoteca.
   - Um álbum vale quando o título e o artista batem com o MusicBrainz. O artista pode ser o primeiro do crédito ou o nome inteiro, para duplas como "Henrique & Juliano". O que não é achado fica de fora, e a posição mostra o lugar original no ranking.
2. **O mundo continua no ListenBrainz** ("Em alta na semana"), como no Início.
3. **Os lançamentos e o Por vir de um país usam a busca de edições do MusicBrainz**, pelo país e pela data da edição, só com álbuns oficiais. A busca devolve 100 edições por vez, pela relevância; o app junta até 3 páginas antes de ordenar pela data, e num país com mais de 300 edições na janela pode faltar alguma. O MusicBrainz tem poucas datas futuras, sobretudo de música brasileira; a seção diz que a fonte é ele.
4. **Seguir é separado da jornada:** a tabela `seguidos` (versão 4 do banco), no backup. Seguir não começa jornada, e começar jornada não segue.
5. **Seus artistas reúnem os seguidos, as jornadas e as escutas**, com os seguidos primeiro, até 25. A coluna do Início passa a usar a mesma lista.
6. **Talvez você goste reaproveita as Recomendações do Início**, com mais discos de referência (5) e mais sugestões (12). Saia da caixa sai das trilhas de gênero, porque elas já têm discos-chave com fonte.
7. **Entrada pelo Início**, com "Ver as novidades". O topo continua sem link, como na [0034](0034-trilhas-de-genero-curadas.md).

## Consequências

O Em alta por país fica com até um dia de atraso e depende do feed da Apple Music. Se o feed mudar, o arquivo deixa de sair e a seção avisa, sem quebrar o resto. Um país novo é uma linha em `scripts/em-alta/gerar.ts` e em `PAISES_DOS_LANCAMENTOS`. O arquivo não entra no repositório (`public/dados/` fica no `.gitignore`); no desenvolvimento, ele pode ser gerado à mão com `node scripts/gerar-em-alta.mjs public/dados/em-alta.json`.
