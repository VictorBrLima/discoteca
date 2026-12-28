# 0067 — Gêneros, décadas, "Neste dia" e o ritmo semanal

26 dez 2026 · aceita · entrega 8 do plano

Descobrir por gênero só existia nas trilhas, que são curadas uma a uma. Faltava um lugar para quem quer "os discos de shoegaze" ou "os anos 80", e um motivo para abrir o app num dia sem disco novo.

## Decisão

- **Uma página por gênero e uma por década** (`/genero/shoegaze`, `/decada/1980`), abertas sem conta. Cada uma traz os discos originais mais conhecidos (60 no gênero, 100 na década), [na ordem de lançamento](../../CLAUDE.md), com o que a pessoa já registrou embaixo da capa. A do gênero separa por década, mostra os gêneros próximos e, quando existe, a trilha curada. A da década separa por ano e tem os gêneros dela como filtro.
- **O peso escolhe os discos, mas não aparece nem ordena.** É a [opinião própria primeiro](../../CLAUDE.md): a página não é um ranking.
- **Os dados saem de um arquivo do app,** gerado por `scripts/gerar-explorar.mjs`, como o índice da busca ([0007](0007-busca-em-duas-camadas.md)). Perguntar ao MusicBrainz na hora custaria vários pedidos por página, e a busca dele não sabe ordenar por importância.
  - O peso de um disco é o número de edições que ele teve no MusicBrainz, mais até 50 pontos pela posição entre os mil mais ouvidos do ListenBrainz. As edições mostram o que atravessou o tempo, também no samba e no jazz; o ranking, os discos novos, que quase não têm reedição.
  - O MusicBrainz diz também a data do original, o tipo e os gêneros. Um gênero conta quando tem pelo menos um quarto dos votos do mais votado do disco, e na página dele o peso é multiplicado pela parte dos votos: no samba, um disco de samba passa à frente de um pop com um voto de samba.
  - Cada página tem no máximo três discos do mesmo artista. Sem isso, o rock seria metade Beatles e Bruce Springsteen, e a página serve para descobrir.
  - Entram todos os discos com pelo menos 15 edições; as páginas que ficam curtas são completadas com os de menos edições. O MusicBrainz devolve no máximo 500 resultados por busca, por isso a coleta vai ano a ano.
  - Os gêneros são os que aparecem nos discos mais conhecidos, mais uma lista fixa de brasileiros e outros que o ranking não traz. Nela, quando há poucos discos, valem até seis do mesmo artista.
  - Um gênero com menos de 20 discos (12, se está na lista fixa) não ganha página.
- **"Neste dia" em dois lugares.** No Explorar, os discos que saíram naquele dia e mês. Na coluna do Início, o que a pessoa ouviu naquele dia em outros anos, só quando há algo.
- **O ritmo é um gráfico, e não uma sequência a manter.** "Seu ritmo", em Seus números, mostra os discos das últimas 12 semanas e a média, contada desde a primeira escuta. Não há meta, aviso nem "não quebre a corrente": ouvir um disco com calma não pode parecer atraso.
- **Os gêneros viram links** na ficha do álbum, na do artista e no Perfil, quando têm página.

## Limites aceitos

- Tropicália, pagode, samba-rock, baião e funk carioca ainda não têm página: o MusicBrainz tem menos de 12 discos com esses gêneros.
- Os dados envelhecem até alguém rodar o script de novo (perto de meia hora). A página diz o mês em que foram gerados.
- Disco muito reeditado não é sempre o melhor do gênero, e o ranking pende para o rock e o pop em inglês. As trilhas continuam sendo o caminho escolhido a dedo.
- O ListenBrainz tem os ouvintes de cada disco, o que daria uma escolha melhor, mas passou a pedir uma chave nesse endereço por causa de coletas em massa. Ficou de fora.
- Os gêneros são os votos do MusicBrainz. As [correções da comunidade](0063-correcoes-da-comunidade.md) aparecem na ficha do disco, mas ainda não mudam as páginas.
- 1º de janeiro fica sem "Neste dia": no MusicBrainz, costuma querer dizer "só se sabe o ano".
