// As instâncias únicas do app: um cache, uma fila por fonte com limite de
// requisições, um cliente. Telas e hooks importam daqui, nunca chamam fetch.

import { ambienteDoModo } from '../ambiente'
import { Cache } from './cache'
import { criarCliente } from './cliente'
import { Fila } from './fila'
import { criarMusicBrainz } from './musicbrainz'

// O Vitest roda no modo "test", que não é um ambiente publicado.
const modo = import.meta.env.MODE
const nomeDoCache =
  modo === 'test' ? 'discoteca-teste-cache' : ambienteDoModo(modo).bancoCache

export const cache = new Cache(nomeDoCache)

export const cliente = criarCliente({
  cache,
  filas: {
    // 1 req/s cada, em filas separadas (decisão 0014).
    MusicBrainz: new Fila(1000),
    ListenBrainz: new Fila(1000),
  },
})

export const musicbrainz = criarMusicBrainz(cliente)

export { ErroApi } from './erros'
export type { Fonte, TipoErro } from './erros'
export type { Resultado } from './cliente'
