// Gera o índice de busca (F1-4, decisão 0007), a partir dos rankings do
// ListenBrainz ou do índice já publicado (F1-5). A rede, o disco, o relógio
// e o console chegam como dependências: a linha de comando é
// scripts/gerar-indice.mjs. Toda a rede acontece antes de qualquer escrita,
// para um bloqueio no meio do caminho não deixar o índice pela metade.

import type {
  AlbumDoIndice,
  ArtistaDoIndice,
  IndiceDeBusca,
  MusicaDoIndice,
} from '../../src/api/indice.ts'
import type { GravacaoDaBuscaMB } from '../../src/api/musicbrainz.ts'
import {
  fotosDaResposta,
  urlDasFotos,
  type RespostaDasFotos,
} from '../../src/api/wikidata.ts'
import { INTERVALO, obterJson, paginarRanking, type Rede } from '../rede.ts'
import { acrescentarArtistas, artistasDaCasa } from './casa.ts'
import {
  artistasDosAlbuns,
  completarArtistas,
  montarAlbuns,
  montarArtistas,
  montarMusicas,
  QUANTIDADE,
  renormalizar,
  type AlbumDoRanking,
  type ArtistaDoRanking,
  type ArtistaMB,
  type GrupoMB,
  type MusicaDoRanking,
} from './montar.ts'

/** Até onde o ranking de álbuns é lido para juntar 1000 discos de estúdio. */
const TETO_DO_RANKING = 3000
/** O ranking de músicas do ListenBrainz não passa disto. */
const TETO_DAS_MUSICAS = 1000
/** Release groups, gravações ou artistas por busca no MusicBrainz, o máximo do `limit`. */
const LOTE = 100
/** MBIDs por consulta SPARQL: mantém a URL abaixo de uns 3 KB. */
const LOTE_WIKIDATA = 50
/** Antes de repetir os lotes que o MusicBrainz recusou por estar ocupado. */
const PAUSA_DA_REPETICAO = 20_000

const PREFIXO = 'indice-busca-'

export interface Dependencias extends Rede {
  /** A data de hoje, AAAA-MM-DD; vai no nome do arquivo. */
  hoje: () => string
  /** Os nomes dos arquivos da pasta public/. */
  listarPublic: () => Promise<string[]>
  /** O índice para onde src/api/indice-atual.json aponta; null se não há. */
  lerIndiceAtual: () => Promise<IndiceDeBusca | null>
  /** Os MBIDs que entram sempre: os das trilhas e os da lista à mão. */
  lerArtistasCertos: () => Promise<string[]>
  /** Caminhos relativos à raiz do projeto. */
  escrever: (caminho: string, texto: string) => Promise<void>
  apagar: (caminho: string) => Promise<void>
  avisar: (mensagem: string) => void
}

export interface Resumo {
  arquivo: string
  artistas: number
  albuns: number
  musicas: number
  /** Os artistas saíram dos álbuns porque o ranking de artistas falhou. */
  artistasTiradosDosAlbuns: boolean
}

/** A busca em lote do MusicBrainz pelos MBIDs de release group. */
export function urlDoLote(ids: readonly string[]): string {
  const url = new URL('https://musicbrainz.org/ws/2/release-group')
  url.searchParams.set('query', ids.map((id) => `rgid:${id}`).join(' OR '))
  url.searchParams.set('limit', String(LOTE))
  url.searchParams.set('fmt', 'json')
  return url.toString()
}

/** A busca em lote do MusicBrainz pelos MBIDs de artista. */
export function urlDosArtistas(ids: readonly string[]): string {
  const url = new URL('https://musicbrainz.org/ws/2/artist')
  url.searchParams.set('query', ids.map((id) => `arid:${id}`).join(' OR '))
  url.searchParams.set('limit', String(LOTE))
  url.searchParams.set('fmt', 'json')
  return url.toString()
}

/** A busca em lote do MusicBrainz pelos MBIDs de gravação. */
export function urlDasGravacoes(ids: readonly string[]): string {
  const url = new URL('https://musicbrainz.org/ws/2/recording')
  url.searchParams.set('query', ids.map((id) => `rid:${id}`).join(' OR '))
  url.searchParams.set('limit', String(LOTE))
  url.searchParams.set('fmt', 'json')
  return url.toString()
}

/** Os MBIDs em lotes do tamanho dado. */
function emLotes(ids: readonly string[], tamanho: number): string[][] {
  const lotes: string[][] = []
  for (let i = 0; i < ids.length; i += tamanho)
    lotes.push(ids.slice(i, i + tamanho))
  return lotes
}

/**
 * Consulta os MBIDs em lotes, a 1 req/s. Um lote que falha (servidor ocupado
 * mesmo depois das novas tentativas) não impede os seguintes, e é pedido de
 * novo no fim, uma vez. Devolve quantos MBIDs ficaram sem resposta e o último
 * erro.
 */
async function emLotesTolerantes(
  ids: readonly string[],
  tamanho: number,
  consultar: (lote: string[]) => Promise<void>,
  deps: Dependencias,
): Promise<{ semResposta: number; erro?: unknown }> {
  let pendentes = emLotes(ids, tamanho)
  let erro: unknown
  for (const pausa of [0, PAUSA_DA_REPETICAO]) {
    if (pendentes.length === 0) break
    if (pausa) await deps.esperar(pausa)
    const recusados: string[][] = []
    for (const lote of pendentes) {
      await deps.esperar(INTERVALO)
      try {
        await consultar(lote)
      } catch (e) {
        recusados.push(lote)
        erro = e
      }
    }
    pendentes = recusados
  }
  return { semResposta: pendentes.flat().length, erro }
}

/**
 * País, tipo, desambiguação e foto dos artistas. Se uma fonte falhar, os
 * artistas daquele lote saem sem o dado dela, com um aviso: os dados são um
 * extra.
 */
async function completar(
  artistas: readonly ArtistaDoIndice[],
  deps: Dependencias,
): Promise<ArtistaDoIndice[]> {
  const ids = artistas.map((a) => a.mbid)
  const artistasMB = await consultarArtistas(ids, deps)
  return completarArtistas(
    artistas,
    artistasMB,
    await consultarFotos(ids, deps),
  )
}

async function consultarArtistas(
  ids: readonly string[],
  deps: Dependencias,
): Promise<ArtistaMB[]> {
  const artistasMB: ArtistaMB[] = []
  const mb = await emLotesTolerantes(
    ids,
    LOTE,
    async (lote) => {
      const resposta = await obterJson<{ artists?: ArtistaMB[] }>(
        urlDosArtistas(lote),
        deps,
      )
      artistasMB.push(...(resposta.artists ?? []))
    },
    deps,
  )
  if (mb.semResposta > 0)
    deps.avisar(
      `A busca de artistas do MusicBrainz falhou (${mensagem(mb.erro)}): ${mb.semResposta} artistas ficam sem país, tipo e desambiguação.`,
    )
  return artistasMB
}

async function consultarFotos(
  ids: readonly string[],
  deps: Dependencias,
): Promise<Map<string, string>> {
  const fotos = new Map<string, string>()
  const wikidata = await emLotesTolerantes(
    ids,
    LOTE_WIKIDATA,
    async (lote) => {
      const resposta = await obterJson<RespostaDasFotos>(
        urlDasFotos(lote),
        deps,
      )
      for (const [mbid, foto] of fotosDaResposta(resposta))
        fotos.set(mbid, foto)
    },
    deps,
  )
  if (wikidata.semResposta > 0)
    deps.avisar(
      `O Wikidata falhou (${mensagem(wikidata.erro)}): ${wikidata.semResposta} artistas ficam sem foto.`,
    )
  return fotos
}

/**
 * Os artistas das trilhas e os brasileiros mais ouvidos que faltam, já com os
 * dados deles. São um extra: numa falha, a lista fica como está, com um aviso.
 */
async function comOsDaCasa(
  artistas: readonly ArtistaDoIndice[],
  deps: Dependencias,
): Promise<ArtistaDoIndice[]> {
  try {
    const novos = await artistasDaCasa(
      await deps.lerArtistasCertos(),
      new Set(artistas.map((a) => a.mbid)),
      deps,
    )
    const artistasMB = await consultarArtistas(novos, deps)
    const todos = acrescentarArtistas(
      artistas,
      novos,
      new Map(artistasMB.map((a) => [a.id, a.name])),
    )
    const acrescentados = todos.slice(artistas.length)
    const fotos = await consultarFotos(
      acrescentados.map((a) => a.mbid),
      deps,
    )
    return [...artistas, ...completarArtistas(acrescentados, artistasMB, fotos)]
  } catch (erro) {
    deps.avisar(
      `Os artistas das trilhas e os brasileiros não entraram (${mensagem(erro)}).`,
    )
    return [...artistas]
  }
}

/** O motivo da falha, sem a URL, que num lote tem 100 MBIDs. */
function mensagem(erro: unknown): string {
  const texto = erro instanceof Error ? erro.message : String(erro)
  return texto.replace(/ em https?:\/\/\S+/, '')
}

/** Grava o índice, aponta o app para ele e apaga os de outras datas. */
async function gravar(
  artistas: ArtistaDoIndice[],
  albuns: AlbumDoIndice[],
  musicas: MusicaDoIndice[],
  tirados: boolean,
  deps: Dependencias,
): Promise<Resumo> {
  const versao = deps.hoje()
  const arquivo = `${PREFIXO}${versao}.json`
  const indice: IndiceDeBusca = { versao, artistas, albuns, musicas }
  await deps.escrever(`public/${arquivo}`, JSON.stringify(indice))
  await deps.escrever(
    'src/api/indice-atual.json',
    JSON.stringify({ arquivo }, null, 2) + '\n',
  )
  for (const nome of await deps.listarPublic())
    if (nome.startsWith(PREFIXO) && nome !== arquivo)
      await deps.apagar(`public/${nome}`)

  return {
    arquivo,
    artistas: artistas.length,
    albuns: albuns.length,
    musicas: musicas.length,
    artistasTiradosDosAlbuns: tirados,
  }
}

/**
 * Consulta os tipos no MusicBrainz em lotes, na ordem do ranking, até ter
 * 1000 discos de estúdio ou o ranking acabar.
 */
async function consultarGrupos(
  ranking: readonly AlbumDoRanking[],
  deps: Dependencias,
): Promise<{ grupos: GrupoMB[]; consultados: number }> {
  const grupos: GrupoMB[] = []
  let consultados = 0
  while (consultados < ranking.length) {
    if (consultados > 0) await deps.esperar(INTERVALO)
    const lote = ranking.slice(consultados, consultados + LOTE)
    const ids = lote.flatMap((a) =>
      a.release_group_mbid ? [a.release_group_mbid] : [],
    )
    consultados += lote.length
    if (ids.length > 0) {
      const resposta = await obterJson<{ 'release-groups'?: GrupoMB[] }>(
        urlDoLote(ids),
        deps,
      )
      grupos.push(...(resposta['release-groups'] ?? []))
    }
    const prontos = montarAlbuns(ranking.slice(0, consultados), grupos)
    if (prontos.length >= QUANTIDADE) break
  }
  return { grupos, consultados }
}

/**
 * As músicas do ranking, com as edições de cada gravação consultadas no
 * MusicBrainz. São um extra: uma falha deixa as que já vieram,
 * com um aviso; sem o ranking, ficam as do índice publicado.
 */
async function consultarMusicas(deps: Dependencias): Promise<MusicaDoIndice[]> {
  let ranking: MusicaDoRanking[]
  try {
    await deps.esperar(INTERVALO)
    ranking = await paginarRanking<MusicaDoRanking>(
      'recordings',
      TETO_DAS_MUSICAS,
      deps,
    )
  } catch (erro) {
    deps.avisar(
      `O ranking de músicas do ListenBrainz falhou (${mensagem(erro)}): ficam as músicas do índice publicado.`,
    )
    return (await deps.lerIndiceAtual())?.musicas ?? []
  }
  const ids = [...new Set(ranking.flatMap((m) => m.recording_mbid ?? []))]
  const gravacoes: GravacaoDaBuscaMB[] = []
  const consultar = async (lote: string[]) => {
    const resposta = await obterJson<{ recordings?: GravacaoDaBuscaMB[] }>(
      urlDasGravacoes(lote),
      deps,
    )
    gravacoes.push(...(resposta.recordings ?? []))
  }
  const { semResposta, erro } = await emLotesTolerantes(
    ids,
    LOTE,
    consultar,
    deps,
  )
  if (semResposta > 0)
    deps.avisar(
      `A busca de gravações do MusicBrainz falhou (${mensagem(erro)}): ${semResposta} gravações ficam de fora.`,
    )
  return montarMusicas(ranking, gravacoes)
}

export async function gerarIndice(deps: Dependencias): Promise<Resumo> {
  // 1. Rede: álbuns (sem eles não há índice), tipos no MusicBrainz, artistas.
  const ranking = await paginarRanking<AlbumDoRanking>(
    'release-groups',
    TETO_DO_RANKING,
    deps,
  )
  const { grupos, consultados } = await consultarGrupos(ranking, deps)
  const albuns = montarAlbuns(ranking.slice(0, consultados), grupos)
  if (albuns.length < QUANTIDADE)
    deps.avisar(
      `Só ${albuns.length} discos de estúdio nos ${consultados} primeiros do ranking.`,
    )

  let artistas
  let tirados = false
  try {
    await deps.esperar(INTERVALO)
    artistas = montarArtistas(
      await paginarRanking<ArtistaDoRanking>('artists', QUANTIDADE, deps),
    )
  } catch (erro) {
    // Bloqueado pela verificação antirrobô ou fora do ar: os álbuns já
    // chegaram, e os artistas deles bastam para o índice.
    deps.avisar(
      `O ranking de artistas do ListenBrainz falhou (${mensagem(erro)}): os artistas saem dos álbuns.`,
    )
    artistas = artistasDosAlbuns(albuns, grupos)
    tirados = true
  }

  // 2. Rede: as músicas e os dados dos artistas. 3. Disco.
  const musicas = await consultarMusicas(deps)
  const completos = await comOsDaCasa(await completar(artistas, deps), deps)
  return gravar(completos, albuns, musicas, tirados, deps)
}

async function indicePublicado(deps: Dependencias): Promise<IndiceDeBusca> {
  const atual = await deps.lerIndiceAtual()
  if (!atual)
    throw new Error(
      'Não há índice publicado: src/api/indice-atual.json não aponta para um arquivo de public/.',
    )
  return atual
}

/** Só as músicas: os artistas e os álbuns publicados ficam como estão. */
export async function atualizarMusicas(deps: Dependencias): Promise<Resumo> {
  const { artistas, albuns } = await indicePublicado(deps)
  return gravar(artistas, albuns, await consultarMusicas(deps), false, deps)
}

/** Só os artistas das trilhas e os brasileiros que faltam (decisão 0098). */
export async function acrescentarOsDaCasa(deps: Dependencias): Promise<Resumo> {
  const { artistas, albuns, musicas = [] } = await indicePublicado(deps)
  return gravar(await comOsDaCasa(artistas, deps), albuns, musicas, false, deps)
}

/**
 * Refaz o índice a partir do que já está publicado, sem o ListenBrainz: os
 * mesmos artistas e álbuns, nas mesmas posições, com o nome sem acentos do
 * `normalizar` atual e os dados dos artistas consultados de novo.
 */
export async function refazerIndice(deps: Dependencias): Promise<Resumo> {
  const atual = await indicePublicado(deps)
  const { artistas, albuns, musicas } = renormalizar(atual)
  return gravar(await completar(artistas, deps), albuns, musicas, false, deps)
}
