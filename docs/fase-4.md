# Discoteca — Fase 4: Artista a fundo

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0033](decisoes/0033-fases-2-a-4-em-modo-automatico.md).

## Problema

A página do artista mostra a obra e a biografia, mas não o que vai além dela: os discos de outros artistas em que ele aparece, os prêmios da carreira e um estudo organizado. Completar a jornada também não dá nada em troca: nenhum ranking, nenhuma playlist e nenhuma sugestão de por onde seguir.

## Solução

Uma aba nova, **Carreira**, com Prêmios da carreira, Participações e o Estudo do artista, que fica trancado até a jornada ser completada ou o usuário revelar. Ao completar a jornada, a aba Jornada ganha três coisas feitas das notas do usuário: o **Ranking da discografia** (editável), a lista **Melhores de [artista]** com as faixas ♥ e as **Ramificações** (integrantes e outros projetos).

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F4-1 Aba Carreira | Prêmios da carreira (Wikidata) e Participações (MusicBrainz) |
| F4-2 Estudo do artista | Fases da carreira, influências, viradas e legado, trancado até completar |
| F4-3 Ao completar | Ranking da discografia, lista Melhores de e Ramificações |

## Histórias de usuário

1. Na aba Carreira, vejo os prêmios e as indicações do artista, por ano, com o disco premiado quando houver.
2. Vejo as participações: discos de outros artistas em que ele aparece nos créditos, em ordem de lançamento, com link para o disco.
3. Com a jornada completa (ou depois de "Revelar"), leio o Estudo do artista: fases da carreira, influências, os momentos de virada da minha jornada e o legado, com link para o artigo completo na Biografia.
4. Ao completar, vejo o Ranking da discografia, ordenado pelas minhas notas, e posso mudar a ordem; a ordem fica salva.
5. Crio a lista "Melhores de [artista]" com as minhas faixas ♥ dele, em ordem de lançamento, e ela aparece em Minhas Músicas.
6. Vejo as Ramificações: os integrantes com carreira própria e os outros grupos deles, com link para começar a jornada de cada um.

## Regras

- **Prêmios da carreira.** Uma consulta SPARQL pelo MBID do artista (P434) traz prêmios (P166) e indicações (P1411), com o ano (P585) e a obra premiada (P1686). Ficam em ordem de ano, os mais recentes primeiro, e os sem ano por último. Sem nenhum: "O Wikidata não tem prêmios registrados para este artista." Os rótulos vêm em português ou, sem ele, em inglês, como nos prêmios do disco (F1-11). Prêmios não são opinião da crítica e ficam abertos.
- **Participações.**
  - A listagem `release-group?artist=<mbid>&inc=artist-credits` devolve os álbuns em que o artista aparece em qualquer posição do crédito. Participações são os que não têm o artista como primeiro crédito.
  - Valem os mesmos filtros de tipo da Discografia: álbuns por padrão e os outros tipos com o filtro.
  - Páginas de 100, até 600 itens (o limite da discografia).
  - Cada linha mostra o ano, a capa de 44px, o título, o crédito completo ("Thom Yorke & …") e o link para o disco.
- **Estudo do artista.**
  - Lê o mesmo artigo da Biografia (pt, ou en se não houver) com `lerArtigo`. Seções:
    - Fases da carreira: as seções de história, carreira e trajetória, cada subtítulo uma fase, com as três primeiras frases do primeiro parágrafo;
    - Influências: estilo, influências, sonoridade;
    - Legado: legado, influência, reconhecimento.
    - Influências e legado mostram até dois parágrafos, cada um com até quatro frases, para o estudo não repetir a Biografia.
  - Momentos de virada vêm do usuário: os dois discos da jornada em que Sua nota mais subiu e mais caiu em relação ao disco anterior com nota.
  - Seção sem correspondência no artigo: "O artigo não tem esta parte."
  - Trancado (cadeado, como a crítica do disco) até a jornada completa ou "Revelar o estudo", que fica em `revelacoes` como `estudo-artista:<mbid>`.
- **Ranking da discografia.**
  - Só com a jornada completa. Entram os discos ouvidos da jornada.
  - A ordem inicial é Sua nota (maior primeiro), depois o número de escutas, depois a ordem de lançamento.
  - Os botões ↑/↓ (44px) mudam a ordem, que fica na tabela nova `rankings` (`artistaId`, `ordem: albumId[]`, `alteradoEm`), versão 2 do banco, exportada no backup. Um backup antigo, sem a tabela, continua válido.
  - "Restaurar pelas notas" apaga a ordem salva.
- **Melhores de.**
  - O botão cria uma lista em Minhas Músicas com as favoritas do artista (`retrato.album.artistaId`), em ordem de lançamento do disco e de posição da faixa.
  - Se a lista já existe (mesmo nome), o botão vira "Abrir a lista".
  - Sem favoritas, o botão fica desabilitado com "Marque faixas com ♥ para criar a lista".
- **Ramificações.**
  - Da consulta `artista` (já em cache) vêm os integrantes (`member of band`, backward). Para cada integrante, até 6, uma consulta `artista` traz os outros grupos dele (`member of band`, forward, sem este artista).
  - Aparecem os integrantes (como carreira solo) e os outros grupos, sem repetir, com link para a página de cada um.
  - Um artista solo (sem integrantes) mostra os grupos de que fez parte.
  - Sem nada: a seção não aparece.

## Telas

- A aba Carreira entra entre Jornada e Biografia. Com cinco abas, a lista de abas rola na horizontal abaixo de 480px, sem barra, com a aba ativa à vista.
- Ao completar, um bloco no fim da aba Jornada, "Você completou [artista]", com as três seções em sequência.

## Fora do escopo

Criar playlist no Spotify (Fase 10), cartão do ranking para compartilhar e trilhas de gênero (Fase 5).

## Decisões de teste

Domínio em testes de unidade: prêmios ordenados, participações filtradas, viradas, ordem inicial do ranking, ramificações sem repetir. Telas com MSW e fixtures novas, gravadas com `scripts/gravar-fixture.mjs`: `wikidata/premios-radiohead`, `musicbrainz/participacoes-radiohead` e `musicbrainz/artista-thom-yorke`. Teste da migração do banco de 1 para 2.
