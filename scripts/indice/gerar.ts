// Gera o índice de busca (F1-4, decisão 0007). A rede, o disco, o relógio e
// o console chegam como dependências: a linha de comando é
// scripts/gerar-indice.mjs. Toda a rede acontece antes de qualquer escrita,
// para um bloqueio no meio do caminho não deixar o índice pela metade.

import type { IndiceDeBusca } from '../../src/api/indice.ts'
import {
  obterJson,
  paginarRanking,
  RespostaNaoJson,
  type Rede,
} from '../rede.ts'
import {
  artistasDosAlbuns,
  montarAlbuns,
  montarArtistas,
  type AlbumDoRanking,
  type ArtistaDoRanking,
  type GrupoMB,
} from './montar.ts'

/** Quantos itens de cada tipo o índice traz (fase-1.md, Busca). */
const QUANTIDADE = 1000
/** Até onde o ranking de álbuns é lido para juntar 1000 discos de estúdio. */
const TETO_DO_RANKING = 3000
/** Release groups por busca no MusicBrainz, o máximo do `limit`. */
const LOTE = 100
/** 1 req/s no MusicBrainz e no ListenBrainz (decisão 0014). */
const INTERVALO = 1100

const PREFIXO = 'indice-busca-'

export interface Dependencias extends Rede {
  /** A data de hoje, AAAA-MM-DD; vai no nome do arquivo. */
  hoje: () => string
  /** Os nomes dos arquivos da pasta public/. */
  listarPublic: () => Promise<string[]>
  /** Caminhos relativos à raiz do projeto. */
  escrever: (caminho: string, texto: string) => Promise<void>
  apagar: (caminho: string) => Promise<void>
  avisar: (mensagem: string) => void
}

export interface Resumo {
  arquivo: string
  artistas: number
  albuns: number
  /** Os artistas saíram dos álbuns porque o ranking de artistas falhou. */
  artistasDosAlbuns: boolean
}

/** A busca em lote do MusicBrainz pelos MBIDs de release group. */
export function urlDoLote(ids: readonly string[]): string {
  const url = new URL('https://musicbrainz.org/ws/2/release-group')
  url.searchParams.set('query', ids.map((id) => `rgid:${id}`).join(' OR '))
  url.searchParams.set('limit', String(LOTE))
  url.searchParams.set('fmt', 'json')
  return url.toString()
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

export async function gerarIndice(deps: Dependencias): Promise<Resumo> {
  // 1. Rede: álbuns (sem eles não há índice), tipos no MusicBrainz, artistas.
  const ranking = await paginarRanking<AlbumDoRanking>(
    'release-groups',
    TETO_DO_RANKING,
    deps,
  )
  const { grupos, consultados } = await consultarGrupos(ranking, deps)
  const albuns = montarAlbuns(ranking.slice(0, consultados), grupos, QUANTIDADE)
  if (albuns.length < QUANTIDADE)
    deps.avisar(
      `Só ${albuns.length} discos de estúdio nos ${consultados} primeiros do ranking.`,
    )

  let artistas
  let doAlbuns = false
  try {
    await deps.esperar(INTERVALO)
    artistas = montarArtistas(
      await paginarRanking<ArtistaDoRanking>('artists', QUANTIDADE, deps),
    )
  } catch (erro) {
    if (!(erro instanceof RespostaNaoJson)) throw erro
    deps.avisar(
      'O ranking de artistas do ListenBrainz está bloqueado (verificação antirrobô): os artistas saem dos álbuns.',
    )
    artistas = artistasDosAlbuns(albuns, grupos, QUANTIDADE)
    doAlbuns = true
  }

  // 2. Disco: o arquivo novo, o ponteiro do app e, por último, os antigos.
  const versao = deps.hoje()
  const arquivo = `${PREFIXO}${versao}.json`
  const indice: IndiceDeBusca = { versao, artistas, albuns }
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
    artistasDosAlbuns: doAlbuns,
  }
}
