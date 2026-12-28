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

/** Falhas seguidas no MusicBrainz que encerram a geração. */
export const FALHAS_SEGUIDAS = 5

export interface Dependencias {
  obter: (url: string, init?: RequestInit) => Promise<Response>
  esperar: (ms: number) => Promise<void>
  agora: () => Date
  avisar: (mensagem: string) => void
}

async function json(
  { obter, esperar }: Dependencias,
  url: string,
  tentativas = 4,
): Promise<unknown> {
  for (let i = 0; i < tentativas; i++) {
    const r = await obter(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    if (r.ok) return r.json()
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
    }
  } catch (erro) {
    // Sem os grupos, a lista ainda separa por artista.
    dep.avisar((erro as Error).message)
  }
}

/** Lê os rankings e acha cada álbum no MusicBrainz, a 1 req/s. */
export async function gerarEmAlta(dep: Dependencias): Promise<EmAltaPorPais> {
  const achados = new Map<string, AlbumEmAltaNoPais | null>()
  let falhas = 0
  const paises: EmAltaPorPais['paises'] = []
  for (const { codigo, nome } of PAISES) {
    let itens: ItemDaApple[]
    try {
      const feed = (await json(
        dep,
        `https://rss.marketingtools.apple.com/api/v2/${codigo}/music/most-played/${POR_PAIS}/albums.json`,
      )) as { feed?: { results?: ItemDaApple[] } }
      itens = feed.feed?.results ?? []
    } catch (erro) {
      dep.avisar(`${nome}: ${(erro as Error).message}`)
      continue
    }
    const albuns: AlbumEmAltaNoPais[] = []
    for (const [i, item] of itens.entries()) {
      const chave = `${comparavel(item.name)}|${comparavel(item.artistName)}`
      if (!achados.has(chave)) {
        const titulo = limparTitulo(item.name)
        const consulta = `releasegroup:"${titulo.replace(/"/g, '')}" AND artist:"${primeiroArtista(item.artistName).replace(/"/g, '')}"`
        let grupo: GrupoDaBusca | undefined
        try {
          const busca = (await json(
            dep,
            `https://musicbrainz.org/ws/2/release-group?fmt=json&limit=10&query=${encodeURIComponent(consulta)}`,
          )) as { 'release-groups'?: GrupoDaBusca[] }
          grupo = escolherGrupo(
            busca['release-groups'] ?? [],
            item.name,
            item.artistName,
          )
          falhas = 0
        } catch (erro) {
          dep.avisar((erro as Error).message)
          // Fora do ar, o MusicBrainz não volta em minutos: melhor parar.
          if (++falhas >= FALHAS_SEGUIDAS)
            throw new Error('o MusicBrainz não está respondendo')
        }
        await dep.esperar(1100)
        const credito = grupo?.['artist-credit']?.[0]
        achados.set(
          chave,
          grupo && credito
            ? {
                posicao: 0,
                albumId: grupo.id,
                titulo: grupo.title,
                artista: credito.name,
                artistaId: credito.artist.id,
              }
            : null,
        )
      }
      const achado = achados.get(chave)
      if (achado) albuns.push({ ...achado, posicao: i + 1 })
    }
    paises.push({ codigo, nome, albuns })
  }
  if (paises.length === 0) throw new Error('nenhum ranking respondeu')
  await porGrupos(dep, paises)
  return { geradoEm: dep.agora().toISOString(), paises }
}
