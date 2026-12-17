import { useQuery } from '@tanstack/react-query'
import type { ArtistaMB } from '../../api/musicbrainz'
import type { Idioma } from '../../api/wikipedia'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { wikidataDoArtista } from '../../dominio/artista'
import { biografiaDoTexto, type Biografia } from '../../dominio/biografia'

export interface BioDoArtista {
  idioma: Idioma
  /** O título do artigo, para o crédito e o link. */
  titulo: string
  biografia: Biografia
}

/**
 * A bio do artista: o item do Wikidata pelo MusicBrainz, o artigo em
 * português ou, sem ele, em inglês (história 62), em texto puro. null quando
 * não há artigo. Só roda quando a aba Biografia monta.
 */
export function useBiografia(mbid: string, artista?: ArtistaMB) {
  const { wikidata, wikipedia } = useFontesDaBusca()
  return useQuery({
    queryKey: ['biografia', mbid],
    enabled: artista !== undefined,
    queryFn: async ({ signal }): Promise<BioDoArtista | null> => {
      const qid = artista ? wikidataDoArtista(artista) : null
      if (!qid) return null
      const artigos = (await wikidata.artigosDaWikipedia(qid, { signal })).dado
      // Um artigo em português que volta sem texto cede a vez ao inglês.
      for (const idioma of ['pt', 'en'] as const) {
        const titulo = artigos[idioma]
        if (!titulo) continue
        const extrato = (await wikipedia.extrato(idioma, titulo, { signal }))
          .dado
        if (extrato)
          return {
            idioma,
            titulo: extrato.titulo,
            biografia: biografiaDoTexto(extrato.texto),
          }
      }
      return null
    },
  })
}
