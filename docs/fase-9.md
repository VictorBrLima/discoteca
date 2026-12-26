# Discoteca — Fase 9: Comunidade

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0038](decisoes/0038-comunidade.md). Como configurar o servidor: [conta-no-supabase.md](conta-no-supabase.md#fase-9-a-comunidade).

Quem vê cada publicação, os cinco discos na página da pessoa e as listas de discos vieram depois, na [0065](decisoes/0065-perfil-publico-listas-de-discos-e-quem-ve.md). Os comentários por disco, os avisos, as resenhas em destaque e o gosto em comum estão na [0068](decisoes/0068-conversar.md).

## Problema

As resenhas e as listas ficam só com quem as escreveu. Não há como saber o que as pessoas de gosto parecido estão ouvindo, nem como mostrar uma lista a um amigo dentro da Discoteca.

## Solução

- **Publicar uma a uma:** tudo continua privado. Cada escuta com nota ou resenha, e cada lista, ganha um botão Publicar. Na primeira publicação, a pessoa escolhe o seu @.
- **Pessoas:** a página pública de cada pessoa (`/pessoa/:arroba`), com Seguir, o número de seguidores e o que ela publicou.
- **Feed:** a página Comunidade (`/comunidade`) traz as publicações de quem você segue, a busca de pessoas e quem curtiu o que você publicou. No Início, a coluna da direita mostra as três mais novas.
- **No Álbum:** a aba Comunidade, trancada até a primeira escuta como a Crítica, com as resenhas publicadas e os números da Discoteca (quantas resenhas, a média).
- **Números do site:** "Em alta na Discoteca" nas Novidades, os discos que mais gente registrou nos últimos 7 dias.
- **Curtir, denunciar e bloquear:** curtir resenhas e listas; denunciar uma publicação; bloquear uma pessoa.
- **Push com o app fechado:** com a notificação ligada e a conta dentro, o servidor confere os lançamentos dos artistas seguidos de hora em hora e avisa pelo push.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F9-1 Publicar e pessoas | O servidor (`supabase/comunidade.sql`), o @, Publicar nas escutas e nas listas, a página da pessoa, Seguir, a publicação aberta (`/comunidade/:id`) |
| F9-2 Feed e Álbum | A página Comunidade, o bloco do Início, a aba Comunidade do Álbum com os números, Em alta na Discoteca |
| F9-3 Curtir, denunciar e bloquear | As curtidas (com as recebidas), a denúncia, o bloqueio e as pessoas bloqueadas em Configurações › Sua conta |
| F9-4 Push | A inscrição do aparelho, o service worker, a Edge Function `conferir-lancamentos` e o agendamento (`supabase/push.sql`) |

## Histórias de usuário

1. Na página do álbum, numa escuta com resenha, toco em Publicar. Na primeira vez escolho o meu @ (a Discoteca sugere um pelo meu nome), e a resenha vai para a comunidade.
2. Toco de novo e ela sai da comunidade.
3. Publico uma das minhas listas; quem abre vê as faixas, e cada faixa leva ao álbum na edição certa.
4. Procuro uma pessoa pelo nome ou pelo @, abro a página dela e a sigo.
5. Na Comunidade, vejo as resenhas e as listas de quem sigo, da mais nova, e carrego mais no fim.
6. No Início, a coluna da direita mostra as três publicações mais novas e quantos avisos novos tenho.
7. Na aba Comunidade de um disco que já ouvi, vejo quantas resenhas há na Discoteca, a média e as resenhas.
8. Nas Novidades, vejo os discos em alta na Discoteca na última semana.
9. Curto uma resenha. Na Comunidade, vejo quem curtiu as minhas.
10. Denuncio uma publicação ofensiva, escolhendo o motivo.
11. Bloqueio uma pessoa: deixamos de nos seguir e de ver o que o outro publica. Desbloqueio em Configurações.
12. Com a notificação de lançamentos ligada, recebo o aviso de um disco novo com o app fechado, até no computador.

## Regras

- **Privado por padrão:** nada vai à comunidade sem Publicar. A publicação é um ponteiro para o registro na conta: editar a resenha ou renomear a lista muda a publicação; apagar a escuta ou a lista a tira da comunidade.
- **Só o que tem opinião:** só as escutas com nota ou resenha mostram Publicar. Uma lista vazia não mostra.
- **O @:** de 3 a 20 letras minúsculas, números ou `_`, único na Discoteca. A sugestão vem do nome da conta, sem acentos.
- **Opinião própria primeiro:** a aba Comunidade do Álbum segue a mesma trava da Crítica, e o mesmo Revelar agora vale para as duas.
- **Feed:** as suas publicações e as de quem você segue, 20 por vez, da mais nova.
- **Ambientes:** o QA e o PRD têm comunidades separadas, como os dados da conta. O @ é da pessoa, o mesmo nos dois.
- **Números do site:** recalculados de hora em hora no servidor. Em alta na Discoteca conta pessoas distintas, e cada disco precisa de pelo menos 2 no PRD (1 no QA e no Dev, para testar). A média do disco usa as notas das resenhas publicadas.
- **Curtir:** não se curte o que é seu. A curtida aparece na hora e volta atrás se o servidor recusar.
- **Bloquear:** desfaz os seguimentos nos dois sentidos, e a pessoa bloqueada some do feed, da busca, do Álbum e da sua página para quem bloqueou. As denúncias são respondidas em Correções › Denúncias ([0063](decisoes/0063-correcoes-da-comunidade.md)).
- **Push:** só com conta, a notificação ligada e a chave VAPID no build. Com o push, a conferência local da Fase 7 continua registrando os discos novos no Início e nas Novidades, mas não mostra a notificação, para não avisar duas vezes. Cada disco é avisado uma vez por pessoa. Apagar a conta apaga as inscrições.
- **Sem conta:** os testes e o Dev sem servidor ficam como antes; a comunidade explica que precisa da conta.

## Telas

- **Comunidade (`/comunidade`):** três abas, Seguindo (o feed), Em destaque e Avisos; ao lado, Encontrar pessoas e Correções. A entrada fica no Início (o título do bloco) e no Perfil; o topo já não tem espaço no celular.
- **Pessoa (`/pessoa/:arroba`):** a foto, o nome, o @, os seguidores, Seguir e Bloquear, e as publicações.
- **Publicação (`/comunidade/:id`):** a lista com as faixas, ou a resenha com o disco.
- **Álbum:** a terceira aba, Comunidade, só com conta.
- **Início:** o bloco Comunidade na coluna da direita, logo abaixo do botão de registrar ([0032](decisoes/0032-inicio-em-duas-colunas.md)).
- **Novidades:** Em alta na Discoteca, depois de Em alta.
- **Configurações › Sua conta:** o seu @ e as pessoas bloqueadas.

## Fora do escopo

- Comentários em cada resenha: a conversa é do disco ([0068](decisoes/0068-conversar.md)).
- Mensagens entre pessoas.
- Notificação de curtidas e de novos seguidores com o app fechado (as curtidas ficam no Início e na Comunidade).
- Moderação pela interface: veio depois, com as correções ([correcoes.md](correcoes.md)).
- Publicar em outras redes.

## Decisões de teste

- **Domínio:** a sugestão do @ e a chave VAPID.
- **Edge Function:** a lógica em `supabase/functions/conferir-lancamentos/logica.ts`, testada pelo Vitest: os artistas de cada pessoa, a busca, os discos de estúdio, um aviso por disco e o texto.
- **Telas:** com uma comunidade falsa (`tests/dados/comunidadeFalsa.ts`): publicar com a escolha do @ (e o @ em uso), a aba do Álbum trancada e aberta, curtir, o feed, a busca, a pessoa (seguir, bloquear), a denúncia, a lista publicada, o bloco do Início, Em alta na Discoteca e o desbloqueio nas Configurações.
- **Sem e2e da comunidade:** o e2e roda sem servidor. O SQL, a Edge Function e o push de verdade são validados no QA.
