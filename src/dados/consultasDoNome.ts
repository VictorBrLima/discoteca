// O nome de um artista e o título de um disco que o usuário já registrou, para
// a tela de erro dizer de quem ela é quando o MusicBrainz não responde.

import { useLiveQuery } from 'dexie-react-hooks'
import type { RetratoDeAlbum } from './banco'
import { useBanco } from './contextoBanco'

/** undefined enquanto lê; null sem nada guardado deste artista. */
export function useNomeDoArtista(mbid: string): string | null | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [jornada, seguido, queroConhecer, naBiblioteca, escuta] =
      await Promise.all([
        banco.jornadas.get(mbid),
        banco.seguidos.get(mbid),
        banco.artistasQueroOuvir.get(mbid),
        banco.biblioteca.where('retrato.artistaId').equals(mbid).first(),
        banco.escutas.filter((e) => e.retrato.artistaId === mbid).first(),
      ])
    return (
      jornada?.nome ??
      seguido?.nome ??
      queroConhecer?.retrato ??
      naBiblioteca?.retrato.artista ??
      escuta?.retrato.artista ??
      null
    )
  }, [banco, mbid])
}

/** undefined enquanto lê; null sem nada guardado deste disco. */
export function useRetratoGuardado(
  albumId: string,
): RetratoDeAlbum | null | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [naBiblioteca, escuta] = await Promise.all([
      banco.biblioteca.get(albumId),
      banco.escutas.where('albumId').equals(albumId).first(),
    ])
    return naBiblioteca?.retrato ?? escuta?.retrato ?? null
  }, [banco, albumId])
}
