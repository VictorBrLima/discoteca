// As músicas da busca (F1-15, decisão 0031): qual gravação representa a
// música, de que álbum ela vem, o que fica escondido e a ordem. Funções
// puras, usadas pelo app e pelo script do índice.

import type { GravacaoDaBuscaMB } from '../api/musicbrainz'
import { casar, casarComArtista, type Consulta } from './busca.ts'
import { normalizar } from './texto.ts'
import { tipoDeLancamento, type TipoDeLancamento } from './tipos.ts'

/** Uma música: uma linha da aba Músicas, no app e no índice. */
export interface Musica {
  /** A gravação que abre destacada no álbum. */
  mbid: string
  nome: string
  nomeSemAcentos: string
  /** O crédito como o MusicBrainz escreve ("Queen & David Bowie"). */
  artista: string
  /** MBID do primeiro artista do crédito. */
  artistaMbid: string
  /** O álbum de origem: o título e o MBID do release group. */
  album: string
  albumMbid: string
  /** A edição mais antiga desse álbum com a gravação. */
  edicaoMbid: string
  /** Regravação do próprio artista ("Taylor's Version"): vem depois. */
  regravacao?: true
}

/** Uma música da busca, com todas as gravações que ela reuniu. */
export interface MusicaDaBusca extends Musica {
  gravacoes: string[]
}

type Versao = 'original' | 'regravacao' | 'escondida'

const REGRAVACAO =
  /\b(taylor[’']s version|re-?record(ed|ing)|regrava(da|do|ção))\b/i
/** O que a história 12 esconde, e as outras versões que não são a original. */
const OUTRA_VERSAO =
  /\b(live|ao vivo|en vivo|en directo|remix(ed)?|rmx|demo|instrumental|karaoke|acoustic|acústic[ao]|sessions?|rehearsal|outtake|take \d+|alternat(e|ive)|early version|a ?cappella|commentary|stripped|cover|tribute|sped up|slowed|music video|(?<!original |album |stereo |mono |single |\d )mix)\b/i
/** Marcas que não mudam a música: remasterização, versão do álbum, feat. */
const MESMA_MUSICA =
  /\b(remaster(ed|izad[oa])?|(album|single|original|lp|mono|stereo|explicit|clean|radio) (version|edit|mix)|\d{4} (mix|version)|edit|(\w+ )?editions?|deluxe|bonus track|mono|stereo|explicit|clean|feat\.?|ft\.|featuring)(\b|\s|$)/i

/** O fim entre parênteses, entre colchetes ou depois de " - ". */
const SUFIXO = /\s*(?:\(([^()]*)\)|\[([^[\]]*)\]|\s[-–—]\s+([^-–—]+))\s*$/

/** O título e os complementos do fim: "Creep (live) [demo]". */
function separar(titulo: string): { base: string; sufixos: string[] } {
  let base = titulo.trim()
  const sufixos: string[] = []
  for (;;) {
    const achado = SUFIXO.exec(base)
    // Um título só com parênteses não perde nada.
    if (!achado || achado.index === 0) return { base, sufixos }
    const sufixo = achado[1] ?? achado[2] ?? achado[3]
    const conhecido = [REGRAVACAO, OUTRA_VERSAO, MESMA_MUSICA].some((marca) =>
      marca.test(sufixo),
    )
    // "(Don’t Fear) The Reaper", "Song (for My Father)": é do título.
    if (!conhecido) return { base, sufixos }
    sufixos.push(sufixo)
    base = base.slice(0, achado.index)
  }
}

export function versaoDaGravacao(titulo: string, desambiguacao = ''): Versao {
  // "from the film Live and Let Die" fala do disco, não da gravação.
  const nota = desambiguacao.replace(
    /\bfrom (the )?(film|movie|album)\b.*/i,
    '',
  )
  const marcas = [...separar(titulo).sufixos, nota].join(' ; ')
  if (OUTRA_VERSAO.test(marcas)) return 'escondida'
  return REGRAVACAO.test(marcas) ? 'regravacao' : 'original'
}

/**
 * O que faz duas gravações serem a mesma música: o artista e o título sem as
 * marcas de versão. A regravação do próprio artista é outra linha.
 */
export function chaveDaMusica(musica: {
  nome: string
  artistaMbid: string
  regravacao?: true
}): string {
  const { base: titulo, sufixos } = separar(musica.nome)
  // Um ♥ guarda só o título: a marca dele diz que é a regravação.
  const regravacao = musica.regravacao ?? REGRAVACAO.test(sufixos.join(' ; '))
  return [
    musica.artistaMbid,
    normalizar(titulo) || titulo.toLowerCase(),
    ...(regravacao ? ['regravacao'] : []),
  ].join('|')
}

type EdicaoDaBusca = NonNullable<GravacaoDaBuscaMB['releases']>[number]

/** Nestes a gravação não é a original, e o álbum não serve de origem. */
const SEM_ORIGINAL: readonly TipoDeLancamento[] = ['ao-vivo', 'remix', 'demo']
/** Artista especial dos discos de vários artistas: tributos e coletâneas. */
const VARIOS_ARTISTAS = '89ad4ac3-39f7-470e-963a-56509c546377'

export const ehDeVariosArtistas = (edicao: EdicaoDaBusca): boolean =>
  edicao['artist-credit']?.some((c) => c.artist?.id === VARIOS_ARTISTAS) ??
  false

export interface Origem {
  edicao: EdicaoDaBusca
  estudio: boolean
}

/**
 * Estúdio antes; depois a mais antiga. Uma data incompleta ("1997") vale o fim
 * do período: o lançamento com o dia conhecido passa na frente, como na
 * escolha da edição original (edicoes.ts). Sem data vai para o fim.
 */
export const compararOrigens = (a: Origem, b: Origem): number => {
  const data = (o: Origem) => `${o.edicao.date || '9999'}~`
  return (
    Number(b.estudio) - Number(a.estudio) ||
    (data(a) < data(b) ? -1 : +(data(a) > data(b)))
  )
}

/**
 * O álbum de origem (fase-1.md, Termos): o álbum de estúdio mais antigo com a
 * gravação; sem ele, o lançamento mais antigo. null quando ela só saiu em
 * discos ao vivo, de remixes ou demos, ou só em edições não oficiais.
 */
export function origemDaGravacao(
  edicoes: readonly EdicaoDaBusca[],
): Origem | null {
  const origens = edicoes.flatMap((edicao): Origem[] => {
    const grupo = edicao['release-group']
    if (!grupo || (edicao.status && edicao.status !== 'Official')) return []
    const tipo = tipoDeLancamento(grupo)
    if (SEM_ORIGINAL.includes(tipo)) return []
    return [
      { edicao, estudio: tipo === 'estudio' && !ehDeVariosArtistas(edicao) },
    ]
  })
  return origens.sort(compararOrigens)[0] ?? null
}

/**
 * As gravações reunidas em músicas, na ordem em que a primeira de cada uma
 * aparece. A gravação que fica é a do álbum de origem.
 */
export function agruparMusicas(
  gravacoes: readonly GravacaoDaBuscaMB[],
): MusicaDaBusca[] {
  const grupos = new Map<string, { musica: MusicaDaBusca; origem: Origem }>()
  for (const gravacao of gravacoes) {
    const versao = versaoDaGravacao(gravacao.title, gravacao.disambiguation)
    if (gravacao.video || versao === 'escondida') continue
    const origem = origemDaGravacao(gravacao.releases ?? [])
    const credito = gravacao['artist-credit'] ?? []
    if (!origem || credito.length === 0) continue

    const { base } = separar(gravacao.title)
    // Na regravação, a marca fica no nome: é o que a distingue na lista.
    const nome = versao === 'regravacao' ? gravacao.title : base
    const grupo = origem.edicao['release-group']!
    const musica: MusicaDaBusca = {
      mbid: gravacao.id,
      nome,
      nomeSemAcentos: normalizar(nome),
      artista: credito.map((c) => c.name + (c.joinphrase ?? '')).join(''),
      artistaMbid: credito[0].artist.id,
      album: grupo.title ?? origem.edicao.title,
      albumMbid: grupo.id,
      edicaoMbid: origem.edicao.id,
      ...(versao === 'regravacao' && { regravacao: true }),
      gravacoes: [gravacao.id],
    }
    const chave = chaveDaMusica(musica)
    const atual = grupos.get(chave)
    if (!atual) {
      grupos.set(chave, { musica, origem })
      continue
    }
    const ids = [...atual.musica.gravacoes, gravacao.id]
    if (compararOrigens(origem, atual.origem) < 0) {
      atual.musica = musica
      atual.origem = origem
    }
    atual.musica.gravacoes = ids
  }
  return [...grupos.values()].map((g) => g.musica)
}

/**
 * Entre músicas de mesmo título, a de outro artista com menos que esta parte
 * das escutas da mais ouvida fica escondida: quase sempre é um cover, e a
 * busca do MusicBrainz não diz quando é.
 */
const PARTE_MINIMA = 0.1

/**
 * As músicas do MusicBrainz que respondem ao texto, na ordem da tela: o
 * casamento com o texto, as originais antes das regravações e as mais ouvidas
 * antes. Sem as escutas (ListenBrainz fora), vale a ordem do MusicBrainz e
 * nada é escondido por elas.
 */
export function ordenarMusicas(
  consulta: Consulta,
  musicas: readonly MusicaDaBusca[],
  escutas: ReadonlyMap<string, number>,
  /** As do índice com título parecido: também contam como a mais ouvida. */
  doIndice: ReadonlyArray<Pick<Musica, 'mbid' | 'nome' | 'artistaMbid'>> = [],
): MusicaDaBusca[] {
  const titulo = (nome: string) => normalizar(separar(nome).base)
  /** Por título, a mais ouvida de cada artista. */
  const ouvidas = new Map<string, Map<string, number>>()
  const contar = (
    { nome, artistaMbid }: Pick<Musica, 'nome' | 'artistaMbid'>,
    n: number,
  ) => {
    const doTitulo = ouvidas.get(titulo(nome)) ?? new Map<string, number>()
    doTitulo.set(artistaMbid, Math.max(doTitulo.get(artistaMbid) ?? 0, n))
    ouvidas.set(titulo(nome), doTitulo)
  }
  // Só a de outro artista esconde: a regravação do próprio fica.
  const maisOuvidaDeOutro = ({ nome, artistaMbid }: Musica) =>
    Math.max(
      0,
      ...[...(ouvidas.get(titulo(nome)) ?? [])].flatMap(([artista, n]) =>
        artista === artistaMbid ? [] : [n],
      ),
    )
  const casadas = musicas.flatMap((musica) => {
    const ouvida = Math.max(
      ...musica.gravacoes.map((id) => escutas.get(id) ?? 0),
    )
    contar(musica, ouvida)
    const peloNome = casar(consulta, musica)
    const qualidade = peloNome ?? casarComArtista(consulta, musica)
    return qualidade === null
      ? []
      : [{ musica, ouvida, qualidade, comNomeDoArtista: peloNome === null }]
  })
  for (const musica of doIndice) contar(musica, escutas.get(musica.mbid) ?? 0)

  return casadas
    .filter(
      ({ musica, ouvida, comNomeDoArtista }) =>
        // Quem escreveu o artista quer a dele, mesmo pouco ouvida.
        comNomeDoArtista || ouvida >= maisOuvidaDeOutro(musica) * PARTE_MINIMA,
    )
    .sort(
      (a, b) =>
        a.qualidade - b.qualidade ||
        Number(a.musica.regravacao ?? 0) - Number(b.musica.regravacao ?? 0) ||
        b.ouvida - a.ouvida,
    )
    .map((c) => c.musica)
}
