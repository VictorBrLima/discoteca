// Monta as páginas de gênero, de década e o "Neste dia" (decisão 0067) a partir
// dos discos do MusicBrainz e do peso de cada um. Funções puras: a rede fica em coletar.ts.

import type { AlbumDaBuscaMB } from '../../src/api/musicbrainz.ts'
import type {
  DiscoDoExplorar,
  IndiceDoExplorar,
} from '../../src/dominio/explorar.ts'
import { comDataCerta } from '../../src/dominio/datasCorrigidas.ts'
import { idDoGenero } from '../../src/dominio/explorar.ts'

/** O release group da busca do MusicBrainz, com as etiquetas. */
export interface GrupoComEtiquetas extends AlbumDaBuscaMB {
  tags?: Array<{ name: string; count: number }>
  /** Quantas edições o disco teve. */
  count?: number
}

/** Discos por página: os mais conhecidos entram, na ordem de lançamento. */
export const POR_GENERO = 60
export const POR_DECADA = 100
/** Os mais conhecidos de cada dia do ano. */
export const POR_DIA = 8
/** Uma página não vira a discografia de um artista só. */
export const POR_ARTISTA = 3
/** Com menos discos que isto, o gênero não ganha página. */
export const MINIMO_NO_GENERO = 20
/** Gêneros pedidos sempre, mesmo que os discos mais conhecidos não os tragam. */
export const GENEROS_CERTOS = [
  'mpb',
  'samba',
  'bossa nova',
  'tropicália',
  'forró',
  'baião',
  'choro',
  'sertanejo',
  'pagode',
  'axé',
  'funk carioca',
  'samba-rock',
  'bebop',
  'free jazz',
  'bluegrass',
  'dub',
  'ska',
  'afrobeat',
  'salsa',
  'cumbia',
  'flamenco',
  'fado',
  'tango',
  'krautrock',
  'math rock',
  'slowcore',
  'k-pop',
  'city pop',
]
/** Quantos discos bastam a um deles: o choro e o axé têm menos registros. */
const MINIMO_DO_CERTO = 12
const POR_ARTISTA_NO_CERTO = 6
/** Um gênero conta se tiver esta parte dos votos do mais votado do disco. */
const PARTE_DOS_VOTOS = 0.25
const GENEROS_POR_DISCO = 6

const VARIOS_ARTISTAS = '89ad4ac3-39f7-470e-963a-56509c546377'

/** Os gêneros do disco, do mais votado ao menos, sem as outras etiquetas. */
export function generosDoGrupo(
  { tags = [] }: GrupoComEtiquetas,
  conhecidos: ReadonlySet<string>,
): string[] {
  const generos = tags
    .filter(
      (t) => t.count > 0 && conhecidos.has(t.name) && t.name !== 'non-music',
    )
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const maior = generos[0]?.count ?? 0
  return generos
    .filter((t) => t.count >= maior * PARTE_DOS_VOTOS)
    .slice(0, GENEROS_POR_DISCO)
    .map((t) => t.name)
}

/** De 0 a 1: quanto dos votos em gêneros do disco foi para este. */
function parteDoGenero(
  { tags = [] }: GrupoComEtiquetas,
  genero: string,
  conhecidos: ReadonlySet<string>,
): number {
  const votos = tags.filter((t) => t.count > 0 && conhecidos.has(t.name))
  const total = votos.reduce((soma, t) => soma + t.count, 0)
  return (votos.find((t) => t.name === genero)?.count ?? 0) / total
}

interface Pesado extends DiscoDoExplorar {
  peso: number
}

/** Só álbuns de estúdio, com data e de um artista só ou de poucos. */
export function entraNasPaginas(grupo: GrupoComEtiquetas): boolean {
  const primeiro = grupo['artist-credit']?.[0]
  return (
    grupo['primary-type'] === 'Album' &&
    !grupo['secondary-types']?.length &&
    !!grupo['first-release-date'] &&
    primeiro !== undefined &&
    primeiro.artist.id !== VARIOS_ARTISTAS
  )
}

export const decadaDoGrupo = (grupo: GrupoComEtiquetas): number =>
  Math.floor(
    Number(comDataCerta(grupo)['first-release-date']?.slice(0, 4)) / 10,
  ) * 10

function doGrupo(
  grupo: GrupoComEtiquetas,
  peso: number,
  conhecidos: ReadonlySet<string>,
): Pesado | null {
  if (!entraNasPaginas(grupo)) return null
  const creditos = grupo['artist-credit'] ?? []
  const data = comDataCerta(grupo)['first-release-date'] ?? ''
  return {
    id: grupo.id,
    titulo: grupo.title,
    artista: creditos.map((c) => c.name + (c.joinphrase ?? '')).join(''),
    artistaId: creditos[0].artist.id,
    data,
    generos: generosDoGrupo(grupo, conhecidos),
    peso,
  }
}

/** Os de maior peso, com poucos de cada artista. */
function maisConhecidos(
  discos: readonly Pesado[],
  quantos: number,
  porArtista = POR_ARTISTA,
): Pesado[] {
  const doArtista = new Map<string, number>()
  return [...discos]
    .sort((a, b) => b.peso - a.peso || a.id.localeCompare(b.id))
    .filter(({ artistaId }) => {
      const n = (doArtista.get(artistaId) ?? 0) + 1
      doArtista.set(artistaId, n)
      return n <= porArtista
    })
    .slice(0, quantos)
}

const naOrdemDeLancamento = (discos: readonly Pesado[]): DiscoDoExplorar[] =>
  [...discos]
    .sort(
      (a, b) =>
        a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo),
    )
    .map(({ peso: _, ...disco }) => disco)

export interface PaginasDoExplorar {
  indice: IndiceDoExplorar
  /** O nome de cada arquivo e o que vai nele. */
  arquivos: Map<string, DiscoDoExplorar[]>
}

export function montarPaginas(
  grupos: readonly GrupoComEtiquetas[],
  pesos: ReadonlyMap<string, number>,
  conhecidos: ReadonlySet<string>,
  versao: string,
): PaginasDoExplorar {
  const discos = new Map<string, Pesado>()
  for (const grupo of grupos) {
    const disco = doGrupo(grupo, pesos.get(grupo.id) ?? 0, conhecidos)
    if (disco) discos.set(disco.id, disco)
  }

  const porGenero = new Map<string, Pesado[]>()
  const porDecada = new Map<number, Pesado[]>()
  const porDia = new Map<string, Pesado[]>()
  const juntar = <C>(mapa: Map<C, Pesado[]>, chave: C, disco: Pesado) => {
    const lista = mapa.get(chave)
    if (lista) lista.push(disco)
    else mapa.set(chave, [disco])
  }
  for (const grupo of grupos) {
    const disco = discos.get(grupo.id)
    if (!disco) continue
    // No samba, um disco de samba passa à frente de um pop com um voto de samba.
    for (const genero of disco.generos)
      juntar(porGenero, genero, {
        ...disco,
        peso: disco.peso * parteDoGenero(grupo, genero, conhecidos),
      })
    juntar(
      porDecada,
      Math.floor(Number(disco.data.slice(0, 4)) / 10) * 10,
      disco,
    )
    // 1º de janeiro costuma ser "só se sabe o ano".
    const dia = disco.data.slice(5)
    if (dia.length === 5 && dia !== '01-01') juntar(porDia, dia, disco)
  }

  const arquivos = new Map<string, DiscoDoExplorar[]>()
  const generos = [...porGenero]
    .map(([nome, lista]) => ({
      nome,
      pagina: maisConhecidos(
        lista,
        POR_GENERO,
        GENEROS_CERTOS.includes(nome) && lista.length < POR_GENERO
          ? POR_ARTISTA_NO_CERTO
          : POR_ARTISTA,
      ),
    }))
    .filter(
      ({ nome, pagina }) =>
        pagina.length >=
        (GENEROS_CERTOS.includes(nome) ? MINIMO_DO_CERTO : MINIMO_NO_GENERO),
    )
    .map(({ nome, pagina }) => {
      const id = idDoGenero(nome)
      arquivos.set(`genero-${id}`, naOrdemDeLancamento(pagina))
      return {
        id,
        nome,
        discos: pagina.length,
        peso: pagina.reduce((soma, d) => soma + d.peso, 0),
      }
    })
    .sort((a, b) => b.peso - a.peso)
    .map(({ peso: _, ...genero }) => genero)

  const comPagina = new Set(generos.map((g) => g.nome))
  const decadas = [...porDecada]
    .filter(([, lista]) => lista.length >= MINIMO_NO_GENERO)
    .map(([decada]) => decada)
    .sort((a, b) => a - b)
  for (const decada of decadas)
    arquivos.set(
      `decada-${decada}`,
      naOrdemDeLancamento(maisConhecidos(porDecada.get(decada)!, POR_DECADA)),
    )

  for (let mes = 1; mes <= 12; mes++) {
    const doMes = String(mes).padStart(2, '0')
    arquivos.set(
      `dia-${doMes}`,
      naOrdemDeLancamento(
        [...porDia]
          .filter(([dia]) => dia.startsWith(doMes))
          .flatMap(([, lista]) => maisConhecidos(lista, POR_DIA)),
      ),
    )
  }
  // Nos arquivos ficam só os gêneros que têm página.
  for (const [nome, lista] of arquivos)
    arquivos.set(
      nome,
      lista.map((d) => ({
        ...d,
        generos: d.generos.filter((g) => comPagina.has(g)).map(idDoGenero),
      })),
    )
  return { indice: { versao, generos, decadas }, arquivos }
}
