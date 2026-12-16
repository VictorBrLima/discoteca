// As abas do Artista (decisão 0017), na ordem do mockup. A Jornada entra na
// F1-8; até lá, o endereço dela abre a Visão geral.

export const ABAS = [
  { id: 'visao-geral', nome: 'Visão geral' },
  { id: 'discografia', nome: 'Discografia' },
  { id: 'biografia', nome: 'Biografia' },
] as const

export type Aba = (typeof ABAS)[number]['id']

/** Abas que têm endereço, mas ainda abrem a Visão geral. */
const ABAS_FUTURAS = new Set(['jornada'])

/**
 * A aba do segmento do endereço: sem segmento, a Visão geral; uma aba
 * futura, `'futura'` (a tela troca o endereço pelo da Visão geral); o resto,
 * `undefined` (página não encontrada).
 */
export function abaDoEndereco(
  segmento: string | undefined,
): Aba | 'futura' | undefined {
  if (segmento === undefined) return 'visao-geral'
  if (ABAS_FUTURAS.has(segmento)) return 'futura'
  return ABAS.find((aba) => aba.id === segmento)?.id
}

/** O endereço da aba; a Visão geral fica no endereço do artista. */
export function enderecoDaAba(mbid: string, aba: Aba): string {
  return aba === 'visao-geral' ? `/artista/${mbid}` : `/artista/${mbid}/${aba}`
}

/** Ids que ligam cada aba ao seu painel (aria-controls, aria-labelledby). */
export const idDaAba = (aba: Aba) => `artista-aba-${aba}`
export const idDoPainel = (aba: Aba) => `artista-painel-${aba}`
