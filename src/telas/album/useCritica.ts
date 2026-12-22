import { useQuery } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { criticaDoDisco } from '../../dominio/critica'

/** Notas e prêmios do Wikidata; montar o componente é que faz a consulta. */
export function useCritica(albumId: string) {
  const { wikidata } = useFontesDaBusca()
  return useQuery({
    queryKey: ['critica', albumId],
    queryFn: async ({ signal }) =>
      criticaDoDisco((await wikidata.avaliacoes(albumId, { signal })).dado),
  })
}

/** A nota do público no MusicBrainz; sem ela, a linha não aparece. */
export function useNotaDoPublico(albumId: string) {
  const { musicbrainz } = useFontesDaBusca()
  return useQuery({
    queryKey: ['publico', albumId],
    queryFn: async ({ signal }) =>
      (await musicbrainz.notaDoPublico(albumId, { signal })).dado,
  })
}
