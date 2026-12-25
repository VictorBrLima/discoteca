// Leituras do registro do usuário que as telas acompanham ao vivo: cada uma
// é um useLiveQuery, que roda de novo quando o banco muda, sem aviso manual.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  escutasEmOrdem,
  notaMedia,
  situacaoDoAlbum,
  type Situacao,
} from '../dominio/registro'
import type { Escuta, Nota } from './banco'
import { useBanco } from './contextoBanco'

/** O que o usuário guardou de um disco. */
export interface RegistroDoDisco {
  situacao: Situacao | undefined
  favorito: boolean
  nota: Nota | undefined
  /** A mais recente primeiro. */
  escutas: Escuta[]
}

/** O registro de cada disco da lista; undefined enquanto o banco lê. */
export function useRegistroDosDiscos(
  albumIds: readonly string[],
): ReadonlyMap<string, RegistroDoDisco> | undefined {
  const banco = useBanco()
  // Uma chave de texto: a lista nova a cada render não refaz a consulta.
  const chave = albumIds.join(' ')
  return useLiveQuery(async () => {
    const ids = chave ? chave.split(' ') : []
    const [itens, escutas] = await Promise.all([
      banco.biblioteca.bulkGet(ids),
      banco.escutas.where('albumId').anyOf(ids).toArray(),
    ])
    const porAlbum = new Map<string, Escuta[]>()
    for (const escuta of escutas)
      porAlbum.set(escuta.albumId, [
        ...(porAlbum.get(escuta.albumId) ?? []),
        escuta,
      ])
    return new Map(
      ids.map((id, i) => {
        const item = itens[i]
        const doDisco = porAlbum.get(id) ?? []
        return [
          id,
          {
            situacao: situacaoDoAlbum(item?.situacao, doDisco.length),
            favorito: item?.favorito === true,
            nota: item?.nota,
            escutas: escutasEmOrdem(doDisco),
          },
        ]
      }),
    )
  }, [banco, chave])
}

/** O que o cabeçalho do artista mostra. */
export interface RegistroDoArtista {
  /** A média de Sua nota nos discos do artista; null sem nenhuma nota. */
  media: number | null
  discosComNota: number
  /** Os discos com escuta e Sua nota: os que se comparam com a crítica. */
  comparaveis: string[]
  queroOuvir: boolean
}

export function useRegistroDoArtista(
  artistaId: string,
): RegistroDoArtista | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [itens, marcado] = await Promise.all([
      banco.biblioteca.where('retrato.artistaId').equals(artistaId).toArray(),
      banco.artistasQueroOuvir.get(artistaId),
    ])
    const comNota = itens.filter((item) => item.nota !== undefined)
    const notas = comNota.map((item) => item.nota!)
    const ouvidos = new Set(
      await banco.escutas
        .where('albumId')
        .anyOf(comNota.map((item) => item.albumId))
        .uniqueKeys(),
    )
    return {
      media: notaMedia(notas),
      discosComNota: notas.length,
      comparaveis: comNota
        .map((item) => item.albumId)
        .filter((id) => ouvidos.has(id)),
      queroOuvir: marcado !== undefined,
    }
  }, [banco, artistaId])
}
