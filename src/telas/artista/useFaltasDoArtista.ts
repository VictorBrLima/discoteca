import type { ArtistaMB } from '../../api/musicbrainz'
import type { Correcao } from '../../dominio/correcoes'
import {
  useMapaDeCorrecoes,
  useMinhasCorrecoes,
} from '../../conta/useCorrecoes'
import { wikidataDoArtista } from '../../dominio/artista'
import { faltasDoArtista, type Parte } from '../../dominio/completarArtista'
import { useBiografia } from './useBiografia'
import { useDiscografia } from './useDiscografia'
import { useFotoDoArtista } from './useFotoDoArtista'

const PARTE_DO_CAMPO: Partial<Record<Correcao['campo'], Parte>> = {
  artista_foto: 'foto',
  artista_bio: 'biografia',
  artista_inicio: 'inicio',
  artista_origem: 'origem',
  artista_genero: 'genero',
}

/**
 * O que falta na página do artista e o que já foi enviado (decisão 0083).
 * undefined enquanto não se sabe. `buscar` lê também a biografia; sem ele,
 * só conta o que a página já leu, sem nenhum pedido a mais.
 */
export function useFaltasDoArtista(
  mbid: string,
  artista: ArtistaMB | undefined,
  buscar = false,
) {
  const { ligado, doArtista, doDisco } = useMapaDeCorrecoes()
  const discografia = useDiscografia(mbid)
  const foto = useFotoDoArtista(mbid)
  const biografia = useBiografia(mbid, artista, buscar)
  const minhas = useMinhasCorrecoes()
  if (
    !ligado ||
    !artista ||
    foto.carregando ||
    discografia.isPending ||
    minhas.isLoading ||
    (buscar && biografia.isPending)
  )
    return undefined

  const aEspera = (minhas.data ?? []).filter(
    (c) => c.artistaId === mbid && c.estado === 'pendente',
  )
  const semData = discografia.data?.daLoja
    ? discografia.data.discos.filter(
        // De um single, a data quase nunca está escrita em outro lugar.
        (d) => d.tipo !== 'single' && !doDisco(d.id).data,
      )
    : []
  const enviados = new Set(aEspera.map((c) => c.albumId))
  const discos = semData.filter((d) => !enviados.has(d.id))
  const faltas = faltasDoArtista({
    artista,
    daComunidade: doArtista(mbid),
    // Uma falha não é falta.
    temFoto: !foto.lida || foto.daFonte !== undefined,
    temBiografia: wikidataDoArtista(artista)
      ? biografia.data === undefined
        ? undefined
        : biografia.data !== null
      : false,
    discosSemData: semData.length,
  })
  const enviadas = new Set<Parte>(
    aEspera.flatMap((c) => PARTE_DO_CAMPO[c.campo] ?? []),
  )
  if (semData.length > 0 && discos.length === 0) enviadas.add('discos')
  return {
    faltas,
    /** As partes que esperam a resposta de um adm. */
    enviadas: faltas.filter((f) => enviadas.has(f)),
    /** As que ainda dá para preencher. */
    aPreencher: faltas.filter((f) => !enviadas.has(f)),
    /** Os discos cuja data ninguém confirmou nem enviou. */
    discos,
  }
}
