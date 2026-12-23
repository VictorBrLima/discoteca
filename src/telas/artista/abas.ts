// As abas do Artista (decisão 0017), na ordem do mockup; a Carreira entrou
// na Fase 4 (docs/fase-4.md).

export const ABAS = [
  { id: 'visao-geral', nome: 'Visão geral' },
  { id: 'discografia', nome: 'Discografia' },
  { id: 'jornada', nome: 'Jornada' },
  { id: 'carreira', nome: 'Carreira' },
  { id: 'biografia', nome: 'Biografia' },
] as const

export type Aba = (typeof ABAS)[number]['id']

/**
 * A aba do segmento do endereço: sem segmento, a Visão geral; um que não
 * existe, `undefined` (página não encontrada).
 */
export function abaDoEndereco(segmento: string | undefined): Aba | undefined {
  if (segmento === undefined) return 'visao-geral'
  return ABAS.find((aba) => aba.id === segmento)?.id
}

/** O endereço da aba; a Visão geral fica no endereço do artista. */
export function enderecoDaAba(mbid: string, aba: Aba): string {
  return aba === 'visao-geral' ? `/artista/${mbid}` : `/artista/${mbid}/${aba}`
}

/** Ids que ligam cada aba ao seu painel (aria-controls, aria-labelledby). */
export const idDaAba = (aba: Aba) => `artista-aba-${aba}`
export const idDoPainel = (aba: Aba) => `artista-painel-${aba}`
