// A Ficha do artista, na Visão geral (história 20, decisão 0017): origem,
// início, integrantes atuais e antigos, gêneros e os links que o MusicBrainz
// traz. Lê o artista com `inc=url-rels+artist-rels+genres+tags`.

/** Uma relação do artista no MusicBrainz, com outro artista ou com um link. */
export interface RelacaoDoArtistaMB {
  type: string
  direction?: string
  'target-type'?: string
  artist?: { id: string; name: string }
  url?: { resource: string }
  begin?: string | null
  end?: string | null
  ended?: boolean
}

export interface ContagemMB {
  name: string
  count: number
}

/** O que a regra lê do artista do MusicBrainz. */
export interface ArtistaComFichaMB {
  type?: string | null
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

const nomes = new Intl.Collator('pt-BR', { sensitivity: 'base' })

const ano = (data?: string | null) => (data ? Number(data.slice(0, 4)) : null)

/** Os mais votados primeiro; empate pelo nome. */
function maisVotados(lista: readonly ContagemMB[] = [], limite: number) {
  return [...lista]
    .sort((a, b) => b.count - a.count || nomes.compare(a.name, b.name))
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
  const ordem = [...porId.values()].sort(
    (a, b) =>
      (a.desde ?? -Infinity) - (b.desde ?? -Infinity) ||
      nomes.compare(a.nome, b.nome),
  )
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

function nomeDoLink(tipo: string, endereco: string): string | null {
  if (tipo === 'official homepage') return 'Site oficial'
  let host: string
  try {
    host = new URL(endereco).hostname
  } catch {
    return null
  }
  return SERVICOS.find(([dominio]) => dominio.test(host))?.[1] ?? null
}
