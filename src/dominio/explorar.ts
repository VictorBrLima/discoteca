// As páginas de gênero e de década e o "Neste dia" (decisão 0067). Os arquivos
// saem de scripts/gerar-explorar.mjs, que importa estes tipos.

import { normalizar } from './texto.ts'

/** Um disco original nas páginas do Explorar. */
export interface DiscoDoExplorar {
  /** O release group. */
  id: string
  titulo: string
  artista: string
  artistaId: string
  /** AAAA, AAAA-MM ou AAAA-MM-DD. */
  data: string
  /** Os ids dos gêneros com página, do mais votado ao menos. */
  generos: string[]
}

export interface GeneroDoExplorar {
  /** O que vai no endereço: "drum-and-bass". */
  id: string
  /** Como o MusicBrainz escreve. */
  nome: string
  discos: number
}

/** O que vai no app; os discos ficam em arquivos à parte, um por página. */
export interface IndiceDoExplorar {
  /** O dia em que foi gerado, AAAA-MM-DD. */
  versao: string
  /** Do mais conhecido ao menos. */
  generos: GeneroDoExplorar[]
  decadas: number[]
}

/** "r&b" vira "r-and-b"; "drum and bass", "drum-and-bass". */
export const idDoGenero = (nome: string): string =>
  normalizar(nome.replaceAll('&', ' and ')).replaceAll(' ', '-')

/** Quantos outros gêneros uma página mostra. */
const POR_PAGINA = 10
/** Com menos discos que isto, o gênero não vira filtro nem vizinho. */
const MINIMO_DE_DISCOS = 3

export interface GeneroNaPagina {
  id: string
  discos: number
}

/** Os gêneros que mais se repetem nos discos da página, sem o dela. */
export function generosNaPagina(
  discos: readonly DiscoDoExplorar[],
  exceto?: string,
): GeneroNaPagina[] {
  const quantos = new Map<string, number>()
  for (const { generos } of discos)
    for (const id of generos)
      if (id !== exceto) quantos.set(id, (quantos.get(id) ?? 0) + 1)
  return [...quantos]
    .map(([id, discos]) => ({ id, discos }))
    .filter((g) => g.discos >= MINIMO_DE_DISCOS)
    .sort((a, b) => b.discos - a.discos || a.id.localeCompare(b.id))
    .slice(0, POR_PAGINA)
}

export interface TrechoDaPagina {
  /** A década ou o ano: 1970, 1973. */
  inicio: number
  discos: DiscoDoExplorar[]
}

/** Os discos por década ou por ano, na ordem de lançamento em que vêm. */
export function emTrechos(
  discos: readonly DiscoDoExplorar[],
  por: 'decada' | 'ano',
): TrechoDaPagina[] {
  const trechos: TrechoDaPagina[] = []
  for (const disco of discos) {
    const ano = Number(disco.data.slice(0, 4))
    const inicio = por === 'ano' ? ano : Math.floor(ano / 10) * 10
    const atual = trechos.at(-1)
    if (atual?.inicio === inicio) atual.discos.push(disco)
    else trechos.push({ inicio, discos: [disco] })
  }
  return trechos
}

/** Os discos que saíram neste dia e mês, em outros anos. */
export const lancadosNesteDia = (
  discos: readonly DiscoDoExplorar[],
  hoje: string,
): DiscoDoExplorar[] =>
  discos.filter(
    ({ data }) =>
      data.slice(4) === hoje.slice(4) && data.slice(0, 4) < hoje.slice(0, 4),
  )

/** "há 1 ano", "há 53 anos". */
export function haQuantosAnos(data: string, hoje: string): string {
  const anos = Number(hoje.slice(0, 4)) - Number(data.slice(0, 4))
  return `há ${anos} ${anos === 1 ? 'ano' : 'anos'}`
}
