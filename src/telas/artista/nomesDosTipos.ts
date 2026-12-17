// Os tipos de lançamento em português: no plural, nos chips do filtro; no
// singular, abaixo do título do disco. A ordem é a dos chips (mockup).

import type { TipoDeLancamento } from '../../dominio/tipos'

export const TIPOS_NOS_CHIPS: ReadonlyArray<{
  tipo: TipoDeLancamento
  plural: string
  singular: string
}> = [
  {
    tipo: 'estudio',
    plural: 'Álbuns de estúdio',
    singular: 'Álbum de estúdio',
  },
  { tipo: 'ep', plural: 'EPs', singular: 'EP' },
  { tipo: 'single', plural: 'Singles', singular: 'Single' },
  { tipo: 'coletanea', plural: 'Coletâneas', singular: 'Coletânea' },
  { tipo: 'ao-vivo', plural: 'Ao vivo', singular: 'Ao vivo' },
  { tipo: 'trilha', plural: 'Trilhas sonoras', singular: 'Trilha sonora' },
  { tipo: 'remix', plural: 'Remixes', singular: 'Remix' },
  { tipo: 'demo', plural: 'Demos', singular: 'Demo' },
  { tipo: 'outros', plural: 'Outros', singular: 'Outro' },
]

export function nomeDoTipo(tipo: TipoDeLancamento): string {
  return TIPOS_NOS_CHIPS.find((t) => t.tipo === tipo)?.singular ?? 'Outro'
}
