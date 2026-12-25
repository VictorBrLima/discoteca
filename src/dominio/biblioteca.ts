// A Biblioteca e a fileira Quero ouvir (fase-1.md, Telas; decisão 0026):
// quem entra, os filtros com a contagem e as ordens. Funções puras; quem lê o
// banco é src/dados.

import type {
  ArtistaQueroOuvir,
  Escuta,
  ItemDaBiblioteca,
  Nota,
  RetratoDeAlbum,
} from '../dados/banco'
import { compararDatas } from './datas'
import {
  escutaMaisRecente,
  lancamentoDe,
  maisNovoPrimeiro,
  momentoDaEscuta,
  situacaoDoAlbum,
  type Situacao,
} from './registro'
import { compararNomes } from './texto'

/** Um disco como a Biblioteca o mostra. */
export interface DiscoDaBiblioteca {
  retrato: RetratoDeAlbum
  situacao: Situacao | undefined
  favorito: boolean
  /** Sua nota. */
  nota: Nota | undefined
  /** A mais recente. */
  ultimaEscuta: Escuta | undefined
}

/** As situações, na ordem dos botões e dos filtros. */
export const SITUACOES: readonly Situacao[] = [
  'quero-ouvir',
  'ouvindo',
  'ouvido',
  'abandonado',
]

export interface FiltroDaBiblioteca {
  /** undefined: qualquer uma, até nenhuma. */
  situacao: Situacao | undefined
  soFavoritos: boolean
}

export type OrdemDaBiblioteca = 'escuta' | 'nota' | 'artista' | 'ano'

export interface ContagensDaBiblioteca {
  /** Sem filtro de situação. */
  todas: number
  porSituacao: Record<Situacao, number>
  favoritos: number
}

export type ItemQueroOuvir =
  | { tipo: 'disco'; retrato: RetratoDeAlbum }
  | { tipo: 'artista'; artistaId: string; nome: string }

function escutasPorAlbum(
  escutas: readonly Escuta[],
): ReadonlyMap<string, Escuta[]> {
  const porAlbum = new Map<string, Escuta[]>()
  for (const escuta of escutas) {
    const doDisco = porAlbum.get(escuta.albumId)
    if (doDisco) doDisco.push(escuta)
    else porAlbum.set(escuta.albumId, [escuta])
  }
  return porAlbum
}

/** Todo disco com situação, ♥, Sua nota ou escuta (história 73). */
export function discosDaBiblioteca(
  itens: readonly ItemDaBiblioteca[],
  escutas: readonly Escuta[],
): DiscoDaBiblioteca[] {
  const guardados = new Map(itens.map((item) => [item.albumId, item]))
  const ouvidos = escutasPorAlbum(escutas)
  return [...new Set([...guardados.keys(), ...ouvidos.keys()])].flatMap(
    (albumId) => {
      const item = guardados.get(albumId)
      const doDisco = ouvidos.get(albumId) ?? []
      const ultimaEscuta = escutaMaisRecente(doDisco)
      const retrato = item?.retrato ?? ultimaEscuta?.retrato
      const situacao = situacaoDoAlbum(item?.situacao, doDisco.length)
      const favorito = item?.favorito === true
      const nota = item?.nota
      // Só com a edição preferida, o disco não foi registrado.
      if (!retrato || (!situacao && !favorito && nota === undefined)) return []
      return [{ retrato, situacao, favorito, nota, ultimaEscuta }]
    },
  )
}

/** Uma situação de cada vez, combinada com o ♥ (história 74). */
export function filtrarBiblioteca(
  discos: readonly DiscoDaBiblioteca[],
  { situacao, soFavoritos }: FiltroDaBiblioteca,
): DiscoDaBiblioteca[] {
  return discos.filter(
    (d) =>
      (situacao === undefined || d.situacao === situacao) &&
      (!soFavoritos || d.favorito),
  )
}

/** Quantos discos cada filtro mostraria, com o outro como está. */
export function contarBiblioteca(
  discos: readonly DiscoDaBiblioteca[],
  filtro: FiltroDaBiblioteca,
): ContagensDaBiblioteca {
  const quantos = (mudanca: Partial<FiltroDaBiblioteca>) =>
    filtrarBiblioteca(discos, { ...filtro, ...mudanca }).length
  return {
    todas: quantos({ situacao: undefined }),
    porSituacao: {
      'quero-ouvir': quantos({ situacao: 'quero-ouvir' }),
      ouvindo: quantos({ situacao: 'ouvindo' }),
      ouvido: quantos({ situacao: 'ouvido' }),
      abandonado: quantos({ situacao: 'abandonado' }),
    },
    favoritos: quantos({ soFavoritos: true }),
  }
}

type Comparador = (a: DiscoDaBiblioteca, b: DiscoDaBiblioteca) => number

const porLancamento: Comparador = (a, b) =>
  compararDatas(lancamentoDe(a.retrato), lancamentoDe(b.retrato)) ||
  compararNomes(a.retrato.titulo, b.retrato.titulo)

/** Sem escuta, o texto vazio fica depois de qualquer dia. */
const quando = ({ ultimaEscuta }: DiscoDaBiblioteca): string =>
  ultimaEscuta ? momentoDaEscuta(ultimaEscuta) : ''

const ORDENS: Record<OrdemDaBiblioteca, Comparador> = {
  escuta: (a, b) => maisNovoPrimeiro(quando(a), quando(b)),
  // Sem nota fica abaixo de toda nota, até do 0 antigo (decisão 0045).
  nota: (a, b) => (b.nota ?? -1) - (a.nota ?? -1),
  artista: (a, b) =>
    compararNomes(a.retrato.artista, b.retrato.artista) ||
    // Dois artistas de mesmo nome não misturam os discos.
    compararNomes(a.retrato.artistaId, b.retrato.artistaId),
  ano: porLancamento,
}

/** Uma lista nova; no empate, o lançamento e o título (história 75). */
export function ordenarBiblioteca(
  discos: readonly DiscoDaBiblioteca[],
  ordem: OrdemDaBiblioteca,
): DiscoDaBiblioteca[] {
  return [...discos].sort((a, b) => ORDENS[ordem](a, b) || porLancamento(a, b))
}

/** Discos e artistas, os mexidos por último primeiro (história 79). */
export function queroOuvir(
  itens: readonly ItemDaBiblioteca[],
  escutas: readonly Escuta[],
  artistas: readonly ArtistaQueroOuvir[],
): ItemQueroOuvir[] {
  const ouvidos = new Set(escutas.map((e) => e.albumId))
  const marcados: { em: string; item: ItemQueroOuvir }[] = [
    ...itens
      .filter((i) => i.situacao === 'quero-ouvir' && !ouvidos.has(i.albumId))
      .map(({ alteradoEm, retrato }) => ({
        em: alteradoEm,
        item: { tipo: 'disco' as const, retrato },
      })),
    ...artistas.map(({ artistaId, retrato, criadoEm }) => ({
      em: criadoEm,
      item: { tipo: 'artista' as const, artistaId, nome: retrato },
    })),
  ]
  return marcados
    .sort((a, b) => maisNovoPrimeiro(a.em, b.em))
    .map(({ item }) => item)
}
