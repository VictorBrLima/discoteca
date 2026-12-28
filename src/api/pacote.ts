// O que o servidor guarda de cada artista e disco (decisão 0077). Roda na
// função atualizar-catalogo, e não no navegador: faz os mesmos pedidos do app,
// pelos mesmos módulos, e guarda as respostas com as mesmas chaves do cache.
// Assim, o app as usa como se tivessem vindo da fonte.

import { discosRecomendados } from '../dados/discosRecomendados'
import { discosDaDiscografia } from '../dominio/discografia'
import { anoDe } from '../dominio/datas'
import { edicaoExibida, edicoesDoAlbum } from '../dominio/edicoes'
import { normalizar } from '../dominio/texto'
import { tipoDeLancamento } from '../dominio/tipos'
import type { TipoDeDado } from './cache'
import type { NomeDoCatalogo, Pacote } from './catalogo'
import { IDENTIFICADOR, type Cliente, type Pedido } from './cliente'
import { erroDaResposta, ErroApi, type Fonte } from './erros'
import type { Fila } from './fila'
import { criarListenBrainz } from './listenbrainz'
import {
  criarMusicBrainz,
  type AlbumMB,
  type ArtistaMB,
  type EdicaoComFaixasMB,
  type EdicaoMB,
  type RelacaoDoArtistaMB,
} from './musicbrainz'
import { comTentativas } from './tentativas'
import { criarWikidata } from './wikidata'

/** O que vira resultado da busca; `busca` é o nome normalizado. */
export type NomeParaGuardar = NomeDoCatalogo & {
  tipo: 'artista' | 'album'
  busca: string
}

export interface PacoteMontado {
  respostas: Pacote
  nomes: NomeParaGuardar[]
  /** Os discos de estúdio do artista, que entram na fila. */
  filhos: string[]
}

/** Quantos discos de estúdio de um artista entram na fila de uma vez. */
const FILHOS = 40
/** No servidor ninguém espera na tela: as escutas têm tempo para chegar. */
const ESPERA_DAS_ESCUTAS_MS = 20_000

const link = (r: RelacaoDoArtistaMB) => ({
  type: r.type,
  ...(r.url && { url: { resource: r.url.resource } }),
  ...(r.ended && { ended: true }),
})

const relacao = (r: RelacaoDoArtistaMB) => ({
  ...link(r),
  ...(r.direction && { direction: r.direction }),
  ...(r['target-type'] && { 'target-type': r['target-type'] }),
  ...(r.artist && { artist: { id: r.artist.id, name: r.artist.name } }),
  ...(r.begin && { begin: r.begin }),
  ...(r.end && { end: r.end }),
  ...(r.attributes?.length && { attributes: r.attributes }),
})

const contagens = (lista: AlbumMB['genres']) =>
  lista?.map(({ name, count }) => ({ name, count }))

const grupo = (g: NonNullable<EdicaoMB['release-group']>) => ({
  id: g.id,
  'primary-type': g['primary-type'],
  'secondary-types': g['secondary-types'],
  'first-release-date': g['first-release-date'],
})

/**
 * Só os campos que os tipos de musicbrainz.ts declaram: as edições de um disco
 * famoso passam de 180 KB, quase tudo que o app nunca lê.
 */
export function enxugar(tipo: TipoDeDado, resposta: unknown): unknown {
  if (tipo === 'artista') {
    const a = resposta as ArtistaMB
    return {
      id: a.id,
      name: a.name,
      country: a.country,
      type: a.type,
      disambiguation: a.disambiguation,
      area: a.area && { name: a.area.name },
      'begin-area': a['begin-area'] && { name: a['begin-area'].name },
      'life-span': a['life-span'],
      genres: contagens(a.genres),
      tags: contagens(a.tags),
      relations: a.relations?.map(relacao),
    }
  }
  if (tipo === 'discografia') {
    const p = resposta as {
      'release-group-count': number
      'release-groups': Array<
        NonNullable<EdicaoMB['release-group']> & {
          title: string
          disambiguation?: string | null
        }
      >
    }
    return {
      'release-group-count': p['release-group-count'],
      'release-groups': p['release-groups'].map((g) => ({
        ...grupo(g),
        title: g.title,
        ...(g.disambiguation && { disambiguation: g.disambiguation }),
      })),
    }
  }
  if (tipo === 'edicoes' && 'releases' in (resposta as object)) {
    const p = resposta as { 'release-count': number; releases: EdicaoMB[] }
    return {
      'release-count': p['release-count'],
      releases: p.releases.map((e) => ({
        id: e.id,
        title: e.title,
        ...(e.disambiguation && { disambiguation: e.disambiguation }),
        date: e.date,
        country: e.country,
        status: e.status,
        ...(e.barcode && { barcode: e.barcode }),
        ...(e['release-group'] && {
          'release-group': grupo(e['release-group']),
        }),
        relations: e.relations?.map(link),
        media: e.media?.map((m) => ({
          format: m.format,
          'track-count': m['track-count'],
        })),
      })),
    }
  }
  if (tipo === 'edicoes') {
    const a = resposta as AlbumMB
    return {
      ...grupo(a),
      title: a.title,
      disambiguation: a.disambiguation,
      'artist-credit': a['artist-credit']?.map((c) => ({
        name: c.name,
        joinphrase: c.joinphrase,
        artist: { id: c.artist.id, name: c.artist.name },
      })),
      genres: contagens(a.genres),
      tags: contagens(a.tags),
      relations: a.relations?.map(link),
    }
  }
  if (tipo === 'faixas') {
    const e = resposta as EdicaoComFaixasMB
    return {
      id: e.id,
      title: e.title,
      date: e.date,
      media: e.media.map((m) => ({
        position: m.position,
        format: m.format,
        ...(m.tracks && {
          tracks: m.tracks.map((f) => ({
            id: f.id,
            number: f.number,
            position: f.position,
            title: f.title,
            length: f.length,
            recording: { id: f.recording.id, title: f.recording.title },
          })),
        }),
      })),
      'label-info': e['label-info']?.map((s) => ({
        label: s.label && { id: s.label.id, name: s.label.name },
      })),
      relations: e.relations?.map(relacao),
    }
  }
  return resposta
}

export interface Fontes {
  filas: Partial<Record<Fonte, Fila>>
  signal?: AbortSignal
  esperaBaseMs?: number
}

/** Um cliente sem cache, que anota cada resposta. */
function criarGravador({ filas, signal, esperaBaseMs }: Fontes) {
  const respostas: Pacote = {}
  const cliente: Cliente = {
    async obter<T>(pedido: Pedido) {
      const { fonte, url, tipo, resumir } = pedido
      const corpo =
        pedido.corpo === undefined ? undefined : JSON.stringify(pedido.corpo)
      const resposta = await comTentativas(
        fonte,
        async () => {
          await filas[fonte]?.vez({ signal })
          return fetch(url, {
            signal,
            method: corpo === undefined ? 'GET' : 'POST',
            body: corpo,
            headers: {
              'User-Agent': IDENTIFICADOR,
              Accept: 'application/json',
              ...(corpo !== undefined && {
                'Content-Type': 'application/json',
              }),
            },
          })
        },
        { signal, esperaBaseMs },
      )
      const lido = (await resposta.json().catch(() => {
        throw erroDaResposta(fonte, 502)
      })) as unknown
      const dado = resumir ? resumir(lido) : enxugar(tipo, lido)
      respostas[corpo === undefined ? url : url + '#' + corpo] = { tipo, dado }
      return { dado: dado as T, vencido: false }
    },
  }
  return { cliente, respostas }
}

const semNada = {
  artista: null,
  ano: null,
  pais: null,
  tipo_do_artista: null,
  desambiguacao: null,
}

export async function montarArtista(
  id: string,
  fontes: Fontes,
): Promise<PacoteMontado> {
  const { cliente, respostas } = criarGravador(fontes)
  const musicbrainz = criarMusicBrainz(cliente)
  const artista = (await musicbrainz.artista(id)).dado
  const discografia = (await musicbrainz.discografia(id)).dado
  const originais = discosDaDiscografia(discografia.grupos).filter(
    (d) => d.tipo === 'estudio',
  )
  const doMusicBrainz = { ...respostas }
  // Os parecidos são um extra: sem eles, o app pergunta à fonte.
  const parecidos = await montarParecidos(id, cliente, respostas).catch(
    (erro: unknown) => {
      if (erro instanceof ErroApi) return {}
      throw erro
    },
  )
  return {
    respostas: { ...doMusicBrainz, ...parecidos },
    nomes: [
      {
        ...semNada,
        tipo: 'artista',
        id,
        nome: artista.name,
        busca: normalizar(artista.name),
        pais: artista.country ?? null,
        tipo_do_artista: artista.type ?? null,
        desambiguacao: artista.disambiguation || null,
      },
      ...originais.map((d) => ({
        ...semNada,
        tipo: 'album' as const,
        id: d.id,
        nome: d.titulo,
        busca: normalizar(d.titulo),
        artista: artista.name,
        ano: anoDe(d.data),
      })),
    ],
    filhos: originais.slice(0, FILHOS).map((d) => d.id),
  }
}

/** A lista de parecidos, já com o disco que os Recomendados mostram. */
async function montarParecidos(
  id: string,
  cliente: Cliente,
  respostas: Pacote,
): Promise<Pacote> {
  const listenbrainz = criarListenBrainz(cliente)
  const antes = new Set(Object.keys(respostas))
  const parecidos = (await listenbrainz.artistasParecidos(id)).dado
  const chave = Object.keys(respostas).find((c) => !antes.has(c))!
  if (parecidos.length === 0)
    return { [chave]: { tipo: 'listenbrainz', dado: [] } }
  const discos = await discosRecomendados(
    parecidos.map((a) => a.id),
    { wikidata: criarWikidata(cliente), listenbrainz },
    { esperaMs: ESPERA_DAS_ESCUTAS_MS },
  )
  return {
    [chave]: {
      tipo: 'listenbrainz',
      dado: parecidos.map((a) => ({ ...a, disco: discos.get(a.id) ?? null })),
    },
  }
}

export async function montarAlbum(
  id: string,
  fontes: Fontes,
): Promise<PacoteMontado> {
  const { cliente, respostas } = criarGravador(fontes)
  const musicbrainz = criarMusicBrainz(cliente)
  const album = (await musicbrainz.album(id)).dado
  const edicoes = (await musicbrainz.edicoes(id)).dado
  const data = album['first-release-date'] ?? null
  // A mesma escolha da tela do disco.
  const original = edicaoExibida(edicoesDoAlbum(edicoes, data), null)
  if (original) await musicbrainz.faixas(original.edicao.id)
  return {
    respostas,
    nomes:
      tipoDeLancamento(album) === 'estudio'
        ? [
            {
              ...semNada,
              tipo: 'album',
              id,
              nome: album.title,
              busca: normalizar(album.title),
              artista: (album['artist-credit'] ?? [])
                .map((c) => c.name + (c.joinphrase ?? ''))
                .join(''),
              ano: anoDe(data),
            },
          ]
        : [],
    filhos: [],
  }
}

/** `mbid-…/mbid-…-123_thumb250.jpg`, no endereço para onde a capa aponta. */
const CAPA_NO_ARCHIVE =
  /\/(mbid-[0-9a-f-]{36}\/mbid-[0-9a-f-]{36}-\d+)_thumb250\.jpg$/

/** O caminho da capa, sem baixar a imagem; null se o disco não tem capa. */
export async function acharCapa(
  album: string,
  signal?: AbortSignal,
): Promise<string | null> {
  const resposta = await fetch(
    `https://coverartarchive.org/release-group/${album}/front-250`,
    {
      redirect: 'manual',
      signal,
      headers: { 'User-Agent': IDENTIFICADOR },
    },
  )
  await resposta.body?.cancel()
  if (resposta.status === 404) return null
  const caminho = CAPA_NO_ARCHIVE.exec(
    resposta.headers.get('Location') ?? '',
  )?.[1]
  if (!caminho) throw erroDaResposta('Cover Art Archive', resposta.status)
  return caminho
}
