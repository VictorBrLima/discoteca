// As trilhas de gênero da Fase 5 (decisão 0034): um arquivo de dados por
// trilha, curado e com a fonte de cada escolha. Uma trilha nova é um arquivo
// novo nesta pasta e uma linha aqui.

import type { Trilha } from '../../dominio/trilhas'
import mpb from './mpb.json'
import rockAlternativo from './rock-alternativo.json'

export const TRILHAS: readonly Trilha[] = [rockAlternativo, mpb]

export function trilhaPeloId(id: string): Trilha | undefined {
  return TRILHAS.find((t) => t.id === id)
}
