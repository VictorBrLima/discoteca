// Os discos que a pessoa provavelmente acabou de ouvir, para registrar num
// toque (decisão 0093): o próximo de cada jornada e de cada trilha começada.

import type { RetratoDeAlbum } from '../dados/banco'

export interface DiscoNaVez {
  retrato: RetratoDeAlbum
  /** "Próximo da jornada · Radiohead". */
  motivo: string
}

interface Caminho {
  nome: string
  /** null com tudo ouvido. */
  proximo: RetratoDeAlbum | null
  mexidaEm: string
}

const LIMITE = 4
/** Com trilha começada, sobra lugar para ela. */
const JORNADAS_COM_TRILHA = 3

/** As jornadas antes das trilhas, a mexida por último primeiro, sem repetir. */
export function naSuaVez(
  jornadas: readonly Caminho[],
  trilhas: readonly Caminho[],
): DiscoNaVez[] {
  const vistos = new Set<string>()
  const discos = (caminhos: readonly Caminho[], tipo: string) =>
    caminhos
      .toSorted((a, b) => b.mexidaEm.localeCompare(a.mexidaEm))
      .flatMap(({ nome, proximo }) => {
        if (!proximo || vistos.has(proximo.albumId)) return []
        vistos.add(proximo.albumId)
        return [{ retrato: proximo, motivo: `${tipo} · ${nome}` }]
      })
  const dasJornadas = discos(jornadas, 'Próximo da jornada')
  const dasTrilhas = discos(trilhas, 'Trilha')
  return [
    ...dasJornadas.slice(
      0,
      dasTrilhas.length > 0 ? JORNADAS_COM_TRILHA : LIMITE,
    ),
    ...dasTrilhas,
  ].slice(0, LIMITE)
}
