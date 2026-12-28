// Consultas ao MusicBrainz. Os tipos trazem só os campos que o app usa;
// as regras sobre eles (edição original, reedição) ficam em src/dominio.

import { comDataCerta } from '../dominio/datasCorrigidas'
import { agruparMusicas, type MusicaDaBusca } from '../dominio/musicas'
import type { Cliente, Pedido, Resultado } from './cliente'

const BASE = 'https://musicbrainz.org/ws/2'

export interface RelacaoMB {
  type: string
  url?: { resource: string }
  /** O MusicBrainz marca assim um link que deixou de valer. */
  ended?: boolean
}

/** Um disco, fita ou arquivo de uma edição (`inc=media`). */
export interface MidiaMB {
  format?: string | null
  'track-count': number
}

export interface EdicaoMB {
  id: string
  title: string
  disambiguation?: string
  date?: string
  country?: string | null
  status?: string | null
  /** Vazio quando a edição não tem; ausente no que o servidor guardou antes. */
  barcode?: string | null
  'release-group'?: {
    id: string
    'primary-type'?: string | null
    'secondary-types'?: string[]
    'first-release-date'?: string
  }
  relations?: RelacaoMB[]
  media?: MidiaMB[]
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
  media: Array<{
    position: number
    format?: string | null
    /** Ausente quando o MusicBrainz não lista as faixas (um DVD, por exemplo). */
    tracks?: FaixaMB[]
  }>
  /** Os selos da edição e os créditos dela, para a ficha (decisão 0064). */
  'label-info'?: Array<{ label?: { id: string; name: string } | null }>
  relations?: RelacaoDoArtistaMB[]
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

/** Uma relação do artista: com um link ou com outro artista (integrante, grupo). */
export interface RelacaoDoArtistaMB extends RelacaoMB {
  direction?: string
  'target-type'?: string
  artist?: { id: string; name: string }
  begin?: string | null
  end?: string | null
  /** Instrumentos e marcas como "original" (integrante desde o começo). */
  attributes?: string[]
}

/** Gênero ou tag com o número de votos. */
export interface ContagemMB {
  name: string
  count: number
}

/** Um artista pelo MBID (`artist/<mbid>?inc=url-rels+artist-rels+genres+tags`). */
export interface ArtistaMB {
  id: string
  name: string
  country?: string | null
  type?: string | null
  disambiguation?: string
  area?: { name: string } | null
  'begin-area'?: { name: string } | null
  'life-span'?: {
    begin?: string | null
    end?: string | null
    ended?: boolean | null
  }
  genres?: ContagemMB[]
  tags?: ContagemMB[]
  relations?: RelacaoDoArtistaMB[]
}

/** Um álbum da discografia (`release-group?artist=`), com os tipos para o filtro. */
export interface GrupoDaDiscografiaMB {
  id: string
  title: string
  'first-release-date'?: string | null
  'primary-type'?: string | null
  'secondary-types'?: string[]
  disambiguation?: string | null
}

/** Um nome do crédito (`inc=artist-credits`): "Thom Yorke" + " feat. ". */
export interface CreditoMB {
  name: string
  joinphrase?: string
  artist: { id: string; name: string }
}

/** Um álbum da listagem por artista com o crédito completo (Fase 4). */
export interface GrupoComCreditoMB extends GrupoDaDiscografiaMB {
  'artist-credit': CreditoMB[]
}

interface PaginaDeParticipacoes {
  'release-group-count': number
  'release-groups': GrupoComCreditoMB[]
}

interface PaginaDaDiscografia {
  'release-group-count': number
  'release-groups': GrupoDaDiscografiaMB[]
}

/** A discografia lida e quantos álbuns o MusicBrainz tem ao todo. */
export interface DiscografiaMB {
  grupos: GrupoDaDiscografiaMB[]
  /** Pode passar de `grupos.length`: a leitura para em LIMITE_DA_DISCOGRAFIA. */
  total: number
  /** Os discos vieram da Apple (decisão 0080): a página do artista lá. */
  daLoja?: string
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

/** Uma edição da busca por país e data (`release?query=country:…`). */
interface PaginaDeEdicoesDaBusca {
  count?: number
  releases?: Array<{
    score: number
    date?: string
    'artist-credit'?: AlbumDaBuscaMB['artist-credit']
    'release-group'?: {
      id: string
      title: string
      'primary-type'?: string | null
      'secondary-types'?: string[]
    }
  }>
}

/** Um álbum pelo MBID, com o que a ficha e a crítica usam (decisão 0064). */
export type AlbumMB = Omit<AlbumDaBuscaMB, 'score'> & {
  disambiguation?: string
  genres?: ContagemMB[]
  tags?: ContagemMB[]
  /** Os links do álbum: as resenhas, entre eles. */
  relations?: RelacaoMB[]
}

/** Uma gravação da busca (`recording?query=`), com as edições em que saiu. */
export interface GravacaoDaBuscaMB {
  id: string
  title: string
  disambiguation?: string
  video?: boolean | null
  'artist-credit'?: Array<{
    name: string
    joinphrase?: string
    artist: { id: string; name: string }
  }>
  /** Só na busca por ISRC (Fase 10). */
  isrcs?: string[]
  releases?: Array<{
    id: string
    title: string
    date?: string
    status?: string | null
    'artist-credit'?: Array<{
      name: string
      joinphrase?: string
      artist?: { id: string }
    }>
    'release-group'?: {
      id: string
      title?: string
      'primary-type'?: string | null
      'secondary-types'?: string[]
    }
    /** O disco da edição com a faixa desta gravação (a busca manda só ela). */
    media?: Array<{
      position: number
      'track-offset'?: number
      track?: Array<{ title: string }>
    }>
  }>
}

/** Um ISRC válido: país, dono, ano e número (ISO 3901). */
export const ISRC = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/

/** Só o que `gravacoesDoIsrc` guarda: a resposta inteira passa de 100 KB. */
function resumirGravacoesDoIsrc(
  resposta: unknown,
  isrc: string,
): GravacaoDaBuscaMB[] {
  const gravacoes =
    (resposta as { recordings?: GravacaoDaBuscaMB[] }).recordings ?? []
  return gravacoes
    .filter((g) => g.isrcs?.includes(isrc))
    .map((g) => ({
      id: g.id,
      title: g.title,
      ...(g.disambiguation && { disambiguation: g.disambiguation }),
      ...(g.video && { video: g.video }),
      'artist-credit': g['artist-credit'],
      isrcs: [isrc],
      releases: (g.releases ?? []).map((r) => ({
        id: r.id,
        title: r.title,
        ...(r.date && { date: r.date }),
        status: r.status ?? null,
        'artist-credit': r['artist-credit']?.map((c) => ({
          name: c.name,
          ...(c.joinphrase && { joinphrase: c.joinphrase }),
          ...(c.artist && { artist: { id: c.artist.id } }),
        })),
        ...(r['release-group'] && {
          'release-group': {
            id: r['release-group'].id,
            title: r['release-group'].title,
            'primary-type': r['release-group']['primary-type'] ?? null,
            'secondary-types': r['release-group']['secondary-types'] ?? [],
          },
        }),
        media: (r.media ?? []).map((m) => ({
          position: m.position,
          'track-offset': m['track-offset'] ?? 0,
          track: (m.track ?? []).slice(0, 1).map((t) => ({ title: t.title })),
        })),
      })),
    }))
}

interface PaginaDeAlbuns {
  count?: number
  'release-groups'?: AlbumDaBuscaMB[]
}

export type Opcoes = Pick<Pedido, 'prioridade' | 'signal'>

export type OpcoesDaDiscografia = Opcoes & {
  /** O artista, se a tela já o pede: evita um pedido repetido. */
  artista?: () => Promise<ArtistaMB>
}

/** Resultados por busca (fase-1.md, Busca, "Camada MusicBrainz"). */
const LIMITE_DA_BUSCA = 25

/**
 * Gravações por busca: o máximo da API. A original de uma música famosa vem
 * no meio de dezenas de covers com o mesmo título e a mesma nota.
 */
const LIMITE_DE_GRAVACOES = 100
/** O máximo da busca do MusicBrainz: os lançamentos filtram depois (F1-16). */
const LIMITE_DOS_LANCAMENTOS = 100
/** Quantas páginas de edições os lançamentos de um país juntam. */
const PAGINAS_DO_PAIS = 3
/** Sem isto, as gravações piratas ao vivo tomam todas as vagas. */
const SO_OFICIAIS = '+status:official -comment:live'
/**
 * Só somam na nota: o que saiu em single e em vários países é, quase sempre,
 * a gravação original e não um cover (medido na decisão 0031).
 */
const SINAIS_DE_FAMA = [
  'primarytype:single',
  ...['US', 'GB', 'DE', 'JP', 'FR', 'AU', 'BR'].map((p) => `country:${p}`),
].join(' ')
/** Além disto, o texto não é "música e artista". */
const TERMOS_COM_ARTISTA = 8

/**
 * A busca de músicas: o texto no título, ou uma parte no título e o resto no
 * artista ("creep tlc", "hurt johnny cash").
 */
export function consultaDeMusicas(texto: string): string {
  const termos = termoDaBusca(texto).split(/\s+/)
  // Todas as palavras; a última pode estar pela metade.
  const ultima = termos.at(-1)!
  const titulo = [
    ...termos.slice(0, -1).map((termo) => `+${termo}`),
    `+(${ultima} OR ${ultima}*)`,
  ]
  const partes = [`recording:(${titulo.join(' ')})`]
  if (termos.length <= TERMOS_COM_ARTISTA)
    for (let i = 1; i < termos.length; i++)
      partes.push(
        `(recording:"${termos.slice(0, i).join(' ')}" AND artist:"${termos.slice(i).join(' ')}")`,
      )
  return `+(${partes.join(' OR ')}) ${SO_OFICIAIS} ${SINAIS_DE_FAMA}`
}

/**
 * Até quantos álbuns a discografia lê: 6 páginas de 100, 6 segundos na fila
 * de 1 req/s na primeira visita. Cobre quase todo artista; quem passa disso
 * (orquestras, selos) mostra os 600 primeiros e o total.
 */
export const LIMITE_DA_DISCOGRAFIA = 600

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

/** Sem as edições e as etiquetas, que pesam mais do que o resto. */
const resumirGrupo = (grupo: AlbumDaBuscaMB): AlbumDaBuscaMB => ({
  id: grupo.id,
  title: grupo.title,
  score: grupo.score,
  'primary-type': grupo['primary-type'],
  'secondary-types': grupo['secondary-types'],
  'first-release-date': grupo['first-release-date'],
  'artist-credit': grupo['artist-credit']?.map(
    ({ name, joinphrase, artist }) => ({
      name,
      joinphrase,
      artist: { id: artist.id, name: artist.name },
    }),
  ),
})

/** Um disco para `albunsPorNome`. */
export interface DiscoPorNome {
  titulo: string
  /** O nome do artista em cada escrita. */
  artistas: readonly string[]
  /** Só os lançados do primeiro ao último destes anos. */
  anos?: readonly number[]
}

/** O título e o artista como frases; o artista em qualquer das escritas. */
function consultaDoDisco({ titulo, artistas, anos }: DiscoPorNome): string {
  const nomes = artistas.map((nome) => `artist:"${termoDaBusca(nome)}"`)
  const periodo = anos
    ? ` AND firstreleasedate:[${anos[0]} TO ${anos[1]}-12-31]`
    : ''
  return `(releasegroup:"${termoDaBusca(titulo)}" AND (${nomes.join(' OR ')})${periodo})`
}

function endereco(caminho: string, parametros: Record<string, string>): string {
  const url = new URL(`${BASE}/${caminho}`)
  for (const [nome, valor] of Object.entries(parametros))
    url.searchParams.set(nome, valor)
  url.searchParams.set('fmt', 'json')
  return url.toString()
}

/** O álbum com a nota do público (`release-group/<id>?inc=ratings`). */
interface AlbumComNotaMB {
  rating?: { value: number | null; 'votes-count': number }
}

export interface NotaDoPublico {
  nota: number
  votos: number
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
          pacote: { tipo: 'album', id: releaseGroup },
          url: endereco('release', {
            'release-group': releaseGroup,
            inc: 'url-rels release-groups media',
            limit: '100',
            offset: String(offset),
          }),
        })
        todas.push(
          ...pagina.dado.releases.map((e) => {
            const grupo = e['release-group']
            return grupo ? { ...e, 'release-group': comDataCerta(grupo) } : e
          }),
        )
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
     * Uma busca nova tira da fila a que ainda esperava; as de outro tipo
     * ficam, porque a página de resultados pede as três (decisão 0102).
     */
    async buscarArtistas(
      texto: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<ArtistaDaBuscaMB[]>> {
      const r = await cliente.obter<PaginaDeArtistas>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'busca',
        grupo: 'busca-artistas',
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
        grupo: 'busca-albuns',
        url: endereco('release-group', {
          query: `(${termoDaBusca(texto)}) AND primarytype:album`,
          limit: String(LIMITE_DA_BUSCA),
        }),
      })
      return {
        ...r,
        dado: (r.dado['release-groups'] ?? []).map(comDataCerta),
      }
    },

    /**
     * Lançamentos de qualquer tipo pelo título e pelo artista, vários discos
     * num pedido só (decisão 0066). `completo` é false quando há mais do que
     * veio: um disco que faltou se procura sozinho.
     */
    async albunsPorNome(
      discos: readonly DiscoPorNome[],
      opcoes: Opcoes = {},
    ): Promise<{ grupos: AlbumDaBuscaMB[]; completo: boolean }> {
      const r = await cliente.obter<PaginaDeAlbuns>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'busca',
        url: endereco('release-group', {
          query: discos.map(consultaDoDisco).join(' OR '),
          limit: '100',
        }),
        resumir: (resposta) => {
          const { count, 'release-groups': grupos = [] } =
            resposta as PaginaDeAlbuns
          return { count, 'release-groups': grupos.map(resumirGrupo) }
        },
      })
      const grupos = (r.dado['release-groups'] ?? []).map(comDataCerta)
      return { grupos, completo: (r.dado.count ?? 0) <= grupos.length }
    },

    /**
     * Os álbuns que os artistas lançaram entre `desde` e `ate` (AAAA-MM-DD),
     * o mais novo primeiro, sem ao vivo, coletâneas e remixes (F1-16).
     */
    async lancamentosDosArtistas(
      artistas: readonly string[],
      desde: string,
      ate: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<AlbumDaBuscaMB[]>> {
      return cliente.obter<AlbumDaBuscaMB[]>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'novidades',
        url: endereco('release-group', {
          query: `arid:(${artistas.join(' OR ')}) AND primarytype:album AND firstreleasedate:[${desde} TO ${ate}]`,
          // Ao vivo e coletâneas também são Album: o limite alto deixa espaço
          // para o filtro abaixo não esvaziar a lista.
          limit: String(LIMITE_DOS_LANCAMENTOS),
        }),
        resumir: (resposta) =>
          ((resposta as PaginaDeAlbuns)['release-groups'] ?? [])
            .filter((a) => !a['secondary-types']?.length)
            .sort((a, b) =>
              (b['first-release-date'] ?? '').localeCompare(
                a['first-release-date'] ?? '',
              ),
            ),
      })
    },

    /**
     * Os álbuns com edição no país entre `desde` e `ate` (Fase 6), um por
     * release group, sem ao vivo, coletâneas e remixes, na ordem das datas:
     * o mais novo primeiro, ou o mais próximo primeiro no Por vir.
     */
    async lancamentosNoPais(
      pais: string,
      desde: string,
      ate: string,
      opcoes: Opcoes & { porVir?: boolean } = {},
    ): Promise<Resultado<AlbumDaBuscaMB[]>> {
      const { porVir = false, ...resto } = opcoes
      // A busca devolve até 100 edições por vez, na ordem da relevância, e
      // não pela data: junta algumas páginas antes de ordenar.
      const paginas: Resultado<{ total: number; albuns: AlbumDaBuscaMB[] }>[] =
        []
      for (
        let offset = 0;
        paginas.length < PAGINAS_DO_PAIS &&
        (paginas.length === 0 || offset < paginas[0].dado.total);
        offset += LIMITE_DOS_LANCAMENTOS
      )
        paginas.push(
          await cliente.obter({
            ...resto,
            fonte: 'MusicBrainz',
            tipo: 'novidades',
            url: endereco('release', {
              query: `country:${pais} AND date:[${desde} TO ${ate}] AND primarytype:album AND status:official`,
              limit: String(LIMITE_DOS_LANCAMENTOS),
              offset: String(offset),
            }),
            resumir: (resposta) => {
              const pagina = resposta as PaginaDeEdicoesDaBusca
              return {
                total: pagina.count ?? 0,
                albuns: (pagina.releases ?? []).flatMap((r) => {
                  const g = r['release-group']
                  return !g || g['secondary-types']?.length
                    ? []
                    : [
                        {
                          id: g.id,
                          title: g.title,
                          score: r.score,
                          'primary-type': g['primary-type'],
                          'first-release-date': r.date,
                          'artist-credit': r['artist-credit'],
                        },
                      ]
                }),
              }
            },
          }),
        )
      const vistos = new Set<string>()
      const albuns = paginas
        .flatMap((p) => p.dado.albuns)
        .filter((a) => !vistos.has(a.id) && vistos.add(a.id))
        .sort((a, b) => {
          const ordem = (a['first-release-date'] ?? '').localeCompare(
            b['first-release-date'] ?? '',
          )
          return porVir ? ordem : -ordem
        })
      return {
        dado: albuns,
        vencido: paginas.some((p) => p.vencido),
        erro: paginas.find((p) => p.erro)?.erro,
      }
    },

    /**
     * Músicas pelo texto digitado, já reunidas (decisão 0031): a resposta tem
     * uns 400 KB, e só as músicas vão para o cache.
     */
    buscarMusicas(
      texto: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<MusicaDaBusca[]>> {
      return cliente.obter({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'busca',
        grupo: 'busca-musicas',
        url: endereco('recording', {
          query: consultaDeMusicas(texto),
          limit: String(LIMITE_DE_GRAVACOES),
        }),
        resumir: (resposta) =>
          agruparMusicas(
            (resposta as { recordings?: GravacaoDaBuscaMB[] }).recordings ?? [],
          ),
      })
    },

    /**
     * O artista pelo MBID, com os links (Wikidata, site, streaming), as
     * relações com outros artistas (integrantes, grupos), gêneros e tags.
     */
    artista(mbid: string, opcoes: Opcoes = {}): Promise<Resultado<ArtistaMB>> {
      return cliente.obter<ArtistaMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'artista',
        pacote: { tipo: 'artista', id: mbid },
        url: endereco(`artist/${mbid}`, {
          inc: 'url-rels artist-rels genres tags',
        }),
      })
    },

    /**
     * Os álbuns (release groups) do artista, de 100 em 100, até
     * LIMITE_DA_DISCOGRAFIA. Como no site do MusicBrainz, ficam de fora os que
     * só têm edição pirata, promocional ou pseudo (decisão 0023). A ordem de
     * lançamento fica com o domínio.
     */
    async discografia(
      mbid: string,
      opcoes: OpcoesDaDiscografia = {},
    ): Promise<Resultado<DiscografiaMB>> {
      const grupos: GrupoDaDiscografiaMB[] = []
      let total = 0
      let vencido = false
      let erro: Resultado<DiscografiaMB>['erro']

      while (grupos.length < LIMITE_DA_DISCOGRAFIA) {
        const pagina = await cliente.obter<PaginaDaDiscografia>({
          ...opcoes,
          fonte: 'MusicBrainz',
          tipo: 'discografia',
          pacote: { tipo: 'artista', id: mbid },
          url: endereco('release-group', {
            artist: mbid,
            'release-group-status': 'website-default',
            limit: '100',
            offset: String(grupos.length),
          }),
        })
        const lidos = pagina.dado['release-groups']
        grupos.push(...lidos.map(comDataCerta))
        total = pagina.dado['release-group-count']
        vencido ||= pagina.vencido
        erro ??= pagina.erro
        if (lidos.length === 0 || grupos.length >= total) break
      }

      const dado = { grupos: grupos.slice(0, LIMITE_DA_DISCOGRAFIA), total }
      return erro ? { dado, vencido, erro } : { dado, vencido }
    },

    /** O álbum (release group) pelo MBID: crédito, gêneros, tags e links. */
    async album(id: string, opcoes: Opcoes = {}): Promise<Resultado<AlbumMB>> {
      const r = await cliente.obter<AlbumMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        // Dado do álbum, como as edições: 30 dias (fase-1.md, cache).
        tipo: 'edicoes',
        pacote: { tipo: 'album', id },
        url: endereco(`release-group/${id}`, {
          inc: 'artist-credits genres tags url-rels',
        }),
      })
      return { ...r, dado: comDataCerta(r.dado) }
    },

    /**
     * A nota do público (0 a 5) e quantos votaram; null sem votos. É um pedido
     * à parte do álbum, feito só com a crítica liberada (decisão 0027).
     */
    async notaDoPublico(
      id: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<NotaDoPublico | null>> {
      const r = await cliente.obter<AlbumComNotaMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'edicoes',
        url: endereco(`release-group/${id}`, { inc: 'ratings' }),
      })
      const { value, 'votes-count': votos } = r.dado.rating ?? {}
      return {
        ...r,
        dado:
          typeof value === 'number' && votos ? { nota: value, votos } : null,
      }
    },

    /**
     * Todos os álbuns em que o artista aparece no crédito, em qualquer
     * posição, com o crédito completo (Fase 4, Participações). Lê até
     * LIMITE_DA_DISCOGRAFIA, em páginas de 100, como a discografia.
     */
    async participacoes(
      mbid: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<GrupoComCreditoMB[]>> {
      const grupos: GrupoComCreditoMB[] = []
      let vencido = false
      let erro: Resultado<GrupoComCreditoMB[]>['erro']
      while (grupos.length < LIMITE_DA_DISCOGRAFIA) {
        const pagina = await cliente.obter<PaginaDeParticipacoes>({
          ...opcoes,
          fonte: 'MusicBrainz',
          tipo: 'discografia',
          url: endereco('release-group', {
            artist: mbid,
            inc: 'artist-credits',
            limit: '100',
            offset: String(grupos.length),
          }),
        })
        const lidos = pagina.dado['release-groups'] ?? []
        grupos.push(...lidos.map(comDataCerta))
        vencido ||= pagina.vencido
        erro ??= pagina.erro
        if (
          lidos.length === 0 ||
          grupos.length >= pagina.dado['release-group-count']
        )
          break
      }
      const dado = grupos.slice(0, LIMITE_DA_DISCOGRAFIA)
      return erro ? { dado, vencido, erro } : { dado, vencido }
    },

    /**
     * As faixas de uma edição, com os selos e os créditos dela; só da edição
     * exibida, nunca de todas.
     */
    faixas(
      edicao: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<EdicaoComFaixasMB>> {
      return cliente.obter<EdicaoComFaixasMB>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'faixas',
        url: endereco(`release/${edicao}`, {
          inc: 'recordings labels artist-rels',
        }),
      })
    },

    /**
     * Os ISRC da gravação (Fase 10): o último recurso para achar a faixa no
     * Spotify quando o disco não tem link.
     */
    async isrcs(
      gravacao: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<string[]>> {
      return cliente.obter<string[]>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'faixas',
        url: endereco(`recording/${gravacao}`, { inc: 'isrcs' }),
        resumir: (resposta) =>
          ((resposta as { isrcs?: unknown[] }).isrcs ?? []).filter(
            (i): i is string => typeof i === 'string' && ISRC.test(i),
          ),
      })
    },

    /**
     * As gravações com este ISRC, com as edições em que saíram e a posição
     * da faixa em cada uma (Fase 10, Trazer as Curtidas). A busca, e não o
     * `isrc/<código>`, porque só ela traz o disco de cada edição.
     */
    async gravacoesDoIsrc(
      isrc: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<GravacaoDaBuscaMB[]>> {
      if (!ISRC.test(isrc)) return { dado: [], vencido: false }
      return cliente.obter<GravacaoDaBuscaMB[]>({
        ...opcoes,
        fonte: 'MusicBrainz',
        tipo: 'faixas',
        url: endereco('recording', { query: `isrc:${isrc}`, limit: '25' }),
        resumir: (resposta) => resumirGravacoesDoIsrc(resposta, isrc),
      })
    },
  }
}

export type MusicBrainz = ReturnType<typeof criarMusicBrainz>
