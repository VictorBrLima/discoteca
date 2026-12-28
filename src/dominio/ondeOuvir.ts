// Onde ouvir (decisão 0064): os links do disco nos outros streamings, que o
// MusicBrainz já traz com as edições. A regra é a do Spotify: o link direto da
// edição exibida ou, na original, o do mesmo disco relançado. Nunca uma busca.

import type { RelacaoMB } from '../api/musicbrainz'
import type { EdicaoDoAlbum } from './edicoes'

interface Servico {
  nome: string
  /** O endereço limpo do álbum, ou null se o link não for de um. */
  album(url: URL): string | null
}

/** `url` se o domínio for este e o caminho casar; o grupo 1 é o id. */
function pelo(
  dominio: RegExp,
  caminho: RegExp,
  montar: (id: string, url: URL) => string,
): Servico['album'] {
  return (url) => {
    const id = dominio.test(url.hostname) && caminho.exec(url.pathname)?.[1]
    return id ? montar(id, url) : null
  }
}

/** Em ordem alfabética, a da tela: nenhum vem na frente por preferência. */
const SERVICOS: readonly Servico[] = [
  {
    nome: 'Amazon Music',
    album: pelo(
      /^music\.amazon\.(com|co|ca|de|es|fr|it|in)(\.[a-z]{2})?$/,
      /^\/albums\/([A-Z0-9]{10})\/?$/,
      (id, url) => `https://${url.hostname}/albums/${id}`,
    ),
  },
  {
    nome: 'Apple Music',
    album: pelo(
      /^(geo\.)?music\.apple\.com$/,
      /^(?:\/[a-z]{2})?\/album\/(?:[^/]+\/)?(?:id)?(\d+)\/?$/,
      // Sem o país no endereço, a Apple abre a loja de quem clica.
      (id) => `https://geo.music.apple.com/album/${id}`,
    ),
  },
  {
    nome: 'Bandcamp',
    album: pelo(
      /^[a-z0-9-]+\.bandcamp\.com$/,
      /^\/album\/([\w-]+)\/?$/,
      (id, url) => `https://${url.hostname}/album/${id}`,
    ),
  },
  {
    nome: 'Deezer',
    album: pelo(
      /^(www\.)?deezer\.com$/,
      /^(?:\/[a-z]{2})?\/album\/(\d+)\/?$/,
      (id) => `https://www.deezer.com/album/${id}`,
    ),
  },
  {
    nome: 'Qobuz',
    album: pelo(
      /^(www|open|play)\.qobuz\.com$/,
      /^(?:\/[a-z]{2}-[a-z]{2})?\/album\/(?:[^/]+\/)?([a-z0-9]+)\/?$/i,
      (id) => `https://open.qobuz.com/album/${id}`,
    ),
  },
  {
    nome: 'Tidal',
    album: pelo(
      /^((www|listen)\.)?tidal\.com$/,
      /^(?:\/browse)?\/album\/(\d+)\/?$/,
      (id) => `https://tidal.com/album/${id}`,
    ),
  },
  {
    nome: 'YouTube Music',
    album: (url) => {
      const lista = url.searchParams.get('list')
      // As listas OLAK5uy_ são os álbuns; outra pode ser de qualquer pessoa.
      return /^(www\.|music\.)?youtube\.com$/.test(url.hostname) &&
        url.pathname === '/playlist' &&
        lista &&
        /^OLAK5uy_[\w-]+$/.test(lista)
        ? `https://music.youtube.com/playlist?list=${lista}`
        : null
    },
  },
]

/** O que dá para ouvir; no Bandcamp, a página de compra também toca o disco. */
const TIPOS = new Set(['streaming', 'free streaming'])

function lerLink(relacao: RelacaoMB): { servico: string; url: string } | null {
  if (relacao.ended || !relacao.url) return null
  let url: URL
  try {
    url = new URL(relacao.url.resource)
  } catch {
    return null
  }
  if (!/^https?:$/.test(url.protocol)) return null
  if (!TIPOS.has(relacao.type) && !url.hostname.endsWith('.bandcamp.com'))
    return null
  for (const { nome, album } of SERVICOS) {
    const limpo = album(url)
    if (limpo) return { servico: nome, url: limpo }
  }
  return null
}

export interface LugarParaOuvir {
  servico: string
  url: string
  /** A edição do link, quando não é o disco que está na tela. */
  outraEdicao?: EdicaoDoAlbum
}

/** Os que têm botão no cabeçalho; os outros ficam em "Mais" (decisão 0086). */
const PRINCIPAIS = new Set([
  'Spotify',
  'Apple Music',
  'Deezer',
  'YouTube Music',
])

/** Os que aparecem direto e os que ficam atrás de "Mais". */
export function separarLugares(lugares: readonly LugarParaOuvir[]) {
  const principais = lugares.filter((l) => PRINCIPAIS.has(l.servico))
  // Sem nenhum dos quatro, não há o que esconder.
  if (principais.length === 0) return { principais: [...lugares], outros: [] }
  return {
    principais,
    outros: lugares.filter((l) => !PRINCIPAIS.has(l.servico)),
  }
}

interface DiscoNaTela {
  /** Todas as edições consideradas, em ordem de data. */
  edicoes: readonly EdicaoDoAlbum[]
  /** As edições da opção exibida. */
  exibidas: readonly string[]
  exibeAOriginal: boolean
}

/**
 * Os códigos de barras do disco na tela: os da edição exibida e, na original,
 * os do mesmo disco relançado. Outra edição fica de fora, porque a loja não
 * diz de qual código veio a resposta, e o aviso não teria o que dizer.
 */
export function codigosDeBarras(album: DiscoNaTela): string[] {
  const { edicoes, exibidas, exibeAOriginal } = album
  const codigos = edicoes
    .filter(
      (e) =>
        exibidas.includes(e.edicao.id) || (exibeAOriginal && e.marca === null),
    )
    .map((e) => e.edicao.barcode ?? '')
    .filter((codigo) => /^(?!0+$)\d{12,14}$/.test(codigo))
  return [...new Set(codigos)].slice(0, MAXIMO_DE_CODIGOS)
}

/** Um disco famoso tem dezenas de prensagens, e o endereço tem limite. */
const MAXIMO_DE_CODIGOS = 20

/** O Spotify primeiro; o que a loja da Apple achou entra no lugar dele. */
export function juntarLugares(
  spotify: LugarParaOuvir | null,
  outros: readonly LugarParaOuvir[],
  apple: string | null,
): LugarParaOuvir[] {
  const comApple =
    apple && !outros.some((l) => l.servico === 'Apple Music')
      ? [...outros, { servico: 'Apple Music', url: apple }].sort((a, b) =>
          a.servico.localeCompare(b.servico),
        )
      : outros
  return spotify ? [spotify, ...comApple] : [...comApple]
}

/**
 * Um link por serviço, em ordem alfabética, sem o Spotify, que tem as
 * regras dele (spotify.ts). Vale o da edição exibida; se ela for a original, também o do mesmo
 * disco relançado ou, sem ele, o da edição mais antiga que tiver, com aviso.
 */
export function ondeOuvir(album: DiscoNaTela): LugarParaOuvir[] {
  const { edicoes, exibidas, exibeAOriginal } = album
  const daExibida = edicoes.filter((e) => exibidas.includes(e.edicao.id))
  const outras = exibeAOriginal
    ? edicoes.filter((e) => !exibidas.includes(e.edicao.id))
    : []
  const lugares = new Map<string, LugarParaOuvir>()
  const juntar = (lista: readonly EdicaoDoAlbum[], comAviso: boolean) => {
    for (const edicao of lista)
      for (const relacao of edicao.edicao.relations ?? []) {
        const link = lerLink(relacao)
        if (link && !lugares.has(link.servico))
          lugares.set(link.servico, {
            ...link,
            ...(comAviso ? { outraEdicao: edicao } : {}),
          })
      }
  }
  juntar(daExibida, false)
  juntar(
    outras.filter((e) => e.marca === null),
    false,
  )
  juntar(
    outras.filter((e) => e.marca !== null),
    true,
  )
  return SERVICOS.flatMap(({ nome }) => lugares.get(nome) ?? [])
}
