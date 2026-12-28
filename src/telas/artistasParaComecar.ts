import type { ResultadoDaBusca } from '../componentes/busca/resultados'

/**
 * Um primeiro passo sem precisar pensar num nome (decisões 0058 e 0097): no
 * Início e na busca do celular de quem ainda não abriu nada. O gênero e o país
 * ficam no lugar do país e do tipo dos resultados.
 */
export const ARTISTAS_PARA_COMECAR: readonly ResultadoDaBusca[] = [
  {
    aba: 'artistas',
    mbid: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
    nome: 'Radiohead',
    meta: 'Rock alternativo, Reino Unido',
    foto: 'RadioheadO2211125 composite.jpg',
  },
  {
    aba: 'artistas',
    mbid: '1bfa27e3-0376-4206-a772-4586e25a64f5',
    nome: 'Milton Nascimento',
    meta: 'MPB, Brasil',
    foto: 'Milton do Nascimento (1972).tif',
  },
  {
    aba: 'artistas',
    mbid: '7b543eba-995a-4c30-a37e-f8cac424f167',
    nome: 'Novos Baianos',
    meta: 'MPB e samba, Brasil',
    foto: 'Novos baianos.jpg',
  },
  {
    aba: 'artistas',
    mbid: '5b11f4ce-a62d-471e-81fc-a69a8278c7da',
    nome: 'Nirvana',
    meta: 'Grunge, Estados Unidos',
    foto: 'Nirvana around 1992.jpg',
  },
  {
    aba: 'artistas',
    mbid: 'fc63a914-272d-4b95-9221-61adcce6f793',
    nome: 'Gal Costa',
    meta: 'MPB e Tropicália, Brasil',
    foto: 'Gal Costa Tom Brasil (46108513412).jpg',
  },
  {
    aba: 'artistas',
    mbid: '63aa26c3-d59b-4da4-84ac-716b54f1ef4d',
    nome: 'Tame Impala',
    meta: 'Pop psicodélico, Austrália',
    foto: 'Tame Impala-3760 (18222291464).jpg',
  },
]
