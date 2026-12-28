export interface TelaDeCima {
  para: string
  nome: string
}

/** De onde se chega às portas do catálogo: Novidades, Trilhas, gêneros… */
export const BUSCAR_ACIMA: TelaDeCima = { para: '/explorar', nome: 'Buscar' }

/** Onde ficam as jornadas criadas pela pessoa. */
export const JORNADAS_ACIMA: TelaDeCima = {
  para: '/biblioteca/trilhas',
  nome: 'Biblioteca',
}
