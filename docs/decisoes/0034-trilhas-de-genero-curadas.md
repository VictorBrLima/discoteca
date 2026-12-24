# 0034 — Trilhas de gênero curadas

Data: 2026-12-23

## Contexto

A Fase 5 traz a jornada pela história de um gênero. A visão original ([especificacao.md](../especificacao.md), "Jornada por gênero") já pedia trilhas curadas, em arquivos de dados editáveis e com a fonte de cada escolha. Ela também sugeria começar por uma trilha internacional e depois fazer uma brasileira. O dono escolheu:
- o modo automático, como nas Fases 2 a 4;
- as trilhas de Rock alternativo e de MPB;
- deixar o usuário só tirar e restaurar discos, sem acrescentar.

## Decisões

1. **Trilhas em arquivos JSON** em `src/dados/trilhas/`, uma por arquivo, listadas em `catalogo.ts`. Cada disco tem:
   - o release group e o artista do MusicBrainz, conferidos por script na busca dele;
   - a data do primeiro lançamento, a década e o subgênero;
   - uma linha de por que importa e a fonte da escolha.

   Um teste confere cada arquivo: campos vazios, discos repetidos e uma década que não bate com o ano.
2. **Fontes citadas por disco.** São as listas da Rolling Stone (500 maiores álbuns, 2020) e da Rolling Stone Brasil (100 maiores discos da música brasileira, 2007), ou o artigo do disco na Wikipedia quando o disco não está nelas. A trilha lista as fontes no fim.
3. **O progresso sai das escutas**, como na jornada por artista. A trilha não registra nada por conta própria: uma escuta já registrada conta, e marcar como ouvido abre o mesmo diálogo de escuta.
4. **Uma tabela nova, `trilhas`** (versão 3 do banco). Guarda só o que a trilha tem de próprio: quando foi começada e os discos tirados. Entra no backup, e um backup antigo, sem ela, continua válido.
5. **Tirar e restaurar, sem acrescentar.** Assim a trilha continua comparável e o progresso fica simples. Acrescentar discos fica para depois.
6. **A linha de por que importa fica aberta.** Ela não é nota da crítica: é o guia da trilha, como o nome do subgênero. A crítica e o estudo do disco continuam trancados na página do álbum.
7. **"Aprofundar" leva à aba Jornada do artista**, para começar a jornada dele. O lugar na trilha não se perde, porque o progresso é das escutas.
8. **Entrada pelo Início**, com uma seção "Trilhas de gênero" que aparece também para quem ainda não registrou nada, e pela página `#/trilhas`. O topo não ganha link, para não apertar a navegação entre 1000 e 1180px.

## Consequências

Uma trilha nova é um arquivo JSON e uma linha no catálogo, sem mudar código. As trilhas brasileiras dependem mais da curadoria, porque o MusicBrainz e o Wikidata têm menos dados sobre música brasileira. Um disco que o MusicBrainz juntar ou trocar de id precisa ser corrigido no arquivo; o teste do catálogo não pega isso, porque não usa a rede.
