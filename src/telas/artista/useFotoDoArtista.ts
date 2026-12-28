import { useQuery } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { useFotosDaComunidade } from '../../conta/useCorrecoes'

/**
 * A foto do artista: a da fonte ou, sem ela, a que a comunidade enviou
 * (decisão 0088).
 */
export function useFotoDoArtista(mbid: string) {
  const { wikidata } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['foto-do-artista', mbid],
    queryFn: ({ signal }) => wikidata.fotosDosArtistas([mbid], { signal }),
    // Sem foto, o LP mostra as iniciais: a falha não vira aviso.
    retry: false,
  })
  const daFonte = consulta.data?.dado.get(mbid)
  const daComunidade = useFotosDaComunidade([mbid]).get(mbid)
  return {
    carregando: consulta.isPending,
    /** A fonte respondeu: a falta dela é falta mesmo. */
    lida: consulta.data !== undefined,
    /** O arquivo no Commons. */
    daFonte,
    foto: daFonte ?? daComunidade,
  }
}
