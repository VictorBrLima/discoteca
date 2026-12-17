// Leituras do registro do usuário que as telas acompanham ao vivo: cada uma
// é um useLiveQuery, que roda de novo quando o banco muda, sem aviso manual.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  escutaMaisRecente,
  notaMedia,
  situacaoDoAlbum,
  type Situacao,
} from '../dominio/registro'
import type { Escuta, Nota } from './banco'
import { useBanco } from './contextoBanco'

/** O que a linha de um disco mostra. */
export interface RegistroDoDisco {
  situacao: Situacao | undefined
  favorito: boolean
  nota: Nota | undefined
  /** A escuta mais recente, que "Editar a última escuta" abre. */
  ultima: Escuta | undefined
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
            ultima: escutaMaisRecente(doDisco),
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
    const notas = itens.flatMap((item) =>
      item.nota === undefined ? [] : [item.nota],
    )
    return {
      media: notaMedia(notas),
      discosComNota: notas.length,
      queroOuvir: marcado !== undefined,
    }
  }, [banco, artistaId])
}
