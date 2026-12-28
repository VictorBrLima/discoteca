import { useQuery } from '@tanstack/react-query'
import type { ArtistaMB } from '../../api/musicbrainz'
import { extratoPreferido, type Idioma } from '../../api/wikipedia'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { wikidataDoArtista } from '../../dominio/artista'
import type { ArtigoLido } from '../../dominio/artigo'
import { biografiaDoTexto } from '../../dominio/biografia'

export interface BioDoArtista {
  idioma: Idioma
  /** O título do artigo, para o crédito e o link. */
  titulo: string
  biografia: ArtigoLido
}

/**
 * A bio do artista: o item do Wikidata pelo MusicBrainz, o artigo em
 * português ou, sem ele, em inglês (história 62), em texto puro. null quando
 * não há artigo. Só roda quando a aba Biografia monta.
 */
export function useBiografia(
  mbid: string,
  artista?: ArtistaMB,
  /** Falso lê só o que a aba já buscou. */
  ativa = true,
) {
  const { wikidata, wikipedia } = useFontesDaBusca()
  return useQuery({
    queryKey: ['biografia', mbid],
    enabled: ativa && artista !== undefined,
    queryFn: async ({ signal }): Promise<BioDoArtista | null> => {
      const qid = artista ? wikidataDoArtista(artista) : null
      if (!qid) return null
      const artigos = (await wikidata.artigosDaWikipedia(qid, { signal })).dado
      const extrato = await extratoPreferido(wikipedia, artigos, { signal })
      return (
        extrato && {
          idioma: extrato.idioma,
          titulo: extrato.titulo,
          biografia: biografiaDoTexto(extrato.texto),
        }
      )
    },
  })
}
