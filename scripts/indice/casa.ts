// Os artistas que o índice traz além do ranking geral (decisão 0098): os das
// trilhas de gênero e os brasileiros mais ouvidos. O ranking do ListenBrainz é
// do mundo todo, e só dois brasileiros chegam aos mil primeiros.

import type { ArtistaDoIndice } from '../../src/api/indice.ts'
import { normalizar } from '../../src/dominio/texto.ts'
import { INTERVALO, obterJson, UA, type Rede } from '../rede.ts'

/** Quantos brasileiros, dos mais ouvidos, entram na lista. */
export const BRASILEIROS = 1000
/** MBIDs por consulta de popularidade. */
const LOTE = 500

const MBID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** Quem nasceu no Brasil (P27) ou a banda daqui (P495), com MusicBrainz. */
export function urlDosBrasileiros(): string {
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set(
    'query',
    'SELECT DISTINCT ?mbid WHERE { { ?a wdt:P27 wd:Q155 } UNION ' +
      '{ ?a wdt:P495 wd:Q155 } ?a wdt:P434 ?mbid . }',
  )
  return url.toString()
}

interface Popularidade {
  artist_mbid: string
  total_user_count: number | null
}

/** Quantas pessoas ouviram cada artista no ListenBrainz. */
async function ouvintes(
  mbids: readonly string[],
  rede: Rede,
): Promise<Map<string, number>> {
  const total = new Map<string, number>()
  for (let i = 0; i < mbids.length; i += LOTE) {
    await rede.esperar(INTERVALO)
    const lote = mbids.slice(i, i + LOTE)
    const linhas = await obterJson<Popularidade[]>(
      'https://api.listenbrainz.org/1/popularity/artist',
      {
        ...rede,
        obter: (url) =>
          rede.obter(url, {
            method: 'POST',
            headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
            body: JSON.stringify({ artist_mbids: lote }),
          }),
      },
    )
    for (const { artist_mbid, total_user_count } of linhas)
      total.set(artist_mbid, total_user_count ?? 0)
  }
  return total
}

/**
 * Os MBIDs a acrescentar, do mais ao menos ouvido, sem os que a lista já tem.
 * `sempre` entra inteiro: os das trilhas e os da lista à mão.
 */
export async function artistasDaCasa(
  sempre: readonly string[],
  jaTem: ReadonlySet<string>,
  rede: Rede,
): Promise<string[]> {
  await rede.esperar(INTERVALO)
  const resposta = await obterJson<{
    results?: { bindings: Array<{ mbid: { value: string } }> }
  }>(urlDosBrasileiros(), rede)
  const brasileiros = new Set(
    (resposta.results?.bindings ?? [])
      .map((b) => b.mbid.value)
      // Um id malformado no Wikidata recusaria o lote inteiro.
      .filter((id) => MBID.test(id)),
  )
  const certos = new Set(sempre)
  const total = await ouvintes([...new Set([...certos, ...brasileiros])], rede)
  const maisOuvidos = (a: string, b: string) =>
    (total.get(b) ?? 0) - (total.get(a) ?? 0)
  const escolhidos = [...brasileiros].sort(maisOuvidos).slice(0, BRASILEIROS)
  return [...new Set([...certos, ...escolhidos])]
    .filter((id) => !jaTem.has(id))
    .sort(maisOuvidos)
}

/** Os itens novos, depois do último do ranking, com o nome do MusicBrainz. */
export function acrescentarArtistas(
  artistas: readonly ArtistaDoIndice[],
  novos: readonly string[],
  nomes: ReadonlyMap<string, string>,
): ArtistaDoIndice[] {
  let posicao = Math.max(0, ...artistas.map((a) => a.posicao))
  return [
    ...artistas,
    ...novos.flatMap((mbid) => {
      const nome = nomes.get(mbid)
      return nome
        ? [{ mbid, nome, nomeSemAcentos: normalizar(nome), posicao: ++posicao }]
        : []
    }),
  ]
}
