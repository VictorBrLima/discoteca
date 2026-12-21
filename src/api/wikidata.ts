// Consultas ao Wikidata. A foto do artista (P18) sai pelo MBID (P434), numa
// consulta SPARQL por lote: a mesma no script do índice e na busca (decisão
// 0016). O cliente acrescenta o Api-User-Agent (decisão 0014).

import type { AvaliacaoDoDisco } from '../dominio/critica'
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

type Campo = { value: string }

/** Uma linha do SPARQL das avaliações. */
interface LinhaDasAvaliacoes {
  tipo: Campo
  item?: Campo
  itemLabel?: Campo
  nota?: Campo
  quando?: Campo
}

export interface RespostaDasAvaliacoes {
  results?: { bindings: LinhaDasAvaliacoes[] }
}

/**
 * Notas da crítica (P444), prêmios (P166) e indicações (P1411) do álbum, pelo
 * release group (P436), com os rótulos em português ou, sem ele, em inglês.
 */
export function urlDasAvaliacoes(releaseGroup: string): string {
  const consulta =
    `SELECT ?tipo ?item ?itemLabel ?nota ?quando WHERE { ` +
    `?album wdt:P436 ${JSON.stringify(releaseGroup)} . ` +
    `{ ?album p:P166 ?d . ?d ps:P166 ?item . BIND("premio" AS ?tipo) } ` +
    `UNION { ?album p:P1411 ?d . ?d ps:P1411 ?item . BIND("indicacao" AS ?tipo) } ` +
    `UNION { ?album p:P444 ?d . ?d ps:P444 ?nota . OPTIONAL { ?d pq:P447 ?item } BIND("nota" AS ?tipo) } ` +
    `OPTIONAL { ?d pq:P585 ?quando } ` +
    `SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,en" . } }`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

const TIPOS = ['nota', 'premio', 'indicacao'] as const

export function avaliacoesDaResposta(
  resposta: RespostaDasAvaliacoes,
): AvaliacaoDoDisco[] {
  return (resposta.results?.bindings ?? []).flatMap((linha) => {
    const tipo = TIPOS.find((t) => t === linha.tipo.value)
    if (!tipo) return []
    const id = linha.item?.value.split('/').at(-1) ?? null
    const rotulo = linha.itemLabel?.value
    return [
      {
        tipo,
        id,
        // Sem rótulo nas três línguas, o serviço devolve o próprio QID.
        nome: rotulo && rotulo !== id ? rotulo : null,
        ano: linha.quando ? Number(linha.quando.value.slice(0, 4)) : null,
        ...(linha.nota ? { nota: linha.nota.value } : {}),
      },
    ]
  })
}

export type Opcoes = Pick<Pedido, 'signal'>

/** A resposta do wbgetentities com props=sitelinks. */
interface RespostaDosArtigos {
  entities?: Record<
    string,
    { sitelinks?: Partial<Record<'ptwiki' | 'enwiki', { title: string }>> }
  >
}

/** O título do artigo do artista em cada Wikipedia que o app lê. */
export interface ArtigosDaWikipedia {
  pt?: string
  en?: string
}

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

    /** Notas, prêmios e indicações de um álbum; vazia quando não há. */
    async avaliacoes(
      releaseGroup: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<AvaliacaoDoDisco[]>> {
      const r = await cliente.obter<RespostaDasAvaliacoes>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDasAvaliacoes(releaseGroup),
      })
      return { ...r, dado: avaliacoesDaResposta(r.dado) }
    },

    /**
     * Os títulos do artigo na Wikipedia em português e em inglês, pelos
     * sitelinks do item. Sem artigo numa língua, ela fica de fora.
     */
    async artigosDaWikipedia(
      qid: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<ArtigosDaWikipedia>> {
      const url = new URL('https://www.wikidata.org/w/api.php')
      url.searchParams.set('action', 'wbgetentities')
      url.searchParams.set('ids', qid)
      url.searchParams.set('props', 'sitelinks')
      url.searchParams.set('sitefilter', 'ptwiki|enwiki')
      url.searchParams.set('format', 'json')
      const r = await cliente.obter<RespostaDosArtigos>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: url.toString(),
      })
      const links = r.dado.entities?.[qid]?.sitelinks ?? {}
      const artigos: ArtigosDaWikipedia = {}
      if (links.ptwiki?.title) artigos.pt = links.ptwiki.title
      if (links.enwiki?.title) artigos.en = links.enwiki.title
      return { ...r, dado: artigos }
    },
  }
}

export type Wikidata = ReturnType<typeof criarWikidata>
