// Fase 10 (docs/fase-10.md, decisão 0039): como uma faixa da Discoteca (uma
// gravação do MusicBrainz numa edição) vira uma faixa do Spotify. Sem rede:
// quem busca o disco no Spotify é src/dados/spotify.ts.

/** Uma faixa de um álbum do Spotify, só com o que o casamento usa. */
export interface FaixaDoSpotify {
  uri: string
  nome: string
  disco: number
  numero: number
}

/**
 * O título para comparar: sem acento, caixa, pontuação, parênteses e o que
 * vem depois de " - " (o "- Remastered 2011" do Spotify).
 */
export function normalizarTitulo(titulo: string): string {
  return titulo
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+-\s+.*$/, '')
    .replace(/[([{].*?[)\]}]/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Os dois títulos são a mesma faixa? Um pode ter um sufixo que o outro não tem. */
export function mesmoTitulo(a: string, b: string): boolean {
  const x = normalizarTitulo(a)
  const y = normalizarTitulo(b)
  if (!x || !y) return false
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `)
}

/** "2.5" é a quinta do disco 2; "7", a sétima do disco 1. */
export function lerPosicao(
  posicao: string,
): { disco: number; numero: number } | null {
  const partes = posicao.split('.').map(Number)
  const [disco, numero] = partes.length === 1 ? [1, partes[0]] : partes
  if (
    partes.length > 2 ||
    !Number.isInteger(disco) ||
    !Number.isInteger(numero)
  )
    return null
  return { disco, numero }
}

/**
 * A faixa do Spotify que corresponde à da Discoteca. Na mesma edição, vale a
 * posição, conferida pelo título; noutra edição (ou se a posição não bate),
 * só um título igual, sem ambiguidade.
 */
export function casarFaixa(
  faixas: readonly FaixaDoSpotify[],
  procurada: { posicao: string; titulo: string },
  mesmaEdicao: boolean,
): string | null {
  if (mesmaEdicao) {
    const posicao = lerPosicao(procurada.posicao)
    const naPosicao =
      posicao &&
      faixas.find(
        (f) => f.disco === posicao.disco && f.numero === posicao.numero,
      )
    if (naPosicao && mesmoTitulo(naPosicao.nome, procurada.titulo))
      return naPosicao.uri
  }
  const alvo = normalizarTitulo(procurada.titulo)
  const exatas = faixas.filter((f) => normalizarTitulo(f.nome) === alvo)
  if (exatas.length >= 1) return exatas[0].uri
  const parecidas = faixas.filter((f) => mesmoTitulo(f.nome, procurada.titulo))
  return parecidas.length === 1 ? parecidas[0].uri : null
}

/** O id do álbum num link já normalizado (`https://open.spotify.com/album/<id>`). */
export function idDoAlbum(link: string): string | null {
  return /\/album\/([A-Za-z0-9]{22})$/.exec(link)?.[1] ?? null
}

export const linkDaPlaylist = (id: string) =>
  `https://open.spotify.com/playlist/${id}`

/** Muda quando o nome ou as faixas mudam: só então a playlist é refeita. */
export function assinaturaDaPlaylist(
  nome: string,
  uris: readonly string[],
): string {
  return `${nome}\n${uris.join(',')}`
}

/** Sem repetir, na ordem em que aparecem. */
export function semRepetir(uris: readonly (string | null)[]): string[] {
  return [...new Set(uris.filter((u): u is string => u !== null))]
}

export function emLotes<T>(itens: readonly T[], tamanho: number): T[][] {
  const lotes: T[][] = []
  for (let i = 0; i < itens.length; i += tamanho)
    lotes.push(itens.slice(i, i + tamanho))
  return lotes
}
