// As trilhas de gênero da Fase 5 (decisão 0034): um arquivo de dados por
// trilha, curado e com a fonte de cada escolha. Uma trilha nova é um arquivo
// novo nesta pasta e uma linha aqui.

import type { Trilha } from '../../dominio/trilhas'
import mpb from './mpb.json'
import rockAlternativo from './rock-alternativo.json'
import pop from './pop.json'
import rockClassico from './rock-classico.json'
import hipHop from './hip-hop.json'
import eletronica from './eletronica.json'
import rnbESoul from './rnb-e-soul.json'
import heavyMetal from './heavy-metal.json'
import indie from './indie.json'
import punk from './punk.json'
import posPunkENewWave from './pos-punk-e-new-wave.json'
import folkECantautores from './folk-e-cantautores.json'

/** Os grupos da página das trilhas, na ordem em que aparecem. */
export const GRUPOS_DAS_TRILHAS: readonly {
  nome: string
  trilhas: readonly Trilha[]
}[] = [
  { nome: 'Do Brasil', trilhas: [mpb] },
  {
    nome: 'Do mundo',
    trilhas: [
      rockAlternativo,
      pop,
      rockClassico,
      hipHop,
      eletronica,
      rnbESoul,
      heavyMetal,
      indie,
      punk,
      posPunkENewWave,
      folkECantautores,
    ],
  },
]

export const TRILHAS: readonly Trilha[] = GRUPOS_DAS_TRILHAS.flatMap(
  (g) => g.trilhas,
)

export function trilhaPeloId(id: string): Trilha | undefined {
  return TRILHAS.find((t) => t.id === id)
}
