// Consultas ao MusicBrainz. Os tipos trazem só os campos que o app usa;
// as regras sobre eles (edição original, reedição) ficam em src/dominio.

import type { Cliente, Pedido, Resultado } from './cliente'

const BASE = 'https://musicbrainz.org/ws/2'

export interface RelacaoMB {
  type: string
  url?: { resource: string }
}

export interface EdicaoMB {
  id: string
  title: string
  disambiguation?: string
  date?: string
  country?: string | null
  status?: string | null
  'release-group'?: {
    id: string
    'primary-type'?: string | null
    'secondary-types'?: string[]
    'first-release-date'?: string
  }
  relations?: RelacaoMB[]
}

interface PaginaDeEdicoes {
  'release-count': number
  releases: EdicaoMB[]
}

export interface FaixaMB {
  id: string
  number: string
  position: number
  title: string
  /** Duração em milissegundos. */
  length: number | null
  recording: { id: string; title: string }
}

export interface EdicaoComFaixasMB {
  id: string
  title: string
  date?: string
  media: Array<{ position: number; format?: string | null; tracks: FaixaMB[] }>
}

/** Um artista da busca (`artist?query=`), com os campos da linha de resultado. */
export interface ArtistaDaBuscaMB {
  id: string
  name: string
  /** Relevância de 0 a 100; a resposta já vem ordenada por ela. */
  score: number
  country?: string | null
  type?: string | null
  disambiguation?: string
}

interface PaginaDeArtistas {
  artists?: ArtistaDaBuscaMB[]
}

/** Um artista pelo MBID (`artist/<mbid>?inc=url-rels`). */
export interface ArtistaMB {
  id: string
  name: string
  country?: string | null
  type?: string | null
  disambiguation?: string
  relations?: RelacaoMB[]
}

/** Um álbum da busca (`release-group?query=`), com os tipos para o filtro de discos originais. */
export interface AlbumDaBuscaMB {
  id: string
  title: string
  score: number
  'primary-type'?: string | null
  'secondary-types'?: string[]
  'first-release-date'?: string
  'artist-credit'?: Array<{
    name: string
    joinphrase?: string
    artist: { id: string; name: string }
  }>
}

/** Um álbum pelo MBID (`release-group/<id>?inc=artist-credits`). */
export type AlbumMB = Omit<AlbumDaBuscaMB, 'score'> & {
  disambiguation?: string
}

interface PaginaDeAlbuns {
  'release-groups'?: AlbumDaBuscaMB[]
}

export type Opcoes = Pick<Pedido, 'prioridade' | 'signal'>

/** Resultados por busca (fase-1.md, Busca, "Camada MusicBrainz"). */
const LIMITE_DA_BUSCA = 25

/** Caracteres da sintaxe Lucene da busca do MusicBrainz. */
const SINTAXE_DA_BUSCA = /[+\-&|!(){}[\]^"~*?:\\/]/g

/**
 * O texto digitado como termo da busca: em minúsculas, para "AND" e "OR" não
 * virarem operadores, e com a sintaxe escapada, para "AC/DC" não dar erro.
 */
export function termoDaBusca(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .replace(SINTAXE_DA_BUSCA, (caractere) => `\\${caractere}`)
}

function endereco(caminho: string, parametros: Record<string, string>): string {
  const url = new URL(`${BASE}/${caminho}`)
  for (const [nome, valor] of Object.entries(parametros))
    url.searchParams.set(nome, valor)
  url.searchParams.set('fmt', 'json')
  return url.toString()
}

export function criarMusicBrainz(cliente: Cliente) {
  return {
    /**
     * Todas as edições de um álbum (release group), com links e tipo, numa
     * consulta paginada (decisão 0006) em vez de uma por edição. Se alguma
     * página veio vencida do cache, o resultado inteiro avisa.
     */
    async edicoes(
      releaseGroup: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<EdicaoMB[]>> {
      const todas: EdicaoMB[] = []
      let vencido = false
      let erro: Resultado<EdicaoMB[]>['erro']

      for (let offset = 0; ;) {
        const pagina = await cliente.obter<PaginaDeEdicoes>({
          ...opcoes,
          fonte: 'MusicBrainz',
          tipo: 'edicoes',
          url: endereco('release', {
            'release-group': releaseGroup,
            inc: 'url-rels release-groups',
            limit: '100',
            offset: String(offset),
          }),
        })
        todas.push(...pagina.dado.releases)
        vencido ||= pagina.vencido
        erro ??= pagina.erro
        offset += pagina.dado.releases.length
        if (
          pagina.dado.releases.length === 0 ||
          offset >= pagina.dado['release-count']
        )
          break
      }

      return erro ? { dado: todas, vencido, erro } : { dado: todas, vencido }
    },

    /**
     * Artistas pelo texto digitado, na ordem de relevância do MusicBrainz.
     * Uma busca nova tira da fila a que ainda esperava (grupo `'busca'`).
     */
    async buscarArtistas(
      texto: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<ArtistaDaBuscaMB[]>> {
      const r = await cliente.obter<PaginaDeArtistas>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'busca',
        grupo: 'busca',
        url: endereco('artist', {
          query: termoDaBusca(texto),
          limit: String(LIMITE_DA_BUSCA),
        }),
      })
      return { ...r, dado: r.dado.artists ?? [] }
    },

    /**
     * Álbuns pelo texto digitado, só os de tipo primário Album, na ordem de
     * relevância. Ao vivo, coletâneas e remixes também são Album: o filtro de
     * discos originais (tipoDeLancamento) fica com quem monta os resultados.
     */
    async buscarAlbuns(
      texto: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<AlbumDaBuscaMB[]>> {
      const r = await cliente.obter<PaginaDeAlbuns>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'busca',
        grupo: 'busca',
        url: endereco('release-group', {
          query: `(${termoDaBusca(texto)}) AND primarytype:album`,
          limit: String(LIMITE_DA_BUSCA),
        }),
      })
      return { ...r, dado: r.dado['release-groups'] ?? [] }
    },

    /** O artista pelo MBID, com os links (Wikidata, site, streaming). */
    artista(mbid: string, opcoes: Opcoes = {}): Promise<Resultado<ArtistaMB>> {
      return cliente.obter<ArtistaMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'artista',
        url: endereco(`artist/${mbid}`, { inc: 'url-rels' }),
      })
    },

    /** O álbum (release group) pelo MBID, com o crédito dos artistas. */
    album(id: string, opcoes: Opcoes = {}): Promise<Resultado<AlbumMB>> {
      return cliente.obter<AlbumMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        // Dado do álbum, como as edições: 30 dias (fase-1.md, cache).
        tipo: 'edicoes',
        url: endereco(`release-group/${id}`, { inc: 'artist-credits' }),
      })
    },

    /** As faixas de uma edição; só da edição exibida, nunca de todas. */
    faixas(
      edicao: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<EdicaoComFaixasMB>> {
      return cliente.obter<EdicaoComFaixasMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'faixas',
        url: endereco(`release/${edicao}`, { inc: 'recordings' }),
      })
    },
  }
}

export type MusicBrainz = ReturnType<typeof criarMusicBrainz>
