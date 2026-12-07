// Configuração de cada ambiente, escolhida pelo modo do Vite
// (`vite` = Dev, `vite build --mode qa` = QA, `vite build` = PRD).
// Usado também pelo vite.config.ts, por isso não depende de import.meta.env.
// QA e PRD ficam na mesma origem do GitHub Pages; o nome do banco é o que
// separa os dados de cada um (decisões 0001 e 0011).

export interface Ambiente {
  /** Caminho em que o site é publicado. */
  base: string
  /** Nome do banco Dexie com os dados do usuário. */
  bancoUsuario: string
  /** Nome do banco Dexie com o cache das APIs. */
  bancoCache: string
  /** Mostra a faixa "QA" no topo. */
  faixaQA: boolean
}

const ambientes: Record<string, Ambiente> = {
  development: {
    base: '/',
    bancoUsuario: 'discoteca-dev',
    bancoCache: 'discoteca-dev-cache',
    faixaQA: false,
  },
  qa: {
    base: '/discoteca/qa/',
    bancoUsuario: 'discoteca-qa',
    bancoCache: 'discoteca-qa-cache',
    faixaQA: true,
  },
  production: {
    base: '/discoteca/',
    bancoUsuario: 'discoteca',
    bancoCache: 'discoteca-cache',
    faixaQA: false,
  },
}

/** Os modos do Vite que correspondem a um ambiente. */
export const modosConhecidos = Object.keys(ambientes)

export function ambienteDoModo(modo: string): Ambiente {
  // Object.hasOwn evita que "toString" e afins passem por modo válido.
  if (!Object.hasOwn(ambientes, modo)) {
    throw new Error(
      `Modo do Vite desconhecido: "${modo}". Use development, qa ou production.`,
    )
  }
  return ambientes[modo]
}
