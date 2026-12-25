// Tipo de lançamento e modos da jornada (fase-1.md, Regras de domínio).
// Migrado do `kindOf` do protótipo.

export type TipoDeLancamento =
  | 'estudio'
  | 'ep'
  | 'single'
  | 'ao-vivo'
  | 'coletanea'
  | 'trilha'
  | 'remix'
  | 'demo'
  | 'outros'

export type Modo = 'essencial' | 'completo' | 'arqueologo'

/** O que a regra lê de um release group; a discografia e a edição servem. */
export interface GrupoComTipos {
  'primary-type'?: string | null
  'secondary-types'?: string[]
}

/** Tipos secundários na ordem de precedência; o primeiro presente vence. */
const SECUNDARIOS: Array<[string[], TipoDeLancamento]> = [
  [['Live'], 'ao-vivo'],
  [['Compilation'], 'coletanea'],
  [['Soundtrack'], 'trilha'],
  [['Remix', 'DJ-mix'], 'remix'],
  [['Demo'], 'demo'],
]

const PRIMARIOS: Record<string, TipoDeLancamento> = {
  Album: 'estudio',
  EP: 'ep',
  Single: 'single',
}

export function tipoDeLancamento(grupo: GrupoComTipos): TipoDeLancamento {
  const secundarios = grupo['secondary-types'] ?? []
  for (const [nomes, tipo] of SECUNDARIOS)
    if (nomes.some((nome) => secundarios.includes(nome))) return tipo
  // Mixtape/Street, Interview, Spokenword e outros secundários.
  if (secundarios.length > 0) return 'outros'
  return PRIMARIOS[grupo['primary-type'] ?? ''] ?? 'outros'
}

/**
 * Cada modo contém o anterior (decisão 0040). Coletâneas, trilhas sonoras e
 * "outros" (entrevistas, mixtapes) não entram em nenhum: não são a obra do
 * artista na ordem em que ela saiu.
 */
const TIPOS_DO_MODO: Record<Modo, readonly TipoDeLancamento[]> = {
  essencial: ['estudio'],
  completo: ['estudio', 'ep', 'single'],
  arqueologo: ['estudio', 'ep', 'single', 'ao-vivo', 'remix', 'demo'],
}

export function estaNoModo(tipo: TipoDeLancamento, modo: Modo): boolean {
  return TIPOS_DO_MODO[modo].includes(tipo)
}
