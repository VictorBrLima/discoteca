// Consultas ao Wikidata. A foto do artista (P18) sai pelo MBID (P434), numa
// consulta SPARQL por lote: a mesma no script do índice e na busca (decisão
// 0016). O cliente acrescenta o Api-User-Agent (decisão 0014).

import type { AvaliacaoDoDisco } from '../dominio/critica'
import { normalizar } from '../dominio/texto.ts'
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

/** A descrição curta do artista em português, pelo MBID (P434). */
export function urlDaDescricaoDoArtista(mbid: string): string {
  const consulta =
    `SELECT ?descricao WHERE { ` +
    `?item wdt:P434 ${JSON.stringify(mbid)} ; schema:description ?descricao . ` +
    `FILTER(LANG(?descricao) IN ("pt-br", "pt")) } ` +
    `ORDER BY DESC(LANG(?descricao)) LIMIT 1`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

/** "rapper brasileiro" vira "Rapper brasileiro"; null sem descrição. */
function descricaoDaResposta(resposta: RespostaDaDescricao): string | null {
  const texto = resposta.results?.bindings[0]?.descricao?.value.trim()
  return texto ? texto[0].toLocaleUpperCase('pt-BR') + texto.slice(1) : null
}

interface RespostaDaDescricao {
  results?: { bindings: Array<{ descricao?: Campo }> }
}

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
        ano: anoDoWikidata(linha.quando),
        ...(linha.nota ? { nota: linha.nota.value } : {}),
      },
    ]
  })
}

/** Um prêmio ou indicação da carreira (Fase 4). */
export interface PremioDoArtista {
  tipo: 'premio' | 'indicacao'
  /** O QID do prêmio. */
  id: string | null
  nome: string | null
  ano: number | null
  /** A obra premiada (P1686), quando o Wikidata diz. */
  obra: string | null
}

export interface RespostaDosPremios {
  results?: {
    bindings: Array<{
      tipo: Campo
      item?: Campo
      itemLabel?: Campo
      quando?: Campo
      obra?: Campo
      obraLabel?: Campo
    }>
  }
}

/**
 * Prêmios (P166) e indicações (P1411) do artista pelo MBID (P434), com o
 * ano (P585) e a obra (P1686), rotulados em português ou em inglês.
 */
export function urlDosPremiosDoArtista(mbid: string): string {
  const consulta =
    `SELECT ?tipo ?item ?itemLabel ?quando ?obra ?obraLabel WHERE { ` +
    `?a wdt:P434 ${JSON.stringify(mbid)} . ` +
    `{ ?a p:P166 ?d . ?d ps:P166 ?item . BIND("premio" AS ?tipo) } ` +
    `UNION { ?a p:P1411 ?d . ?d ps:P1411 ?item . BIND("indicacao" AS ?tipo) } ` +
    `OPTIONAL { ?d pq:P585 ?quando } OPTIONAL { ?d pq:P1686 ?obra } ` +
    `SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,en" . } }`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

/** Sem rótulo nas três línguas, o serviço devolve o próprio QID. */
function rotulo(campo: Campo | undefined, item: Campo | undefined) {
  const id = item?.value.split('/').at(-1)
  const valor = campo?.value
  return valor && valor !== id ? valor : null
}

/** O ano de uma data do Wikidata; null sem data ou com uma que não lê. */
function anoDoWikidata(quando: Campo | undefined): number | null {
  const ano = quando ? Number(quando.value.slice(0, 4)) : NaN
  return Number.isFinite(ano) ? ano : null
}

export function premiosDaResposta(
  resposta: RespostaDosPremios,
): PremioDoArtista[] {
  return (resposta.results?.bindings ?? []).flatMap((linha) => {
    const tipo = linha.tipo.value
    if (tipo !== 'premio' && tipo !== 'indicacao') return []
    return [
      {
        tipo,
        id: linha.item?.value.split('/').at(-1) ?? null,
        nome: rotulo(linha.itemLabel, linha.item),
        ano: anoDoWikidata(linha.quando),
        obra: rotulo(linha.obraLabel, linha.obra),
      },
    ]
  })
}

/** Uma linha do SPARQL dos artigos: o item, a língua e o título. */
interface RespostaDosArtigosDoDisco {
  results?: {
    bindings: Array<{ album: Campo; lingua: Campo; titulo: Campo }>
  }
}

/** Os artigos em português e em inglês do álbum, pelo release group (P436). */
function urlDosArtigosDoDisco(releaseGroup: string): string {
  const consulta =
    `SELECT ?album ?lingua ?titulo WHERE { ` +
    `?album wdt:P436 ${JSON.stringify(releaseGroup)} . ` +
    `VALUES (?site ?lingua) { (<https://pt.wikipedia.org/> "pt") (<https://en.wikipedia.org/> "en") } ` +
    `?artigo schema:about ?album ; schema:isPartOf ?site ; schema:name ?titulo . }`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

/**
 * Os títulos do artigo do disco. Uma reedição com artigo próprio pode apontar
 * para o mesmo release group ("OK Computer OKNOTOK 1997 2017"): fica o item
 * com o título do disco, sem contar "(álbum)".
 */
function artigosDoItemCerto(
  resposta: RespostaDosArtigosDoDisco,
  tituloDoDisco: string,
): ArtigosDaWikipedia {
  const porItem = new Map<string, ArtigosDaWikipedia>()
  for (const { album, lingua, titulo } of resposta.results?.bindings ?? []) {
    const artigos = porItem.get(album.value) ?? {}
    if (lingua.value === 'pt' || lingua.value === 'en')
      artigos[lingua.value] = titulo.value
    porItem.set(album.value, artigos)
  }
  const itens = [...porItem.values()]
  const procurado = normalizar(tituloDoDisco)
  const temOTitulo = (artigos: ArtigosDaWikipedia) =>
    [artigos.pt, artigos.en].some(
      (t) => t && normalizar(t.replace(/\s*\([^)]*\)$/, '')) === procurado,
    )
  return itens.find(temOTitulo) ?? itens[0] ?? {}
}

export type Opcoes = Pick<Pedido, 'signal'>

/** A resposta do wbgetentities com props=sitelinks. */
interface RespostaDosArtigos {
  entities?: Record<
    string,
    { sitelinks?: Partial<Record<'ptwiki' | 'enwiki', { title: string }>> }
  >
}

/** O título do artigo em cada Wikipedia que o app lê. */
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

    /** O que o artista é, em português ("Rapper brasileiro"); null sem ela. */
    async descricaoDoArtista(
      mbid: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<string | null>> {
      const r = await cliente.obter<RespostaDaDescricao>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDaDescricaoDoArtista(mbid),
      })
      return { ...r, dado: descricaoDaResposta(r.dado) }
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

    /** Prêmios e indicações da carreira do artista; vazia quando não há. */
    async premiosDoArtista(
      mbid: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<PremioDoArtista[]>> {
      const r = await cliente.obter<RespostaDosPremios>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDosPremiosDoArtista(mbid),
      })
      return { ...r, dado: premiosDaResposta(r.dado) }
    },

    /** Os títulos do artigo do disco, em português e em inglês. */
    async artigosDoDisco(
      releaseGroup: string,
      titulo: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<ArtigosDaWikipedia>> {
      const r = await cliente.obter<RespostaDosArtigosDoDisco>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDosArtigosDoDisco(releaseGroup),
      })
      return { ...r, dado: artigosDoItemCerto(r.dado, titulo) }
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
