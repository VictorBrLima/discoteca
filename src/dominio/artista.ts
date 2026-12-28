// A Ficha do artista, na Visão geral (história 20, decisão 0017): origem,
// início, integrantes atuais e antigos, gêneros e os links que o MusicBrainz
// traz. Lê o artista com `inc=url-rels+artist-rels+genres+tags`.

import type {
  ArtistaMB,
  ContagemMB,
  RelacaoDoArtistaMB,
} from '../api/musicbrainz'
import { compararNomes } from './texto'

export type { ContagemMB, RelacaoDoArtistaMB }

/** O que a regra lê do artista do MusicBrainz. */
export type ArtistaComFichaMB = Pick<
  ArtistaMB,
  'type' | 'area' | 'begin-area' | 'life-span' | 'genres' | 'tags' | 'relations'
>

export interface Integrante {
  id: string
  nome: string
  /** Ano de entrada; o MusicBrainz nem sempre tem. */
  desde: number | null
  /** Ano de saída, só para os antigos. */
  ate: number | null
}

export interface Ficha {
  /** Onde o artista começou (nasceu ou se formou); sem dado, a área. */
  origem: string | null
  /** Data de início (nascimento ou formação), como o MusicBrainz escreve. */
  inicio: string | null
  /** Data de fim (morte ou separação), quando houver. */
  fim: string | null
  integrantesAtuais: Integrante[]
  integrantesAntigos: Integrante[]
  /** Os grupos de que uma pessoa fez parte. */
  grupos: Array<{ id: string; nome: string }>
  /** Até 6, dos mais votados; sem gêneros, as tags. */
  generos: string[]
}

export interface LinkDoArtista {
  /** "Site oficial", "Instagram", "Spotify"… */
  nome: string
  url: string
}

const ano = (data?: string | null) => (data ? Number(data.slice(0, 4)) : null)

/** Os mais votados primeiro; empate pelo nome. */
function maisVotados(lista: readonly ContagemMB[] = [], limite: number) {
  return [...lista]
    .sort((a, b) => b.count - a.count || compararNomes(a.name, b.name))
    .slice(0, limite)
    .map((item) => item.name)
}

/**
 * Junta as relações de cada integrante (o MusicBrainz cria uma por período
 * e instrumento). É atual quem tem alguma relação em aberto; a entrada é a
 * mais antiga e a saída, a mais recente.
 */
function integrantes(relacoes: readonly RelacaoDoArtistaMB[]) {
  const porId = new Map<string, Integrante & { atual: boolean }>()
  for (const r of relacoes) {
    if (r.type !== 'member of band' || r.direction !== 'backward') continue
    if (!r.artist) continue
    const atual = !r.ended
    const desde = ano(r.begin)
    const ate = ano(r.end)
    const antes = porId.get(r.artist.id)
    if (!antes) {
      porId.set(r.artist.id, {
        id: r.artist.id,
        nome: r.artist.name,
        desde,
        ate,
        atual,
      })
      continue
    }
    antes.atual ||= atual
    if (desde !== null && (antes.desde === null || desde < antes.desde))
      antes.desde = desde
    if (ate !== null && (antes.ate === null || ate > antes.ate)) antes.ate = ate
  }
  // Sem ano de entrada primeiro (costumam ser os fundadores), depois pelo ano;
  // empate pelo nome.
  const ordem = [...porId.values()].sort((a, b) => {
    if (a.desde !== b.desde) {
      if (a.desde === null) return -1
      if (b.desde === null) return 1
      return a.desde - b.desde
    }
    return compararNomes(a.nome, b.nome)
  })
  const sem = ({ atual: _atual, ...resto }: Integrante & { atual: boolean }) =>
    resto
  return {
    atuais: ordem.filter((i) => i.atual).map((i) => ({ ...sem(i), ate: null })),
    antigos: ordem.filter((i) => !i.atual).map(sem),
  }
}

export function fichaDoArtista(artista: ArtistaComFichaMB): Ficha {
  const relacoes = artista.relations ?? []
  const { atuais, antigos } = integrantes(relacoes)
  const grupos = new Map<string, { id: string; nome: string }>()
  for (const r of relacoes)
    if (r.type === 'member of band' && r.direction === 'forward' && r.artist)
      grupos.set(r.artist.id, { id: r.artist.id, nome: r.artist.name })
  const vida = artista['life-span']
  return {
    origem: artista['begin-area']?.name ?? artista.area?.name ?? null,
    inicio: vida?.begin || null,
    fim: vida?.end || null,
    integrantesAtuais: atuais,
    integrantesAntigos: antigos,
    grupos: [...grupos.values()],
    generos: artista.genres?.length
      ? maisVotados(artista.genres, 6)
      : maisVotados(artista.tags, 6),
  }
}

/**
 * Um link por serviço conhecido, numa ordem fixa; relações encerradas e
 * serviços desconhecidos ou extintos ficam de fora.
 */
export function linksDoArtista(artista: ArtistaComFichaMB): LinkDoArtista[] {
  const achados = new Map<string, string>()
  for (const r of artista.relations ?? []) {
    if (r.ended || !r.url) continue
    const nome = nomeDoLink(r.type, r.url.resource)
    if (nome && !achados.has(nome)) achados.set(nome, r.url.resource)
  }
  return ORDEM_DOS_LINKS.flatMap((nome) => {
    const url = achados.get(nome)
    return url ? [{ nome, url }] : []
  })
}

const ORDEM_DOS_LINKS = [
  'Site oficial',
  'Spotify',
  'Instagram',
  'X',
  'TikTok',
  'Facebook',
  'YouTube',
  'Bandcamp',
  'SoundCloud',
] as const

/** Pelo domínio do endereço; o tipo da relação só decide o site oficial. */
const SERVICOS: Array<[RegExp, (typeof ORDEM_DOS_LINKS)[number]]> = [
  [/(^|\.)open\.spotify\.com$/, 'Spotify'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(twitter|x)\.com$/, 'X'],
  [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)facebook\.com$/, 'Facebook'],
  // Só o canal: o YouTube Music (music.youtube.com) é outro serviço.
  [/^(www\.)?youtube\.com$/, 'YouTube'],
  [/(^|\.)bandcamp\.com$/, 'Bandcamp'],
  [/(^|\.)soundcloud\.com$/, 'SoundCloud'],
]

/**
 * O nome do link, ou null para deixá-lo de fora. O endereço vem de edição
 * aberta no MusicBrainz e vai para um href: só http e https passam, também
 * no site oficial, para um "javascript:" nunca virar link.
 */
function nomeDoLink(tipo: string, endereco: string): string | null {
  let url: URL
  try {
    url = new URL(endereco)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (tipo === 'official homepage') return 'Site oficial'
  return SERVICOS.find(([dominio]) => dominio.test(url.hostname))?.[1] ?? null
}

/**
 * O código do artista no Wikidata ("Q44190"), pela relação do MusicBrainz;
 * é por ele que a Biografia acha o artigo da Wikipedia.
 */
export function wikidataDoArtista(
  artista: Pick<ArtistaComFichaMB, 'relations'>,
): string | null {
  for (const r of artista.relations ?? []) {
    if (r.type !== 'wikidata' || r.ended || !r.url) continue
    const codigo = /\/wiki\/(Q\d+)$/.exec(r.url.resource)?.[1]
    if (codigo) return codigo
  }
  return null
}

/** Pessoas nascem e morrem; bandas, orquestras e coros se formam e acabam. */
export const ehPessoa = (tipo?: string | null): boolean =>
  tipo === 'Person' || tipo === 'Character'
