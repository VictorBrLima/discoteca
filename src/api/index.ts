// As instâncias únicas do app: um cache, uma fila por fonte com limite de
// requisições, um cliente. Telas e hooks importam daqui, nunca chamam fetch.

import { ambienteDoModo } from '../ambiente'
import { Cache } from './cache'
import { criarCliente } from './cliente'
import { Fila } from './fila'
import { criarIndice } from './indice'
import indiceAtual from './indice-atual.json'
import { criarListenBrainz } from './listenbrainz'
import { criarMusicBrainz } from './musicbrainz'
import { criarWikidata } from './wikidata'
import { criarWikipedia } from './wikipedia'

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
export const listenbrainz = criarListenBrainz(cliente)
export const wikidata = criarWikidata(cliente)
export const wikipedia = criarWikipedia(cliente)

// O arquivo do índice sai de scripts/gerar-indice.mjs; a base faz o mesmo
// código baixar de /, /discoteca/qa/ ou /discoteca/.
export const indice = criarIndice({
  cliente,
  cache,
  arquivo: indiceAtual.arquivo,
  base: import.meta.env.BASE_URL,
})

export { ErroApi } from './erros'
export type { Fonte, TipoErro } from './erros'
export type { Resultado } from './cliente'
export type { AlbumDoIndice, ArtistaDoIndice, IndiceDeBusca } from './indice'
