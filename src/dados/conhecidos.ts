// O que a Discoteca já sabe de um disco ou de um artista antes de o
// MusicBrainz responder (decisão 0055): as respostas em memória de outra tela,
// o banco do usuário e o índice da busca. Com isso a página abre na hora; a
// resposta, quando chega, toma o lugar.

import type { QueryClient } from '@tanstack/react-query'
import type { Resultado } from '../api'
import type { IndiceDeBusca } from '../api/indice'
import type { EmAltaNaSemana } from '../api/listenbrainz'
import type {
  AlbumDaBuscaMB,
  AlbumMB,
  ArtistaMB,
  DiscografiaMB,
  GrupoComCreditoMB,
} from '../api/musicbrainz'
import type { EmAltaPorPais } from '../dominio/novidades'
import type { TipoDeLancamento } from '../dominio/tipos'
import type { BancoDoUsuario } from './banco'
import { lerNomeDoArtista, lerRetratoGuardado } from './consultasDoNome'

/** De onde se tira o que já se sabe. */
export interface Fontes {
  consultas: QueryClient
  banco: BancoDoUsuario
}

/** O nome e, se a origem os tem, o país e o tipo. */
export type ArtistaConhecido = Pick<
  ArtistaMB,
  'id' | 'name' | 'country' | 'type'
>

/** Os tipos que se escrevem de um jeito só no MusicBrainz. */
const PRIMARIO: Partial<Record<TipoDeLancamento, string>> = {
  estudio: 'Album',
  ep: 'EP',
  single: 'Single',
}

const credito = (nome: string, id: string) => [
  { name: nome, artist: { id, name: nome } },
]

/** O índice, se a busca já o leu: baixá-lo aqui demoraria mais que a resposta. */
const indiceLido = (consultas: QueryClient) =>
  consultas.getQueryData<IndiceDeBusca | null>(['indice'])

/** Os dados em memória das consultas desta chave. */
function emMemoria<T>(consultas: QueryClient, chave: string): T[] {
  return consultas
    .getQueriesData<T>({ queryKey: [chave] })
    .flatMap(([, dado]) => (dado === undefined ? [] : [dado]))
}

/** O disco numa lista que já traz o crédito inteiro. */
function comCredito(consultas: QueryClient, id: string): AlbumMB | undefined {
  const listas = [
    ...emMemoria<Resultado<AlbumDaBuscaMB[]>>(consultas, 'lancamentos').map(
      (r) => r.dado,
    ),
    ...emMemoria<AlbumDaBuscaMB[]>(consultas, 'novidades'),
    ...emMemoria<Resultado<GrupoComCreditoMB[]>>(
      consultas,
      'participacoes',
    ).map((r) => r.dado),
  ]
  for (const lista of listas) {
    const achado = lista.find((a) => a.id === id)
    if (achado?.['artist-credit']?.length) return achado as AlbumMB
  }
}

/**
 * O disco como já é conhecido; null sem nada. O `primary-type` fica de fora
 * quando a origem não diz o tipo.
 */
export async function lerAlbumConhecido(
  id: string,
  { consultas, banco }: Fontes,
): Promise<AlbumMB | null> {
  const pronto = comCredito(consultas, id)
  if (pronto) return pronto

  // A discografia não traz o artista: ele está na chave da consulta.
  for (const [chave, resposta] of consultas.getQueriesData<
    Resultado<DiscografiaMB>
  >({ queryKey: ['discografia'] })) {
    const grupo = resposta?.dado.grupos.find((g) => g.id === id)
    if (!grupo) continue
    const artistaId = String(chave[1])
    const artista = await lerArtistaConhecido(artistaId, { consultas, banco })
    if (artista)
      return {
        id,
        title: grupo.title,
        'primary-type': grupo['primary-type'],
        'secondary-types': grupo['secondary-types'],
        ...(grupo['first-release-date'] && {
          'first-release-date': grupo['first-release-date'],
        }),
        'artist-credit': credito(artista.name, artistaId),
      }
  }

  const [retrato, jornada] = await Promise.all([
    lerRetratoGuardado(banco, id),
    banco.jornadas.filter((j) => j.discos.some((d) => d.id === id)).first(),
  ])
  const naJornada = jornada?.discos.find((d) => d.id === id)
  const tipo = naJornada && PRIMARIO[naJornada.tipo]
  const doTipo = tipo ? { 'primary-type': tipo, 'secondary-types': [] } : {}
  if (retrato) {
    const data = retrato.data ?? naJornada?.data ?? retrato.ano?.toString()
    return {
      id,
      title: retrato.titulo,
      ...doTipo,
      ...(data && { 'first-release-date': data }),
      'artist-credit': credito(retrato.artista, retrato.artistaId),
    }
  }
  if (jornada && naJornada)
    return {
      id,
      title: naJornada.titulo,
      ...doTipo,
      ...(naJornada.data && { 'first-release-date': naJornada.data }),
      'artist-credit': credito(jornada.nome, jornada.artistaId),
    }

  const doIndice = indiceLido(consultas)?.albuns.find((a) => a.mbid === id)
  if (doIndice)
    return {
      id,
      title: doIndice.nome,
      // O índice só tem discos originais de estúdio.
      'primary-type': 'Album',
      'secondary-types': [],
      ...(doIndice.ano !== null && {
        'first-release-date': String(doIndice.ano),
      }),
      'artist-credit': credito(doIndice.artista, doIndice.artistaMbid),
    }

  const emAlta = [
    ...emMemoria<Resultado<EmAltaNaSemana>>(consultas, 'em-alta').flatMap(
      (r) => r.dado.albuns,
    ),
    ...emMemoria<EmAltaPorPais>(consultas, 'em-alta-por-pais').flatMap((e) =>
      e.paises.flatMap((p) => p.albuns.map((a) => ({ ...a, id: a.albumId }))),
    ),
  ].find((a) => a.id === id)
  return emAlta?.artistaId
    ? {
        id,
        title: emAlta.titulo,
        'artist-credit': credito(emAlta.artista, emAlta.artistaId),
      }
    : null
}

/** O artista como já é conhecido; null sem nada. */
export async function lerArtistaConhecido(
  mbid: string,
  { consultas, banco }: Fontes,
): Promise<ArtistaConhecido | null> {
  const lido = consultas.getQueryData<Resultado<ArtistaMB>>(['artista', mbid])
  if (lido) return lido.dado
  const doIndice = indiceLido(consultas)?.artistas.find((a) => a.mbid === mbid)
  if (doIndice)
    return {
      id: mbid,
      name: doIndice.nome,
      country: doIndice.pais,
      type: doIndice.tipo,
    }
  const nome =
    (await lerNomeDoArtista(banco, mbid)) ??
    // O crédito de um disco já aberto.
    emMemoria<Resultado<AlbumMB>>(consultas, 'album')
      .flatMap((r) => r.dado['artist-credit'] ?? [])
      .find((c) => c.artist.id === mbid)?.artist.name ??
    // Os integrantes e os grupos de um artista já aberto, e o Em alta.
    emMemoria<Resultado<ArtistaMB>>(consultas, 'artista')
      .flatMap((r) => r.dado.relations ?? [])
      .find((r) => r.artist?.id === mbid)?.artist?.name ??
    emMemoria<Resultado<EmAltaNaSemana>>(consultas, 'em-alta')
      .flatMap((r) => r.dado.artistas)
      .find((a) => a.id === mbid)?.nome
  return nome ? { id: mbid, name: nome } : null
}
