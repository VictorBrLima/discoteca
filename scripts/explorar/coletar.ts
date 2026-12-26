// Coleta os discos das páginas do Explorar (decisão 0067). O MusicBrainz diz a
// data do original, o tipo, os gêneros e quantas edições o disco teve; o ranking
// público do ListenBrainz, os mais ouvidos. Uma fila só, a 1 req/s.

import { INTERVALO, obterJson, paginarRanking, type Rede } from '../rede.ts'
import {
  decadaDoGrupo,
  entraNasPaginas,
  GENEROS_CERTOS,
  generosDoGrupo,
  POR_DECADA,
  POR_GENERO,
  type GrupoComEtiquetas,
} from './montar.ts'

/** Um gênero que aparece em tantos dos discos já vistos também é pedido. */
const DISCOS_PARA_PEDIR = 5
export const DECADAS = [
  1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020,
]

const LOTE = 100
/** O maior ranking que o ListenBrainz guarda. */
const RANKING = 1000
/** Todos os discos com pelo menos tantas edições entram na coleta. */
const MUITAS_EDICOES = 15
/** Para a página que ainda está curta, faixas de edições cada vez menores. */
const FAIXAS = ['8 TO 14', '4 TO 7', '2 TO 3']
/** Mais que a página mostra: os melhores do gênero saem de uma sobra. */
const ALVO_DO_GENERO = 1.5 * POR_GENERO
/** O MusicBrainz devolve no máximo 500 resultados por busca. */
const PAGINAS = 5

export interface Coleta {
  grupos: GrupoComEtiquetas[]
  /** Quanto cada disco pesa na escolha: ouvintes e edições. */
  pesos: Map<string, number>
  /** Os nomes de gênero que o MusicBrainz conhece. */
  generos: Set<string>
  /** Quantas buscas não responderam: com alguma, faltam discos. */
  falhas: number
}

export interface DependenciasDaColeta extends Rede {
  avisar: (mensagem: string) => void
}

/**
 * As edições do disco e a posição no ranking, que vale até 50 edições. Disco
 * novo e muito ouvido tem poucas edições; clássico de antes do streaming, o
 * contrário.
 */
export const pesoDoDisco = (edicoes: number, posicao?: number): number =>
  edicoes + (posicao === undefined ? 0 : 50 * (1 - (posicao - 1) / RANKING))

interface Pagina {
  count: number
  'release-groups': GrupoComEtiquetas[]
}

export async function coletar(deps: DependenciasDaColeta): Promise<Coleta> {
  const discos = new Map<string, GrupoComEtiquetas>()
  let falhas = 0

  /** Uma página da busca; null se falhou, depois das novas tentativas. */
  async function buscar(query: string, offset = 0): Promise<Pagina | null> {
    const url = new URL('https://musicbrainz.org/ws/2/release-group')
    // Só os oficiais: um disco pirata não é disco original (0023).
    url.searchParams.set(
      'query',
      `${query} AND primarytype:album AND status:official`,
    )
    url.searchParams.set('limit', String(LOTE))
    url.searchParams.set('offset', String(offset))
    url.searchParams.set('fmt', 'json')
    await deps.esperar(INTERVALO)
    try {
      const pagina = await obterJson<Pagina>(url.toString(), deps)
      for (const grupo of pagina['release-groups']) discos.set(grupo.id, grupo)
      return pagina
    } catch (erro) {
      deps.avisar(`${query}: ${erro instanceof Error ? erro.message : erro}`)
      falhas++
      return null
    }
  }

  async function todosDa(query: string): Promise<void> {
    for (let i = 0, total = 1; i < PAGINAS && i * LOTE < total; i++)
      total = (await buscar(query, i * LOTE))?.count ?? total
  }

  /** Busca discos com menos edições até a página ter quantos mostra. */
  async function completar(
    query: string,
    daPagina: (disco: GrupoComEtiquetas) => boolean,
    alvo: number,
  ): Promise<void> {
    for (const faixa of FAIXAS) {
      const jaTem = [...discos.values()].filter(
        (d) => entraNasPaginas(d) && daPagina(d),
      ).length
      if (jaTem >= alvo) return
      await todosDa(`${query} AND releases:[${faixa}]`)
    }
  }

  const generos = new Set<string>()
  for (let offset = 0, total = 1; offset < total; offset += LOTE) {
    await deps.esperar(INTERVALO)
    const pagina = await obterJson<{
      'genre-count': number
      genres: Array<{ name: string }>
    }>(
      `https://musicbrainz.org/ws/2/genre/all?limit=${LOTE}&offset=${offset}&fmt=json`,
      deps,
    )
    total = pagina['genre-count']
    for (const { name } of pagina.genres) generos.add(name)
  }

  const ranking = await paginarRanking<{ release_group_mbid?: string }>(
    'release-groups',
    RANKING,
    deps,
  )
  const posicoes = new Map<string, number>()
  for (const [i, { release_group_mbid: id }] of ranking.entries())
    if (id) posicoes.set(id, i + 1)
  const ids = [...posicoes.keys()]
  for (let i = 0; i < ids.length; i += LOTE)
    await buscar(
      `(${ids
        .slice(i, i + LOTE)
        .map((id) => `rgid:${id}`)
        .join(' OR ')})`,
    )
  // Um ano por vez: a busca não passa de 500 resultados.
  const muitasEdicoes = `releases:[${MUITAS_EDICOES} TO *]`
  await todosDa(`firstreleasedate:[1900 TO 1949-12-31] AND ${muitasEdicoes}`)
  for (let ano = 1950; ano <= new Date().getFullYear(); ano++)
    await todosDa(
      `firstreleasedate:[${ano} TO ${ano}-12-31] AND ${muitasEdicoes}`,
    )
  for (const decada of DECADAS)
    await completar(
      `firstreleasedate:[${decada} TO ${decada + 9}-12-31]`,
      (d) => decadaDoGrupo(d) === decada,
      POR_DECADA,
    )

  const quantos = new Map<string, number>()
  for (const disco of discos.values())
    for (const genero of generosDoGrupo(disco, generos))
      quantos.set(genero, (quantos.get(genero) ?? 0) + 1)
  const pedidos = new Set([
    ...GENEROS_CERTOS,
    ...[...quantos]
      .filter(([, n]) => n >= DISCOS_PARA_PEDIR)
      .map(([genero]) => genero),
  ])
  deps.avisar(`${discos.size} discos; ${pedidos.size} gêneros a pedir.`)
  for (const genero of pedidos)
    await completar(
      `tag:"${genero}"`,
      (d) => generosDoGrupo(d, generos).includes(genero),
      ALVO_DO_GENERO,
    )

  return {
    grupos: [...discos.values()],
    pesos: new Map(
      [...discos.values()].map((d) => [
        d.id,
        pesoDoDisco(d.count ?? 0, posicoes.get(d.id)),
      ]),
    ),
    generos,
    falhas,
  }
}
