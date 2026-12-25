// Leituras do registro do usuário que as telas acompanham ao vivo: cada uma
// é um useLiveQuery, que roda de novo quando o banco muda, sem aviso manual.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  escutasEmOrdem,
  notaMedia,
  situacaoDoAlbum,
  type Situacao,
} from '../dominio/registro'
import { estaNoModo, type TipoDeLancamento } from '../dominio/tipos'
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

type DiscoComTipo = { id: string; tipo: TipoDeLancamento }

/** Os que aparecem na jornada, ao menos no modo com mais discos. */
const daJornada = (discos: readonly DiscoComTipo[]) =>
  discos.filter((d) => estaNoModo(d.tipo, 'arqueologo')).map((d) => d.id)

/**
 * O registro do artista. Um disco de vários conta na média de cada um em cuja
 * jornada ele aparece ou apareceria, em algum modo (decisão 0057), mesmo
 * com o retrato no nome de outro. A lista guardada na jornada vale enquanto a
 * `discografia` não chega.
 */
export function useRegistroDoArtista(
  artistaId: string,
  discografia: readonly DiscoComTipo[] = [],
): RegistroDoArtista | undefined {
  const banco = useBanco()
  // Uma chave de texto, como em useRegistroDosDiscos.
  const chave = daJornada(discografia).join(' ')
  return useLiveQuery(async () => {
    const [noNomeDele, marcado, jornada] = await Promise.all([
      banco.biblioteca.where('retrato.artistaId').equals(artistaId).toArray(),
      banco.artistasQueroOuvir.get(artistaId),
      banco.jornadas.get(artistaId),
    ])
    const ids = new Set([
      ...(chave ? chave.split(' ') : []),
      ...daJornada(jornada?.discos ?? []),
    ])
    for (const item of noNomeDele) ids.delete(item.albumId)
    const deVarios = await banco.biblioteca.bulkGet([...ids])
    const itens = [
      ...noNomeDele,
      ...deVarios.filter((item) => item !== undefined),
    ]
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
  }, [banco, artistaId, chave])
}
