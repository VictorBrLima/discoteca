# 0059. Vinte trilhas novas, dez do mundo e dez do Brasil

Data: 25/12/2026. Pedido do usuário: "criar inicialmente mais 20 Trilhas, sendo 10 pensando em gêneros nacionais e mais 10 os mais escutados mundialmente."

## Decisões

1. **Dez trilhas do mundo:** Pop, Rock clássico, Hip-hop, Eletrônica, R&B e soul, Heavy metal, Indie, Punk, Pós-punk e new wave, e Folk e cantautores. Os discos e os ids saem do índice de busca do app, que veio dos mais ouvidos do ListenBrainz e do MusicBrainz.
2. **Dez trilhas do Brasil, em duas etapas:** Samba, Bossa nova, Soul e funk brasileiro, Rock brasileiro, Rap nacional, Sertanejo, Forró e baião, Pagode, Axé e música baiana, e Nova MPB. A curadoria está em `scripts/trilhas/nacionais.json`. O `scripts/resolver-trilhas.mjs` busca os ids no MusicBrainz e grava só as que ficam com 15 discos ou mais. Nenhum id é escrito à mão.
3. **A fonte de cada disco nacional é conferida pelo script:** o artigo do disco na Wikipedia ou, sem ele, o do artista, achados pelo Wikidata. Sem nenhum dos dois, o disco fica de fora.
4. **No sertanejo, no axé e em outros gêneros de palco, um disco ao vivo pode entrar**, marcado na curadoria: ali ele é o original.
5. **A página das trilhas tem grupos:** Suas trilhas, Do Brasil e Do mundo.
6. **"Saia da caixa" tira um disco de cada trilha**, sem repetir, começando pelas menos ouvidas. Antes, com muitas trilhas, os seis viriam da mesma.

## Limites

- Latina, K-pop, country, jazz e reggae estão entre os mais ouvidos do mundo e ficaram de fora: o índice tem poucos discos deles. Entram pelo mesmo script.
- A data das trilhas do mundo é só o ano, como está no índice.
