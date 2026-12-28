// Consultas ao Wikidata. A foto do artista (P18) sai pelo MBID (P434), numa
// consulta SPARQL por lote: a mesma no script do índice e na busca (decisão
// 0016). O cliente acrescenta o Api-User-Agent (decisão 0014).

import { enderecoWeb, type AvaliacaoDoDisco } from '../dominio/critica.ts'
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

export interface RespostaDosGrupos {
  results?: { bindings: Array<{ mbid: Campo; grupo: Campo }> }
}

/** De quais grupos (P463) cada artista faz parte, tudo pelo MBID. */
export function urlDosGrupos(mbids: readonly string[]): string {
  const valores = mbids.map((id) => JSON.stringify(id)).join(' ')
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set(
    'query',
    `SELECT DISTINCT ?mbid ?grupo WHERE { VALUES ?mbid { ${valores} } ` +
      `?item wdt:P434 ?mbid ; wdt:P463 ?g . ?g wdt:P434 ?grupo . }`,
  )
  return url.toString()
}

/** MBID do artista → MBIDs dos grupos dele; quem não tem fica de fora. */
export function gruposDaResposta(
  resposta: RespostaDosGrupos,
): Map<string, string[]> {
  const grupos = new Map<string, string[]>()
  for (const { mbid, grupo } of resposta.results?.bindings ?? [])
    grupos.set(mbid.value, [...(grupos.get(mbid.value) ?? []), grupo.value])
  return grupos
}

export interface DiscoConhecido {
  /** O release group no MusicBrainz. */
  id: string
  titulo: string
}

export interface RespostaDosDiscos {
  results?: {
    bindings: Array<{ artista: Campo; disco: Campo; titulo?: Campo }>
  }
}

/** Ao vivo, coletânea, remix e EP: não são discos originais. */
const FORA_DOS_ORIGINAIS = ['Q209939', 'Q222910', 'Q963099', 'Q169930']

/**
 * Os álbuns (P31) com release group (P436) de cada artista (P175), o que tem
 * artigo em mais Wikipedias primeiro.
 */
export function urlDosDiscos(artistas: readonly string[]): string {
  const valores = artistas.map((id) => JSON.stringify(id)).join(' ')
  const fora = FORA_DOS_ORIGINAIS.map((id) => `wd:${id}`).join(' ')
  const consulta =
    `SELECT ?artista ?disco (SAMPLE(COALESCE(?pt, ?en, ?mul)) AS ?titulo) (MAX(?n) AS ?artigos) WHERE { ` +
    `VALUES ?artista { ${valores} } ?a wdt:P434 ?artista . ` +
    `?album wdt:P175 ?a ; wdt:P31 wd:Q482994 ; wdt:P436 ?disco ; wikibase:sitelinks ?n . ` +
    ['pt', 'en', 'mul']
      .map(
        (l) =>
          `OPTIONAL { ?album rdfs:label ?${l} FILTER(LANG(?${l}) = "${l}") } `,
      )
      .join('') +
    `FILTER NOT EXISTS { VALUES ?fora { ${fora} } ?album (wdt:P31|wdt:P7937) ?fora } ` +
    `} GROUP BY ?artista ?disco ORDER BY DESC(?artigos) ?disco`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

/** "Criolo Doido Live in SP": o ao vivo que o Wikidata não marca como tal. */
const AO_VIVO = /\b(ao vivo|live (at|from|in))\b/i

/** Os discos por artista, na ordem da resposta; sem título, fica de fora. */
function discosDaResposta(
  resposta: RespostaDosDiscos,
): Map<string, DiscoConhecido[]> {
  const porArtista = new Map<string, DiscoConhecido[]>()
  for (const { artista, disco, titulo } of resposta.results?.bindings ?? []) {
    if (!titulo || AO_VIVO.test(titulo.value)) continue
    const discos = porArtista.get(artista.value) ?? []
    discos.push({
      id: disco.value,
      // "Transa (álbum)": o parêntese só separa homônimos.
      titulo: titulo.value.replace(/\s*\((?:álbum|album)[^)]*\)$/i, ''),
    })
    porArtista.set(artista.value, discos)
  }
  return porArtista
}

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
  /** Em `pagina`, o código do disco no site da fonte. */
  nota?: Campo
  quando?: Campo
  url?: Campo
}

export interface RespostaDasAvaliacoes {
  results?: { bindings: LinhaDasAvaliacoes[] }
}

/**
 * A página do disco em cada fonte que o Wikidata liga por código: o item da
 * fonte, a propriedade e o endereço.
 */
const PAGINAS: Readonly<
  Record<string, { propriedade: string; url: (codigo: string) => string }>
> = {
  // AllMusic
  Q31181: {
    propriedade: 'P1729',
    url: (c) => `https://www.allmusic.com/album/${c}`,
  },
  // Album of the Year
  Q48989591: {
    propriedade: 'P7067',
    url: (c) => `https://www.albumoftheyear.org/album/${c}`,
  },
  // Metacritic
  Q150248: {
    propriedade: 'P1712',
    url: (c) => `https://www.metacritic.com/${c}`,
  },
  // AnyDecentMusic?
  Q4778122: {
    propriedade: 'P8435',
    url: (c) => `http://www.anydecentmusic.com/review/${c}/_.aspx`,
  },
}

/**
 * Notas da crítica (P444), prêmios (P166) e indicações (P1411) do álbum, pelo
 * release group (P436), com os rótulos em português ou, sem ele, em inglês. A
 * nota traz o link da referência (P854), e as páginas das fontes vêm à parte,
 * porque há disco com a página e sem a nota (decisão 0064).
 */
export function urlDasAvaliacoes(releaseGroup: string): string {
  const paginas = Object.entries(PAGINAS)
    .map(([id, { propriedade }]) => `(wdt:${propriedade} wd:${id})`)
    .join(' ')
  const consulta =
    `SELECT ?tipo ?item ?itemLabel ?nota ?quando ?url WHERE { ` +
    `?album wdt:P436 ${JSON.stringify(releaseGroup)} . ` +
    `{ ?album p:P166 ?d . ?d ps:P166 ?item . BIND("premio" AS ?tipo) } ` +
    `UNION { ?album p:P1411 ?d . ?d ps:P1411 ?item . BIND("indicacao" AS ?tipo) } ` +
    `UNION { ?album p:P444 ?d . ?d ps:P444 ?nota . OPTIONAL { ?d pq:P447 ?item } ` +
    `OPTIONAL { ?d prov:wasDerivedFrom/pr:P854 ?url } BIND("nota" AS ?tipo) } ` +
    `UNION { VALUES (?ligacao ?item) { ${paginas} } ?album ?ligacao ?nota . ` +
    // Sem o ?d, o OPTIONAL da data abaixo leria o Wikidata inteiro.
    `BIND(?album AS ?d) BIND("pagina" AS ?tipo) } ` +
    `OPTIONAL { ?d pq:P585 ?quando } ` +
    `SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,mul,en" . } }`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', consulta)
  return url.toString()
}

const TIPOS = ['nota', 'premio', 'indicacao', 'pagina'] as const

/** O link da nota ou o da página; null se não der para confiar nele. */
function linkDaAvaliacao(
  tipo: (typeof TIPOS)[number],
  id: string | null,
  { nota, url }: LinhaDasAvaliacoes,
): string | null {
  if (tipo === 'nota') return enderecoWeb(url?.value)
  if (tipo !== 'pagina' || !id || !Object.hasOwn(PAGINAS, id)) return null
  return nota && /^[\w./-]+$/.test(nota.value)
    ? PAGINAS[id].url(nota.value)
    : null
}

export function avaliacoesDaResposta(
  resposta: RespostaDasAvaliacoes,
): AvaliacaoDoDisco[] {
  return (resposta.results?.bindings ?? []).flatMap((linha) => {
    const tipo = TIPOS.find((t) => t === linha.tipo.value)
    if (!tipo) return []
    const id = linha.item?.value.split('/').at(-1) ?? null
    const rotulo = linha.itemLabel?.value
    const url = linkDaAvaliacao(tipo, id, linha)
    if (tipo === 'pagina' && !url) return []
    return [
      {
        tipo,
        id,
        // Sem rótulo nas três línguas, o serviço devolve o próprio QID.
        nome: rotulo && rotulo !== id ? rotulo : null,
        ano: anoDoWikidata(linha.quando),
        ...(linha.nota && tipo !== 'pagina' ? { nota: linha.nota.value } : {}),
        ...(url ? { url } : {}),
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

    /** Os grupos de cada artista, por MBID; quem não tem fica de fora. */
    async gruposDosArtistas(
      mbids: readonly string[],
      opcoes: Opcoes = {},
    ): Promise<Resultado<Map<string, string[]>>> {
      if (mbids.length === 0) return { dado: new Map(), vencido: false }
      const r = await cliente.obter<RespostaDosGrupos>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDosGrupos(mbids),
      })
      return { ...r, dado: gruposDaResposta(r.dado) }
    },

    /** Os álbuns de cada artista, por MBID; quem não tem fica de fora. */
    async discosDosArtistas(
      artistas: readonly string[],
      opcoes: Opcoes = {},
    ): Promise<Resultado<Map<string, DiscoConhecido[]>>> {
      const r = await cliente.obter<RespostaDosDiscos>({
        ...opcoes,
        fonte: 'Wikidata',
        tipo: 'wikidata',
        url: urlDosDiscos(artistas),
      })
      return { ...r, dado: discosDaResposta(r.dado) }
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
