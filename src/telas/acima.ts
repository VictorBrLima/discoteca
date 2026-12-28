import { useCelular } from '../componentes/useCelular'

export interface TelaDeCima {
  para: string
  nome: string
}

const EXPLORAR: TelaDeCima = { para: '/explorar', nome: 'Explorar' }
const BUSCAR: TelaDeCima = { para: '/explorar', nome: 'Buscar' }
const DA_BIBLIOTECA: TelaDeCima = {
  para: '/biblioteca/trilhas',
  nome: 'Biblioteca',
}

/** O Explorar, que no celular faz parte da página Buscar (decisão 0093). */
export const useExplorarAcima = (): TelaDeCima =>
  useCelular() ? BUSCAR : EXPLORAR

/** Onde ficam as jornadas criadas pela pessoa. */
export const useJornadasAcima = (): TelaDeCima =>
  useCelular() ? DA_BIBLIOTECA : EXPLORAR
