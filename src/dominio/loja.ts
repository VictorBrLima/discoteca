// Os discos da Apple, para quem não tem nenhum no MusicBrainz (decisão 0080).
// Aqui eles tomam a forma das respostas do MusicBrainz, com ids próprios, e o
// resto do app não precisa saber de onde vieram.

import type {
  EdicaoComFaixasMB,
  EdicaoMB,
  FaixaMB,
  GrupoDaDiscografiaMB,
  RelacaoMB,
} from '../api/musicbrainz'
import type { DiscoDoArtista } from './discografia'
import type { DiscoDaEdicao } from './faixas'
import { tituloSemEdicao } from './importacao'
import { normalizar } from './texto'

/** O que se lê de um item da resposta (`search` e `lookup`). */
export interface ItemDaLoja {
  wrapperType?: string
  kind?: string
  artistId?: number
  artistName?: string
  collectionId?: number
  collectionName?: string
  trackId?: number
  trackName?: string
  trackNumber?: number
  discNumber?: number
  trackTimeMillis?: number
  trackCount?: number
  releaseDate?: string
  artworkUrl100?: string
}

/** Um disco da loja, só com o que o app guarda. */
export interface DiscoDaLoja {
  numero: number
  titulo: string
  artistaNumero: number
  artista: string
  data?: string
  faixas: number
  capa?: string
}

/**
 * Os ids são UUID, que o servidor e o backup exigem, com o número da loja no
 * fim: dá para voltar dele ao disco sem guardar nada. O MusicBrainz não gera
 * este começo.
 */
const COMECO = 'a991e000-000'
const TIPOS = { disco: 1, edicao: 2, faixa: 3 } as const
type TipoDeId = keyof typeof TIPOS

/** O começo do id de todos os discos da loja, para consultar o banco. */
export const COMECO_DO_DISCO = `${COMECO}${TIPOS.disco}-`

export const idDaLoja = (tipo: TipoDeId, numero: number): string =>
  `${COMECO}${TIPOS[tipo]}-4000-8000-${String(numero).padStart(12, '0')}`

/** O número na loja; null se o id não é um destes. */
export function numeroNaLoja(tipo: TipoDeId, id: string): number | null {
  const comeco = `${COMECO}${TIPOS[tipo]}-4000-8000-`
  const numero = id.startsWith(comeco) ? id.slice(comeco.length) : ''
  return /^\d{12}$/.test(numero) ? Number(numero) : null
}

export const ehDaLoja = (albumId: string): boolean =>
  albumId.startsWith(COMECO_DO_DISCO)

/** Sem o país no endereço, a Apple abre a loja de quem clica. */
export const enderecoNaLoja = (tipo: 'album' | 'artist', numero: number) =>
  `https://geo.music.apple.com/${tipo}/${numero}`

/** Mais perfis com o mesmo nome do que isto são, quase sempre, outras pessoas. */
const MAXIMO_DE_PERFIS = 2

/** Os perfis da loja com o nome do artista; podem ser de outras pessoas. */
export function perfisDoArtista(
  nome: string,
  achados: readonly ItemDaLoja[],
): number[] {
  const alvo = normalizar(nome)
  return [
    ...new Set(
      achados.flatMap((a) =>
        alvo && a.artistId && normalizar(a.artistName ?? '') === alvo
          ? [a.artistId]
          : [],
      ),
    ),
  ]
}

/**
 * Dos perfis de mesmo nome, os que têm disco. A mesma pessoa às vezes tem
 * dois; com mais do que isso não dá para saber quem é quem, e nenhum vale.
 */
export function perfisQueValem(
  perfis: readonly number[],
  discos: readonly DiscoDaLoja[],
): number[] {
  const comDisco = perfis.filter((p) =>
    discos.some((d) => d.artistaNumero === p),
  )
  return comDisco.length <= MAXIMO_DE_PERFIS ? comDisco : []
}

/** Os perfis nos links do artista no MusicBrainz. */
export function perfisNosLinks(relacoes: readonly RelacaoMB[] = []): number[] {
  return [
    ...new Set(
      relacoes.flatMap(({ url, ended }) => {
        const id =
          !ended &&
          /^https?:\/\/(?:geo\.)?(?:music|itunes)\.apple\.com\/(?:[a-z]{2}\/)?artist\/(?:[^/?]+\/)?(?:id)?(\d+)/.exec(
            url?.resource ?? '',
          )?.[1]
        return id ? [Number(id)] : []
      }),
    ),
  ]
}

export function discosDaLoja(itens: readonly ItemDaLoja[]): DiscoDaLoja[] {
  return itens.flatMap((i) =>
    i.wrapperType === 'collection' &&
    i.collectionId &&
    i.collectionName &&
    i.artistId &&
    i.artistName
      ? [
          {
            numero: i.collectionId,
            titulo: i.collectionName,
            artistaNumero: i.artistId,
            artista: i.artistName,
            ...(i.releaseDate && { data: i.releaseDate.slice(0, 10) }),
            faixas: i.trackCount ?? 0,
            ...(i.artworkUrl100 && { capa: i.artworkUrl100 }),
          },
        ]
      : [],
  )
}

/** " - Single" e " - EP" no fim do nome dizem o tipo; o resto é álbum. */
const TIPO_NO_NOME = /\s+-\s+(Single|EP)$/

/** Os tipos secundários só saem do nome: a loja não os separa. */
const SECUNDARIOS: Array<[RegExp, string]> = [
  [/\bao vivo\b|\blive (at|in|from)\b|[([]live\b|\bunplugged\b/i, 'Live'],
  [
    /\bgreatest hits\b|\b(the )?best of\b|\bo melhor de\b|\bcolet[âa]nea\b/i,
    'Compilation',
  ],
  [/\btrilha sonora\b|\bsoundtrack\b/i, 'Soundtrack'],
  [/\bremix(es|ed)?\b/i, 'Remix'],
]

export function grupoDaLoja(disco: DiscoDaLoja): GrupoDaDiscografiaMB {
  const noNome = TIPO_NO_NOME.exec(disco.titulo)?.[1]
  return {
    id: idDaLoja('disco', disco.numero),
    title: disco.titulo.replace(TIPO_NO_NOME, ''),
    'primary-type': noNome ?? 'Album',
    'secondary-types': SECUNDARIOS.flatMap(([nome, tipo]) =>
      nome.test(disco.titulo) ? [tipo] : [],
    ),
    ...(disco.data && { 'first-release-date': disco.data }),
  }
}

const chaveDoTitulo = (titulo: string) =>
  normalizar(tituloSemEdicao(titulo)) || titulo.toLowerCase()

/** O nome na loja traz a edição: "OK Computer (Remastered)". */
export function mesmoTitulo(naLoja: string, aqui: string): boolean {
  const [a, b] = [
    chaveDoTitulo(naLoja.replace(TIPO_NO_NOME, '')),
    chaveDoTitulo(aqui),
  ]
  return a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `)
}

/**
 * Os discos dos perfis, um por título: na loja, o remaster, a edição especial
 * e a versão sem palavrões são discos à parte. Fica o mais antigo.
 */
export function discografiaDaLoja(
  discos: readonly DiscoDaLoja[],
  perfis: readonly number[],
): DiscoDaLoja[] {
  const porTitulo = new Map<string, DiscoDaLoja>()
  for (const disco of discos) {
    if (!perfis.includes(disco.artistaNumero)) continue
    const grupo = grupoDaLoja(disco)
    const chave = [
      grupo['primary-type'],
      ...(grupo['secondary-types'] ?? []),
      chaveDoTitulo(grupo.title),
    ].join('|')
    const atual = porTitulo.get(chave)
    if (!atual || (disco.data ?? '9') < (atual.data ?? '9'))
      porTitulo.set(chave, disco)
  }
  return [...porTitulo.values()]
}

/** A única edição que a loja conhece, com o link para ouvir nela. */
export function edicaoDaLoja(disco: DiscoDaLoja): EdicaoMB {
  const grupo = grupoDaLoja(disco)
  return {
    id: idDaLoja('edicao', disco.numero),
    title: grupo.title,
    status: 'Official',
    ...(disco.data && { date: disco.data }),
    'release-group': {
      id: grupo.id,
      'primary-type': grupo['primary-type'],
      'secondary-types': grupo['secondary-types'],
      ...(disco.data && { 'first-release-date': disco.data }),
    },
    media: [{ format: 'Digital Media', 'track-count': disco.faixas }],
    relations: [
      {
        type: 'streaming',
        url: { resource: enderecoNaLoja('album', disco.numero) },
      },
    ],
  }
}

export function faixasDaLoja(
  disco: DiscoDaLoja,
  itens: readonly ItemDaLoja[],
): EdicaoComFaixasMB {
  const porDisco = new Map<number, FaixaMB[]>()
  for (const i of itens) {
    // Os clipes vêm junto, e não são faixas do disco.
    if (i.kind !== 'song' || !i.trackId || !i.trackName) continue
    const id = idDaLoja('faixa', i.trackId)
    const doDisco = porDisco.get(i.discNumber ?? 1) ?? []
    const posicao = i.trackNumber ?? doDisco.length + 1
    doDisco.push({
      id,
      number: String(posicao),
      position: posicao,
      title: i.trackName,
      length: i.trackTimeMillis ?? null,
      recording: { id, title: i.trackName },
    })
    porDisco.set(i.discNumber ?? 1, doDisco)
  }
  const { id, title, date } = edicaoDaLoja(disco)
  return {
    id,
    title,
    ...(date && { date }),
    media: [...porDisco].map(([position, tracks]) => ({
      position,
      format: 'Digital Media',
      tracks,
    })),
  }
}

/** O endereço da capa no tamanho pedido: a loja o escreve no próprio nome. */
export const capaDaLoja = (capa: string, lado: number): string =>
  capa.replace(/\/\d+x\d+bb\.(\w+)$/, `/${lado}x${lado}bb.$1`)

/**
 * O disco da loja que já entrou no MusicBrainz, pelo título. Um single nunca
 * vira o álbum de mesmo nome, nem o contrário. Com mais de um, vale o de
 * estúdio; na dúvida, nenhum: as notas não podem parar no disco errado.
 */
export function discoQueEntrou(
  daLoja: { titulo: string; single: boolean },
  discos: readonly DiscoDoArtista[],
): DiscoDoArtista | null {
  const chave = chaveDoTitulo(daLoja.titulo)
  const iguais = discos.filter(
    (d) =>
      !ehDaLoja(d.id) &&
      (d.tipo === 'single') === daLoja.single &&
      chaveDoTitulo(d.titulo) === chave,
  )
  if (iguais.length === 1) return iguais[0]
  const deEstudio = iguais.filter((d) => d.tipo === 'estudio')
  return deEstudio.length === 1 ? deEstudio[0] : null
}

/** A mesma faixa em outra edição do disco, pelo título; null na dúvida. */
export function mesmaFaixa(
  titulo: string,
  discos: readonly DiscoDaEdicao[],
): { gravacaoId: string; posicao: string } | null {
  // "(feat. …)" nem sempre está nos dois lados.
  const chave = (t: string) =>
    normalizar(t.replace(/\s*[([](feat|part|com)\b[^)\]]*[)\]]/gi, '')) || t
  const iguais = discos.flatMap(({ disco, faixas }) =>
    faixas
      .filter((f) => chave(f.titulo) === chave(titulo))
      .map((f) => ({
        gravacaoId: f.gravacaoId,
        posicao: `${disco}.${f.posicao}`,
      })),
  )
  return iguais.length === 1 ? iguais[0] : null
}
