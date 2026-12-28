// As instâncias únicas do app: um cache, uma fila por fonte com limite de
// requisições, um cliente. Telas e hooks importam daqui, nunca chamam fetch.

import { ambienteDoModo } from '../ambiente'
import { Cache } from './cache'
import { criarApple } from './apple'
import { criarCapas } from './capas'
import { criarCatalogo } from './catalogo'
import { criarCliente } from './cliente'
import { comLoja } from './comLoja'
import { Fila } from './fila'
import { criarIndice } from './indice'
import indiceAtual from './indice-atual.json'
import { criarListenBrainz } from './listenbrainz'
import { criarMusicBrainz } from './musicbrainz'
import { criarSalvos } from './salvos'
import { criarWikidata } from './wikidata'
import { criarWikipedia } from './wikipedia'

// O Vitest roda no modo "test", que não é um ambiente publicado.
const modo = import.meta.env.MODE
const nomeDoCache =
  modo === 'test' ? 'discoteca-teste-cache' : ambienteDoModo(modo).bancoCache

export const cache = new Cache(nomeDoCache)

// Sem o endereço do servidor (Dev e testes), tudo vem das fontes.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const chave = import.meta.env.VITE_SUPABASE_CHAVE as string | undefined
export const catalogo = url && chave ? criarCatalogo({ url, chave }) : undefined

export const capas = criarCapas(catalogo, cache)

export const cliente = criarCliente({
  cache,
  catalogo,
  filas: {
    // 1 req/s cada, em filas separadas (decisão 0014).
    MusicBrainz: new Fila(1000),
    ListenBrainz: new Fila(1000),
  },
})

/** As capas dos discos da Apple (decisão 0080). */
export const apple = criarApple(cliente, cache)
export const musicbrainz = comLoja(criarMusicBrainz(cliente), apple)
export const listenbrainz = criarListenBrainz(cliente)
export const wikidata = criarWikidata(cliente)
export const wikipedia = criarWikipedia(cliente)

/** O que abre sem internet. */
export const salvos = criarSalvos(cache)

// O arquivo do índice sai de scripts/gerar-indice.mjs; a base faz o mesmo
// código baixar de /, /discoteca/qa/ ou /discoteca/.
export const indice = criarIndice({
  cliente,
  cache,
  arquivo: indiceAtual.arquivo,
  base: import.meta.env.BASE_URL,
})

export type { Capas } from './capas'
export { ErroApi, naoExisteNaFonte } from './erros'
export type { Fonte, TipoErro } from './erros'
export type { Resultado } from './cliente'
export type { AlbumDoIndice, ArtistaDoIndice, IndiceDeBusca } from './indice'
