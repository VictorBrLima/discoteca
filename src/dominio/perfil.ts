// O Perfil (Fase 2, docs/fase-2.md): quem o usuário é como ouvinte, lido só
// do que ele já registrou e dos gêneros que o MusicBrainz dá aos artistas.

import type { Escuta, RetratoDeAlbum } from '../dados/banco'
import type { DiscoDaBiblioteca } from './biblioteca'
import { comData, escutasEmOrdem, momentoDaEscuta } from './registro'
import { compararNomes } from './texto'
import { estaNoModo, type TipoDeLancamento } from './tipos'

/** Quantos discos a vitrine aceita. */
export const TAMANHO_DA_VITRINE = 5
/** Quantos artistas e gêneros aparecem. */
export const ARTISTAS_FAVORITOS = 5
export const GENEROS_FAVORITOS = 8
/** De quantos artistas (os mais ouvidos) os gêneros são lidos. */
export const ARTISTAS_DOS_GENEROS = 25

export interface NumerosDoPerfil {
  discosOuvidos: number
  escutas: number
  resenhas: number
  artistasCompletos: number
  faixasFavoritas: number
}

export function numerosDoPerfil(
  escutas: readonly Escuta[],
  jornadasCompletas: number,
  faixasFavoritas: number,
): NumerosDoPerfil {
  return {
    discosOuvidos: new Set(escutas.map((e) => e.albumId)).size,
    // As de um dia certo, como no Diário e em Seus números.
    escutas: comData(escutas).length,
    resenhas: escutas.filter((e) => e.resenha?.trim()).length,
    artistasCompletos: jornadasCompletas,
    faixasFavoritas,
  }
}

/** A nota que vale para o perfil: Sua nota; sem ela, a da última escuta. */
function notaDoDisco(disco: DiscoDaBiblioteca): number | undefined {
  return disco.nota ?? disco.ultimaEscuta?.nota
}

export interface ArtistaFavorito {
  artistaId: string
  nome: string
  discosOuvidos: number
  /** A média das notas dos discos com nota. */
  media: number
  pontuacao: number
  /** A data da escuta mais recente de um disco dele, para o desempate. */
  ultimaEscuta: string
}

/**
 * Os artistas com pelo menos 2 discos ouvidos e uma nota, pela média mais
 * 0,25 por disco além do segundo (até +1). No empate, o ouvido por último.
 * Um disco de vários conta também para cada artista em cuja jornada ele está
 * (decisão 0057).
 */
export function artistasFavoritos(
  discos: readonly DiscoDaBiblioteca[],
  jornadas: readonly {
    artistaId: string
    nome: string
    guardados: readonly { id: string; tipo: TipoDeLancamento }[]
  }[] = [],
  quantos = ARTISTAS_FAVORITOS,
): ArtistaFavorito[] {
  const nomes = new Map(jornadas.map((j) => [j.artistaId, j.nome]))
  const donos = new Map<string, string[]>()
  for (const { artistaId, guardados } of jornadas)
    for (const { id, tipo } of guardados)
      if (estaNoModo(tipo, 'arqueologo'))
        donos.set(id, [...(donos.get(id) ?? []), artistaId])
  const porArtista = new Map<string, DiscoDaBiblioteca[]>()
  for (const disco of discos) {
    if (!disco.ultimaEscuta) continue
    const { albumId, artistaId } = disco.retrato
    for (const id of new Set([artistaId, ...(donos.get(albumId) ?? [])]))
      porArtista.set(id, [...(porArtista.get(id) ?? []), disco])
  }
  const favoritos: ArtistaFavorito[] = []
  for (const [artistaId, doArtista] of porArtista) {
    const notas = doArtista.flatMap((d) => {
      const nota = notaDoDisco(d)
      return nota === undefined ? [] : [nota]
    })
    if (doArtista.length < 2 || notas.length === 0) continue
    const media = notas.reduce((a, b) => a + b, 0) / notas.length
    const bonus = Math.min(1, Math.max(0, doArtista.length - 2) * 0.25)
    favoritos.push({
      artistaId,
      nome: nomes.get(artistaId) ?? doArtista[0].retrato.artista,
      discosOuvidos: doArtista.length,
      media,
      pontuacao: media + bonus,
      ultimaEscuta: doArtista
        .map((d) => (d.ultimaEscuta ? momentoDaEscuta(d.ultimaEscuta) : ''))
        .sort()
        .at(-1)!,
    })
  }
  return favoritos
    .sort(
      (a, b) =>
        b.pontuacao - a.pontuacao ||
        b.ultimaEscuta.localeCompare(a.ultimaEscuta) ||
        compararNomes(a.nome, b.nome),
    )
    .slice(0, quantos)
}

export interface ArtistaOuvido {
  artistaId: string
  nome: string
  discosOuvidos: number
}

/** Os artistas pelo número de discos ouvidos, os mais ouvidos primeiro. */
export function artistasMaisOuvidos(
  escutas: readonly Escuta[],
  quantos = ARTISTAS_DOS_GENEROS,
): ArtistaOuvido[] {
  const discos = new Map<string, { nome: string; albuns: Set<string> }>()
  for (const { albumId, retrato } of escutas) {
    const artista = discos.get(retrato.artistaId) ?? {
      nome: retrato.artista,
      albuns: new Set<string>(),
    }
    artista.albuns.add(albumId)
    discos.set(retrato.artistaId, artista)
  }
  return [...discos]
    .map(([artistaId, { nome, albuns }]) => ({
      artistaId,
      nome,
      discosOuvidos: albuns.size,
    }))
    .sort(
      (a, b) =>
        b.discosOuvidos - a.discosOuvidos || compararNomes(a.nome, b.nome),
    )
    .slice(0, quantos)
}

export interface GeneroDoArtista {
  name: string
  count: number
}

export interface GeneroFavorito {
  nome: string
  peso: number
  /** O peso em relação ao primeiro, de 0 a 1, para a barra. */
  relativo: number
}

/**
 * Cada gênero soma os discos ouvidos do artista, ponderados pelos votos do
 * gênero divididos pelos votos do gênero mais votado do artista.
 */
export function generosFavoritos(
  artistas: readonly ArtistaOuvido[],
  generos: ReadonlyMap<string, readonly GeneroDoArtista[]>,
  quantos = GENEROS_FAVORITOS,
): GeneroFavorito[] {
  const pesos = new Map<string, number>()
  for (const { artistaId, discosOuvidos } of artistas) {
    const doArtista = generos.get(artistaId) ?? []
    const maximo = Math.max(0, ...doArtista.map((g) => g.count))
    if (maximo === 0) continue
    for (const { name, count } of doArtista) {
      if (count <= 0) continue
      pesos.set(name, (pesos.get(name) ?? 0) + (discosOuvidos * count) / maximo)
    }
  }
  const ordenados = [...pesos]
    .sort((a, b) => b[1] - a[1] || compararNomes(a[0], b[0]))
    .slice(0, quantos)
  const maior = ordenados[0]?.[1] ?? 1
  return ordenados.map(([nome, peso]) => ({
    nome,
    peso,
    relativo: peso / maior,
  }))
}

/** Os discos ouvidos, o retrato da escuta mais recente de cada um. */
export function discosOuvidos(escutas: readonly Escuta[]): RetratoDeAlbum[] {
  // Da mais recente à primeira, como a Biblioteca e o Diário; fica a primeira
  // vez que cada disco aparece.
  const vistos = new Set<string>()
  return escutasEmOrdem(escutas).flatMap((e) => {
    if (vistos.has(e.albumId)) return []
    vistos.add(e.albumId)
    return [e.retrato]
  })
}

/** A vitrine guardada, sem os discos que deixaram de ter escuta. */
export function vitrine(
  guardada: readonly string[],
  ouvidos: readonly RetratoDeAlbum[],
): RetratoDeAlbum[] {
  const porId = new Map(ouvidos.map((r) => [r.albumId, r]))
  return guardada
    .flatMap((id) => {
      const retrato = porId.get(id)
      return retrato ? [retrato] : []
    })
    .slice(0, TAMANHO_DA_VITRINE)
}

/** Uma vitrine guardada é uma lista de até 5 ids, sem repetir. */
export function vitrineValida(valor: unknown): valor is string[] {
  return (
    Array.isArray(valor) &&
    valor.length <= TAMANHO_DA_VITRINE &&
    valor.every((v) => typeof v === 'string' && v.length > 0) &&
    new Set(valor).size === valor.length
  )
}

/** Troca um disco de lugar com o vizinho (sentido -1 sobe, 1 desce). */
export function moverNaLista<T>(
  lista: readonly T[],
  indice: number,
  sentido: -1 | 1,
): T[] {
  const destino = indice + sentido
  if (destino < 0 || destino >= lista.length) return [...lista]
  const nova = [...lista]
  ;[nova[indice], nova[destino]] = [nova[destino], nova[indice]]
  return nova
}
