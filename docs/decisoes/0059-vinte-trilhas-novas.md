# 0059. Vinte trilhas novas, dez do mundo e dez do Brasil

Data: 25/12/2026. Pedido do usuário: "criar inicialmente mais 20 Trilhas, sendo 10 pensando em gêneros nacionais e mais 10 os mais escutados mundialmente."

## Decisões

1. **Dez trilhas do mundo:** Pop, Rock clássico, Hip-hop, Eletrônica, R&B e soul, Heavy metal, Indie, Punk, Pós-punk e new wave, e Folk e cantautores. Os discos e os ids saem do índice de busca do app, que veio dos mais ouvidos do ListenBrainz e do MusicBrainz.
2. **Dez trilhas do Brasil, em duas etapas:** Samba, Bossa nova, Soul e funk brasileiro, Rock brasileiro, Rap nacional, Sertanejo, Forró e baião, Pagode, Axé e música baiana, e Nova MPB. A curadoria está em `scripts/trilhas/nacionais.json`. O `scripts/resolver-trilhas.mjs` busca os ids no MusicBrainz e grava só as que ficam com 15 discos ou mais. Nenhum id é escrito à mão. As dez foram geradas em 25/12/2026, com 175 discos.
3. **A fonte de cada disco nacional é conferida pelo script:** o artigo do disco na Wikipedia ou, sem ele, o do artista, achados pelo Wikidata. Sem nenhum dos dois, o disco fica de fora.
4. **No sertanejo, no axé e em outros gêneros de palco, um disco ao vivo pode entrar**, marcado na curadoria: ali ele é o original.
5. **A página das trilhas tem grupos:** Suas trilhas, Do Brasil e Do mundo. No Início e no Explorar, que mostram só algumas, as dos dois grupos se alternam.
6. **"Saia da caixa" tira um disco de cada trilha**, sem repetir, começando pelas menos ouvidas. Antes, com muitas trilhas, os seis viriam da mesma.

## Conferência da lista nacional (25/12/2026)

- A primeira lista veio de memória: 140 dos 175 discos bateram na primeira busca. Os outros 35 tinham o nome ou o ano diferente, ou não estavam no MusicBrainz.
- **Dez discos foram trocados**, porque faltavam no MusicBrainz, estavam lá só com a data de uma reedição (o que quebraria a ordem de lançamento) ou não eram o disco da música citada: os de Tonico & Tinoco (entrou Inezita Barroso), Banda Reflexu's (entrou É o Tchan), Marinês, Trio Nordestino, Margareth Menezes, Art Popular, Katinguelê, Os Travessos, Rubel e o de Lucy Alves.
- As músicas citadas nos textos foram conferidas nas faixas de cada disco no MusicBrainz.
- `tipoErrado`, na curadoria, aceita um disco que o MusicBrainz classifica errado: "Pergunte a Quem Conhece" está lá como audiolivro.

## Limites

- A data é a do MusicBrainz, como no resto do app. "João Gilberto" (1961) aparece como 1962, "Samba Esporte Fino" (2001) como 2002 e "Tim Maia Racional, Volume 1" (1975) como 1974. A correção é lá.

- Latina, K-pop, country, jazz e reggae estão entre os mais ouvidos do mundo e ficaram de fora: o índice tem poucos discos deles. Entram pelo mesmo script.
- A data das trilhas do mundo é só o ano, como está no índice.
