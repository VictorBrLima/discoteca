// O nome de um artista e o título de um disco que o usuário já registrou, para
// a tela de erro dizer de quem ela é quando o MusicBrainz não responde.

import { useLiveQuery } from 'dexie-react-hooks'
import type { BancoDoUsuario, RetratoDeAlbum } from './banco'
import { useBanco } from './contextoBanco'

/** O nome guardado com a jornada, o Seguir ou o Quero conhecer: só o dele. */
export async function lerNomeDoArtista(
  banco: BancoDoUsuario,
  mbid: string,
): Promise<string | null> {
  const [jornada, seguido, queroConhecer] = await Promise.all([
    banco.jornadas.get(mbid),
    banco.seguidos.get(mbid),
    banco.artistasQueroOuvir.get(mbid),
  ])
  return jornada?.nome ?? seguido?.nome ?? queroConhecer?.retrato ?? null
}

/**
 * Com o crédito de um disco dele como último recurso, que pode ser de mais de
 * um artista ("A & B"): serve para a tela de erro, e nunca para guardar.
 */
async function lerNomeOuCredito(
  banco: BancoDoUsuario,
  mbid: string,
): Promise<string | null> {
  const [nome, naBiblioteca, escuta] = await Promise.all([
    lerNomeDoArtista(banco, mbid),
    banco.biblioteca.where('retrato.artistaId').equals(mbid).first(),
    banco.escutas.filter((e) => e.retrato.artistaId === mbid).first(),
  ])
  return (
    nome ?? naBiblioteca?.retrato.artista ?? escuta?.retrato.artista ?? null
  )
}

/** undefined enquanto lê; null sem nada guardado deste artista. */
export function useNomeDoArtista(mbid: string): string | null | undefined {
  const banco = useBanco()
  return useLiveQuery(() => lerNomeOuCredito(banco, mbid), [banco, mbid])
}

export async function lerRetratoGuardado(
  banco: BancoDoUsuario,
  albumId: string,
): Promise<RetratoDeAlbum | null> {
  const [naBiblioteca, escuta] = await Promise.all([
    banco.biblioteca.get(albumId),
    banco.escutas.where('albumId').equals(albumId).first(),
  ])
  return naBiblioteca?.retrato ?? escuta?.retrato ?? null
}
