// Trilhas de gênero (Fase 5, docs/fase-5.md): a história de um gênero em
// discos-chave, por década, na ordem de lançamento. A trilha é um arquivo de
// dados curado; o progresso sai das escutas, como na jornada por artista.

import { anoDe, compararDatas } from './datas.ts'

export interface FonteDaTrilha {
  nome: string
  url: string
}

export interface DiscoDaTrilha {
  albumId: string
  titulo: string
  artista: string
  artistaId: string
  /** A data do primeiro lançamento, como o MusicBrainz escreve. */
  data: string
  decada: number
  subgenero: string
  /** Uma linha: por que o disco importa na história do gênero. */
  porque: string
  /** De onde veio a escolha. */
  fonte: string
}

export interface Trilha {
  id: string
  nome: string
  descricao: string
  fontes: FonteDaTrilha[]
  discos: DiscoDaTrilha[]
}

export interface DecadaDaTrilha {
  decada: number
  discos: DiscoDaTrilha[]
  ouvidos: number
}

export interface ProgressoDaTrilha {
  /** Só os discos que ficaram na trilha, por década. */
  decadas: DecadaDaTrilha[]
  ouvidos: number
  total: number
  /** Os álbuns da trilha com escuta, tirados ou não. */
  ouvidosIds: ReadonlySet<string>
  /** O primeiro disco ainda sem escuta, na ordem; null com todos ouvidos. */
  proximo: DiscoDaTrilha | null
  /** Os discos tirados pelo usuário, na ordem da trilha. */
  escondidos: DiscoDaTrilha[]
}

/**
 * "Anos 80"; fora do século 20, e em 1900, com os quatro algarismos: "Anos
 * 2000". É a única forma do app (decisão 0075).
 */
export function nomeDaDecada(decada: number): string {
  return decada > 1900 && decada < 2000
    ? `Anos ${decada % 100}`
    : `Anos ${decada}`
}

/** "anos 80", no meio da frase. */
export const decadaNaFrase = (decada: number): string =>
  nomeDaDecada(decada).toLowerCase()

/** Os discos na ordem de lançamento; no mesmo dia, a ordem do arquivo. */
export function discosEmOrdem(trilha: Trilha): DiscoDaTrilha[] {
  return trilha.discos
    .map((disco, i) => ({ disco, i }))
    .sort((a, b) => compararDatas(a.disco.data, b.disco.data) || a.i - b.i)
    .map(({ disco }) => disco)
}

export function progressoDaTrilha(
  trilha: Trilha,
  comEscuta: ReadonlySet<string>,
  escondidos: ReadonlySet<string> = new Set(),
): ProgressoDaTrilha {
  const emOrdem = discosEmOrdem(trilha)
  const ficam = emOrdem.filter((d) => !escondidos.has(d.albumId))
  const decadas: DecadaDaTrilha[] = []
  for (const disco of ficam) {
    let decada = decadas.at(-1)
    if (decada?.decada !== disco.decada) {
      decada = { decada: disco.decada, discos: [], ouvidos: 0 }
      decadas.push(decada)
    }
    decada.discos.push(disco)
    if (comEscuta.has(disco.albumId)) decada.ouvidos++
  }
  const ouvidos = ficam.filter((d) => comEscuta.has(d.albumId)).length
  return {
    decadas,
    ouvidos,
    total: ficam.length,
    ouvidosIds: new Set(
      emOrdem.filter((d) => comEscuta.has(d.albumId)).map((d) => d.albumId),
    ),
    proximo: ficam.find((d) => !comEscuta.has(d.albumId)) ?? null,
    escondidos: emOrdem.filter((d) => escondidos.has(d.albumId)),
  }
}

/** "18 discos, dos anos 80 aos anos 2020". */
export function resumoDaTrilha(trilha: Trilha): string {
  const decadas = trilha.discos.map((d) => d.decada)
  const de = Math.min(...decadas)
  const ate = Math.max(...decadas)
  const discos = `${trilha.discos.length} discos`
  // Sem quebra entre "anos" e o número.
  const nome = (d: number) => decadaNaFrase(d).replace(' ', '\u00a0')
  return de === ate
    ? `${discos}, dos ${nome(de)}`
    : `${discos}, dos ${nome(de)} aos ${nome(ate)}`
}

/**
 * Os problemas do arquivo da trilha, para o teste do catálogo: campos
 * vazios, discos repetidos e a década que não bate com o ano.
 */
export function problemasDaTrilha(trilha: Trilha): string[] {
  const problemas: string[] = []
  const vistos = new Set<string>()
  for (const d of trilha.discos) {
    const nome = `${d.artista} — ${d.titulo}`
    for (const campo of [
      'albumId',
      'titulo',
      'artista',
      'artistaId',
      'data',
      'subgenero',
      'porque',
      'fonte',
    ] as const)
      if (!d[campo]?.trim()) problemas.push(`${nome}: sem ${campo}`)
    if (vistos.has(d.albumId)) problemas.push(`${nome}: repetido`)
    vistos.add(d.albumId)
    const ano = anoDe(d.data)
    if (ano === null || Math.floor(ano / 10) * 10 !== d.decada)
      problemas.push(`${nome}: década ${d.decada} não bate com ${d.data}`)
  }
  return problemas
}
