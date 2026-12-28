// O Em alta por país (Fase 6, decisão 0035): os álbuns mais tocados da semana
// na Apple Music de cada país, achados no MusicBrainz. Roda no job diário de
// publicação, porque o ranking da Apple não pode ser lido pelo navegador.

import {
  gruposDaResposta,
  urlDosGrupos,
  type RespostaDosGrupos,
} from '../../src/api/wikidata.ts'
import type {
  AlbumEmAltaNoPais,
  EmAltaPorPais,
} from '../../src/dominio/novidades'

export type { AlbumEmAltaNoPais, EmAltaPorPais }

export const PAISES = [
  { codigo: 'br', nome: 'Brasil' },
  { codigo: 'pt', nome: 'Portugal' },
  { codigo: 'us', nome: 'Estados Unidos' },
  { codigo: 'gb', nome: 'Reino Unido' },
] as const

/** Quantos álbuns são lidos de cada ranking. */
export const POR_PAIS = 25

const UA = 'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'

interface ItemDaApple {
  name: string
  artistName: string
}

interface GrupoDaBusca {
  id: string
  title: string
  'first-release-date'?: string
  'primary-type'?: string
  'artist-credit'?: {
    name: string
    joinphrase?: string
    artist: { id: string; name: string }
  }[]
}

/** Sem acento, caixa e pontuação: para comparar nomes. */
export const comparavel = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')

/** Tira o que a Apple acrescenta ao nome: " - EP", "(Deluxe Edition)"… */
export function limparTitulo(titulo: string): string {
  return titulo
    .replace(/\s+-\s+(EP|Single)$/i, '')
    .replace(
      /\s*[([](?=[^)\]]*(deluxe|edition|edição|version|versão|remaster|expanded|bonus|ao vivo|live))[^)\]]*[)\]]/gi,
      '',
    )
    .trim()
}

/** O primeiro artista do crédito da Apple: "A, B & C" vira "A". */
export function primeiroArtista(nome: string): string {
  return nome.split(/\s*(?:,|&| e | x | feat\.?| ft\.?)\s*/i)[0].trim()
}

/**
 * O release group que corresponde ao álbum da Apple: mesmo título e o
 * artista no crédito (o primeiro artista ou o nome inteiro, para duplas como
 * "Henrique & Juliano"); entre vários, o lançado primeiro.
 */
export function escolherGrupo(
  grupos: readonly GrupoDaBusca[],
  titulo: string,
  artista: string,
): GrupoDaBusca | undefined {
  const t = comparavel(limparTitulo(titulo))
  const aceitos = new Set([
    comparavel(primeiroArtista(artista)),
    comparavel(artista),
  ])
  return grupos
    .filter(
      (g) =>
        comparavel(g.title) === t &&
        [
          ...(g['artist-credit'] ?? []).flatMap((c) => [c.name, c.artist.name]),
          (g['artist-credit'] ?? [])
            .map((c) => c.name + (c.joinphrase ?? ''))
            .join(''),
        ].some((nome) => aceitos.has(comparavel(nome))),
    )
    .sort((x, y) =>
      (x['first-release-date'] || '9999').localeCompare(
        y['first-release-date'] || '9999',
      ),
    )[0]
}

/** Falhas seguidas no MusicBrainz que encerram uma passada. */
export const FALHAS_SEGUIDAS = 5

/** Quantas vezes a geração volta ao que faltou, e a pausa antes de cada volta. */
export const PASSADAS = 3
export const PAUSA_MS = 5 * 60_000

/**
 * Depois disto a geração não faz pedidos novos ao MusicBrainz: o passo do
 * workflow é cortado aos 25 minutos.
 */
export const PRAZO_MS = 20 * 60_000

/** Com menos artistas que isto, um país incompleto fica com a lista anterior. */
const MINIMO_POR_PAIS = 6

/** O arquivo do site, com o que ainda falta para a próxima geração do dia. */
export interface EmAltaGerado extends EmAltaPorPais {
  /** Álbuns e rankings que não responderam; zero quando está completo. */
  faltam: number
}

export interface Dependencias {
  obter: (url: string, init?: RequestInit) => Promise<Response>
  esperar: (ms: number) => Promise<void>
  agora: () => Date
  avisar: (mensagem: string) => void
  /** Recebe o resultado de cada passada, mesmo incompleto. */
  gravar: (emAlta: EmAltaGerado) => Promise<void>
}

async function json(
  { obter, esperar }: Dependencias,
  url: string,
  tentativas = 4,
): Promise<unknown> {
  for (let i = 0; i < tentativas; i++) {
    try {
      const r = await obter(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(15_000),
      })
      if (r.ok) return await r.json()
    } catch {
      // Conexão recusada ou sem resposta: conta como uma tentativa.
    }
    // O MusicBrainz recusa com 503 quando está ocupado: espera mais a
    // cada vez (2, 4 e 8 s) e tenta de novo.
    if (i < tentativas - 1) await esperar(2000 * 2 ** i)
  }
  throw new Error(`não respondeu: ${url}`)
}

/** Diz de que grupo é cada artista, para a lista ter um disco de cada (0098). */
async function porGrupos(
  dep: Dependencias,
  paises: EmAltaPorPais['paises'],
): Promise<void> {
  const albuns = paises.flatMap((p) => p.albuns)
  if (albuns.length === 0) return
  try {
    const grupos = gruposDaResposta(
      (await json(
        dep,
        urlDosGrupos([...new Set(albuns.map((a) => a.artistaId))]),
      )) as RespostaDosGrupos,
    )
    for (const album of albuns) {
      const dele = grupos.get(album.artistaId)
      if (dele) album.grupos = dele
      else delete album.grupos
    }
  } catch (erro) {
    // Sem os grupos do dia, valem os do arquivo anterior ou só o artista.
    dep.avisar((erro as Error).message)
  }
}

const chaveDe = (item: ItemDaApple) =>
  `${comparavel(item.name)}|${comparavel(item.artistName)}`

/** O álbum da Apple no arquivo publicado antes, para não procurar de novo. */
function noAnterior(
  anterior: EmAltaPorPais | undefined,
  item: ItemDaApple,
): AlbumEmAltaNoPais | undefined {
  const titulo = comparavel(limparTitulo(item.name))
  const aceitos = [
    comparavel(primeiroArtista(item.artistName)),
    comparavel(item.artistName),
  ]
  return anterior?.paises
    .flatMap((p) => p.albuns)
    .find(
      (a) =>
        comparavel(a.titulo) === titulo &&
        aceitos.includes(comparavel(a.artista)),
    )
}

/** Procura um álbum no MusicBrainz; `null` quando ele não está lá. */
async function procurar(
  dep: Dependencias,
  item: ItemDaApple,
): Promise<AlbumEmAltaNoPais | null> {
  const titulo = limparTitulo(item.name).replace(/"/g, '')
  const artista = primeiroArtista(item.artistName).replace(/"/g, '')
  const consulta = `releasegroup:"${titulo}" AND artist:"${artista}"`
  const busca = (await json(
    dep,
    `https://musicbrainz.org/ws/2/release-group?fmt=json&limit=10&query=${encodeURIComponent(consulta)}`,
  )) as { 'release-groups'?: GrupoDaBusca[] }
  const grupo = escolherGrupo(
    busca['release-groups'] ?? [],
    item.name,
    item.artistName,
  )
  const credito = grupo?.['artist-credit']?.[0]
  if (!grupo || !credito) return null
  return {
    posicao: 0,
    albumId: grupo.id,
    titulo: grupo.title,
    artista: credito.name,
    artistaId: credito.artist.id,
  }
}

const quantosArtistas = (albuns: readonly AlbumEmAltaNoPais[]) =>
  new Set(albuns.map((a) => a.artistaId)).size

/** O dia em Brasília: é o do horário da geração, e não vira às 21h como o UTC. */
const diaEmBrasilia = (data: Date) =>
  data.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

/** O arquivo publicado já é o de hoje e não falta nada nele. */
export function completoHoje(
  anterior: (EmAltaPorPais & { faltam?: number }) | undefined,
  agora: Date,
): boolean {
  return (
    !!anterior &&
    !anterior.faltam &&
    diaEmBrasilia(new Date(anterior.geradoEm)) === diaEmBrasilia(agora)
  )
}

/**
 * Lê os rankings e acha cada álbum: primeiro no arquivo publicado, depois no
 * MusicBrainz, a 1 req/s. O que não respondeu fica para a passada seguinte, e
 * cada passada grava o que já tem (decisão 0106).
 */
export async function gerarEmAlta(
  dep: Dependencias,
  anterior?: EmAltaPorPais,
): Promise<EmAltaGerado> {
  const inicio = dep.agora().getTime()
  const passou = (ms: number) => dep.agora().getTime() - inicio >= ms
  const rankings = new Map<string, ItemDaApple[]>()
  const achados = new Map<string, AlbumEmAltaNoPais | null>()

  async function lerRankings() {
    for (const { codigo, nome } of PAISES) {
      if (rankings.has(codigo)) continue
      try {
        const feed = (await json(
          dep,
          `https://rss.marketingtools.apple.com/api/v2/${codigo}/music/most-played/${POR_PAIS}/albums.json`,
        )) as { feed?: { results?: ItemDaApple[] } }
        const itens = feed.feed?.results ?? []
        if (itens.length === 0) throw new Error('ranking vazio')
        rankings.set(codigo, itens)
        for (const item of itens) {
          const publicado = noAnterior(anterior, item)
          if (publicado) achados.set(chaveDe(item), publicado)
        }
      } catch (erro) {
        dep.avisar(`${nome}: ${(erro as Error).message}`)
      }
    }
  }

  async function procurarOsQueFaltam() {
    let falhas = 0
    for (const item of [...rankings.values()].flat()) {
      if (achados.has(chaveDe(item))) continue
      if (passou(PRAZO_MS)) return
      try {
        achados.set(chaveDe(item), await procurar(dep, item))
        falhas = 0
      } catch (erro) {
        dep.avisar((erro as Error).message)
        if (++falhas >= FALHAS_SEGUIDAS) {
          dep.avisar('o MusicBrainz não está respondendo')
          return
        }
      }
      await dep.esperar(1100)
    }
  }

  async function montar(): Promise<EmAltaGerado> {
    const semResposta = new Set<string>()
    let faltam = 0
    let geradoEm = dep.agora().toISOString()
    const paises: EmAltaPorPais['paises'] = []
    for (const { codigo, nome } of PAISES) {
      const antes = anterior?.paises.find((p) => p.codigo === codigo)
      const itens = rankings.get(codigo)
      const albuns: AlbumEmAltaNoPais[] = []
      let incompleto = !itens
      if (!itens) faltam++
      for (const [i, item] of (itens ?? []).entries()) {
        const achado = achados.get(chaveDe(item))
        if (achado) albuns.push({ ...achado, posicao: i + 1 })
        if (achado === undefined) {
          incompleto = true
          semResposta.add(chaveDe(item))
        }
      }
      // Uma lista de ontem vale mais que uma de hoje com um ou dois discos. A
      // data do arquivo passa a ser a dela, para não prometer o que não tem.
      if (
        anterior &&
        antes &&
        incompleto &&
        quantosArtistas(albuns) <
          Math.min(MINIMO_POR_PAIS, quantosArtistas(antes.albuns))
      ) {
        paises.push({
          codigo,
          nome,
          albuns: antes.albuns.map((a) => ({ ...a })),
        })
        geradoEm = anterior.geradoEm
      } else if (itens) paises.push({ codigo, nome, albuns })
    }
    await porGrupos(dep, paises)
    return { geradoEm, faltam: faltam + semResposta.size, paises }
  }

  let emAlta: EmAltaGerado | undefined
  for (let passada = 1; passada <= PASSADAS; passada++) {
    await lerRankings()
    await procurarOsQueFaltam()
    if (rankings.size > 0) {
      emAlta = await montar()
      // Sem nenhum álbum, o arquivo publicado (ou nenhum) vale mais.
      if (emAlta.paises.some((p) => p.albuns.length > 0))
        await dep.gravar(emAlta)
      if (emAlta.faltam === 0) break
    }
    if (passada === PASSADAS || passou(PRAZO_MS - PAUSA_MS)) break
    dep.avisar('voltando ao que faltou em alguns minutos')
    await dep.esperar(PAUSA_MS)
  }
  if (!emAlta) throw new Error('nenhum ranking respondeu')
  if (emAlta.paises.every((p) => p.albuns.length === 0))
    throw new Error('nenhum álbum foi achado')
  return emAlta
}
