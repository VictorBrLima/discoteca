// Consultas ao Wikidata. A foto do artista (P18) sai pelo MBID (P434), numa
// consulta SPARQL por lote: a mesma no script do índice e na busca (decisão
// 0016). O cliente acrescenta o Api-User-Agent (decisão 0014).

import type { Cliente, Pedido, Resultado } from './cliente'

/** A resposta do SPARQL: MBID (P434) e imagem (P18). */
export interface RespostaDasFotos {
  results?: {
    bindings: Array<{ mbid?: { value: string }; foto?: { value: string } }>
  }
}

/** O começo da URL que o Wikidata dá a cada imagem do Commons. */
const CAMINHO_DO_COMMONS = '/wiki/Special:FilePath/'

/** A consulta SPARQL: a foto (P18) de cada artista pelo MBID (P434). */
export function urlDasFotos(mbids: readonly string[]): string {
  const valores = mbids.map((id) => JSON.stringify(id)).join(' ')
  const consulta =
    `SELECT ?mbid (SAMPLE(?imagem) AS ?foto) WHERE { ` +
    `VALUES ?mbid { ${valores} } ?item wdt:P434 ?mbid ; wdt:P18 ?imagem . ` +
    `} GROUP BY ?mbid`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

/** MBID → nome do arquivo da foto no Commons, sem codificação de URL. */
export function fotosDaResposta(
  resposta: RespostaDasFotos,
): Map<string, string> {
  const fotos = new Map<string, string>()
  for (const { mbid, foto } of resposta.results?.bindings ?? []) {
    const [, arquivo] = foto?.value.split(CAMINHO_DO_COMMONS) ?? []
    if (mbid && arquivo) fotos.set(mbid.value, decodeURIComponent(arquivo))
  }
  return fotos
}

export type Opcoes = Pick<Pedido, 'signal'>

export function criarWikidata(cliente: Cliente) {
  return {
    /**
     * As fotos dos artistas, por MBID; quem não tem P18 fica de fora. Uma
     * lista vazia não vai à rede.
     */
    async fotosDosArtistas(
      mbids: readonly string[],
      opcoes: Opcoes = {},
    ): Promise<Resultado<Map<string, string>>> {
      if (mbids.length === 0) return { dado: new Map(), vencido: false }
      const r = await cliente.obter<RespostaDasFotos>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDasFotos(mbids),
      })
      return { ...r, dado: fotosDaResposta(r.dado) }
    },
  }
}

export type Wikidata = ReturnType<typeof criarWikidata>
