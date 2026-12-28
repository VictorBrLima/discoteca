# Discoteca — Fase 2: Perfil

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0033](decisoes/0033-fases-2-a-4-em-modo-automatico.md). Vale tudo o que a Fase 1 decidiu (camadas, cliente, testes, opinião primeiro, DESIGN.md).

## Problema

Depois de algumas semanas de uso, o usuário tem escutas, notas, jornadas e um Quero ouvir, mas nenhum lugar que diga quem ele é como ouvinte: quais artistas e gêneros mais ouve, quais discos escolheria para se apresentar, o que já ouviu e o que ainda quer ouvir.

## Solução

Uma tela **Perfil** (`/perfil`), lida só do banco local e da consulta de artista que já existe (gêneros do MusicBrainz). Ela junta o que a Fase 1 já registra, sem pedir dado novo, exceto a vitrine de cinco discos.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F2-1 Perfil | Rota, ícone no topo, números, vitrine, artistas e gêneros favoritos, resumo do que ouviu e do que quer ouvir |

## Histórias de usuário

1. Como ouvinte, abro o Perfil pelo topo e vejo meus números: discos ouvidos, escutas, resenhas, artistas completos e faixas ♥.
2. Escolho até cinco discos ouvidos para a vitrine **Seus cinco discos**, na ordem que eu quiser, e troco quando quiser.
3. Vejo meus **artistas favoritos**, calculados pelas minhas notas e escutas, com a média e quantos discos ouvi de cada um.
4. Vejo meus **gêneros favoritos**, vindos dos gêneros que o MusicBrainz dá aos artistas que mais ouço.
5. Vejo um resumo do que **ouvi** (os últimos discos e as jornadas em andamento e completas) e do que **quero ouvir** (quantos discos e artistas, com as capas dos mais recentes), com links para a Biblioteca (Ver na Biblioteca), o Diário (Ver o Diário) e o Início (Ver no Início, junto das jornadas).
6. Sem nenhuma escuta, o Perfil explica o que vai aparecer ali e leva à busca.

## Regras

- **Números.** Discos ouvidos são os álbuns com pelo menos uma escuta. Artistas completos são as jornadas completas (regra da Fase 1). Faixas ♥ é o total de favoritas.
- **Vitrine.** Até 5 álbuns, só entre os ouvidos. Fica em `configuracoes`, chave `vitrine`, como uma lista ordenada de `albumId`, e vai no backup com as outras configurações. O retrato do disco vem das escutas, então a vitrine funciona sem rede. Um disco que deixa de ter escutas sai da vitrine ao ser exibido.
- **Artistas favoritos.** Entram os artistas com pelo menos 2 discos ouvidos e pelo menos uma nota. A pontuação é a média de Sua nota (a da Biblioteca; sem ela, a da escuta mais recente) mais 0,25 por disco ouvido além do segundo, até +1. Aparecem os 5 primeiros; no empate vence quem foi ouvido por último. Com menos de 2 artistas elegíveis, a seção explica a regra.
- **Gêneros favoritos.** Pegam-se os 25 artistas com mais discos ouvidos. Cada gênero do artista (o campo `genres` da consulta `artista`, já em cache) soma o número de discos ouvidos dele, ponderado pela contagem de votos do gênero normalizada no artista. Aparecem os 3 primeiros; os 8, em barras, ficam em Seus números ([0075](decisoes/0075-trilhas-e-acabamento.md)). Os pedidos passam pela fila de 1 req/s; enquanto faltam artistas, a seção diz "Lendo os gêneros no MusicBrainz: 12 de 25 artistas".
- **Resumo do que ouviu.** Os 6 últimos discos ouvidos (capa, título, data), as jornadas em andamento ("Disco 5 de 12") e as completas.
- **Resumo do que quer ouvir.** Total de discos e artistas no Quero ouvir e as 6 capas mais recentes, com link para a Biblioteca filtrada em Quero ouvir.

## Telas

- O título "Seu perfil" em display, como as outras telas pessoais (Biblioteca, Diário), e os números numa linha.
- Abaixo, "Seus cinco discos", com o botão **Editar** que abre um diálogo: os discos ouvidos com busca por título ou artista, ordem por botões ↑/↓ (44px) e Tirar.
- Duas colunas a partir de 1000px: à esquerda, a vitrine, os artistas e os gêneros; à direita, o resumo. Abaixo de 1000px, uma coluna.
- Ícone de pessoa no topo, ao lado da engrenagem, com o nome acessível "Perfil".

## Fora do escopo

Foto ou nome do usuário (chegam com a conta, na Fase 8), perfil público (Fase 9) e estatísticas detalhadas (Fase 3).

## Decisões de teste

Domínio com testes de unidade (pontuação dos artistas, peso dos gêneros, vitrine filtrada). Tela com MSW e a fixture `artista-radiohead`. O e2e ganha um passo: abrir o Perfil depois da primeira escuta.
