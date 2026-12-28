// Quais artistas e discos abrem sem internet: os que têm a página no cache.

import { ehDaLoja } from '../dominio/loja'
import type { Cache } from './cache'

const PAGINA = {
  artista: 'https://musicbrainz.org/ws/2/artist/',
  album: 'https://musicbrainz.org/ws/2/release-group/',
} as const

export type Salvos = (
  tipo: keyof typeof PAGINA,
  ids: readonly string[],
) => Promise<Set<string>>

export const criarSalvos =
  (cache: Cache): Salvos =>
  async (tipo, ids) => {
    // Um disco da Apple só é conhecido de quem já o abriu (decisão 0080).
    const daLoja = ids.filter(ehDaLoja)
    const inicio = PAGINA[tipo]
    const chaves = await cache.chavesQueComecamCom(
      ids.map((id) => `${inicio}${id}?`),
    )
    return new Set([
      ...daLoja,
      ...chaves.map((chave) => chave.slice(inicio.length).split('?')[0]),
    ])
  }
