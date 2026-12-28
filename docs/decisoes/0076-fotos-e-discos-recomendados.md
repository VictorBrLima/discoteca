# 0076. Fotos em Quero conhecer e capas nos Recomendados

28 dez 2026 · aceita · muda em parte a [0005](0005-listenbrainz-no-lugar-do-lastfm.md), a [0032](0032-inicio-em-duas-colunas.md) e a [0043](0043-quero-ouvir-e-quero-conhecer.md)

No QA, "Quero conhecer" e "Recomendados para você" só mostravam iniciais. Eram duas causas:

- **Quero conhecer** nunca pedia a foto: a fileira nasceu com as iniciais.
- **Recomendados** perguntava o álbum mais ouvido de cada artista a `/1/popularity/top-release-groups-for-artist` do ListenBrainz, que passou a responder 401 (exige chave, por causa de robôs). Sem o álbum, sobravam as iniciais. O bloco "Álbum" das Primeiras impressões sumia pelo mesmo motivo.

O Perfil tinha um terceiro defeito: usava o nome do arquivo da foto como endereço, e "Artistas favoritos" caía sempre nas iniciais.

## Decisão

- **Um componente só, `FotoDoArtista`,** com as fotos pedidas em lote por `useFotosDosArtistas`: Quero conhecer, Recomendados, Em alta na semana, Perfil e a busca. Sem foto, ou quando ela não carrega, ficam as iniciais, sem aviso.
- **O disco recomendado sai de duas consultas para a lista toda:** o Wikidata dá os álbuns de cada artista, sem ao vivo, coletâneas, remixes e EPs, e `/1/popularity/release-group`, que continua aberto, diz as escutas. Vale o mais ouvido. Se as escutas falham ou passam de 2 s, vale o que tem artigo em mais Wikipedias.
- **Artista recomendado sem disco aparece com a foto.** Enquanto a capa não vem, o lugar dela mostra o degradê do carregamento, não as iniciais.
- **Primeiras impressões** escolhe o álbum entre os discos de estúdio da discografia, pelas mesmas escutas.

## Descartado

- **Usar uma chave do ListenBrainz:** num site estático, ela ficaria pública.
- **Pedir a discografia de cada recomendado ao MusicBrainz:** a 1 req/s, seriam pelo menos seis segundos só nos pedidos.
