// Índice de busca (F1-4, decisão 0007): o arquivo que scripts/gerar-indice.mjs
// grava em public/ e que o app baixa na primeira busca. Os tipos descrevem o
// arquivo; o script os importa para escrever exatamente o que o app lê.

import type { Cache } from './cache'
import type { Musica } from '../dominio/musicas'
import { versao as versaoDoExplorar } from '../dados/explorar.json'
import type { DiscoDoExplorar } from '../dominio/explorar'
import type { EmAltaPorPais } from '../dominio/novidades'
import type { Cliente } from './cliente'

export interface ArtistaDoIndice {
  mbid: string
  nome: string
  /** `normalizar(nome)`, de src/dominio/texto.ts. */
  nomeSemAcentos: string
  /** Posição no ranking do ListenBrainz (1 = o mais ouvido). */
  posicao: number
  // Os campos abaixo vêm do MusicBrainz e do Wikidata, na geração. Ficam de
  // fora do arquivo quando a fonte não tem o dado, para ele não crescer à toa.
  /** Código ISO do país, como o MusicBrainz escreve ("GB"). */
  pais?: string
  /** Tipo em inglês, como o MusicBrainz escreve ("Group", "Person"). */
  tipo?: string
  /** O texto que separa homônimos ("1980s–1990s US grunge band"). */
  desambiguacao?: string
  /** Nome do arquivo da foto no Wikimedia Commons (Wikidata P18). */
  foto?: string
}

export interface AlbumDoIndice {
  /** MBID do release group. */
  mbid: string
  nome: string
  nomeSemAcentos: string
  /** O crédito como o MusicBrainz escreve ("Simon & Garfunkel"). */
  artista: string
  /** MBID do primeiro artista do crédito. */
  artistaMbid: string
  ano: number | null
  /** Posição no ranking de álbuns, antes de tirar os que não são originais. */
  posicao: number
}

/** Uma música do índice (F1-15), com a posição no ranking de músicas. */
export type MusicaDoIndice = Musica & { posicao: number }

export interface IndiceDeBusca {
  /** A data no nome do arquivo, AAAA-MM-DD. */
  versao: string
  artistas: ArtistaDoIndice[]
  albuns: AlbumDoIndice[]
  /** Ausente numa cópia guardada de antes da F1-15. */
  musicas?: MusicaDoIndice[]
}

export interface DependenciasDoIndice {
  cliente: Cliente
  cache: Cache
  /** O arquivo de src/api/indice-atual.json; null antes da primeira geração. */
  arquivo: string | null
  /** `import.meta.env.BASE_URL`: "/", "/discoteca/qa/" ou "/discoteca/". */
  base: string
}

export interface Indice {
  /**
   * O índice, baixado na primeira chamada e guardado no cache. Sem rede e
   * sem cópia guardada, devolve null: a busca segue só com o MusicBrainz.
   * Nunca lança.
   */
  obter(): Promise<IndiceDeBusca | null>
  /**
   * O Em alta por país do dia (Fase 6, decisão 0035), outro arquivo do app,
   * gerado pelo job diário. Fora do ar ou ainda não gerado, lança.
   */
  emAltaPorPais(opcoes?: { signal?: AbortSignal }): Promise<EmAltaPorPais>
  /**
   * Os discos de uma página do Explorar (decisão 0067): "genero-rock",
   * "decada-1970" ou "dia-05", gerados por scripts/gerar-explorar.mjs. Sem
   * rede e sem cópia guardada, lança.
   */
  paginaDoExplorar(
    pagina: string,
    opcoes?: { signal?: AbortSignal },
  ): Promise<DiscoDoExplorar[]>
}

export function criarIndice({
  cliente,
  cache,
  arquivo,
  base,
}: DependenciasDoIndice): Indice {
  /** O download em andamento ou já feito; buscas ao mesmo tempo esperam o mesmo. */
  let carregando: Promise<IndiceDeBusca | null> | undefined

  async function carregar(): Promise<IndiceDeBusca | null> {
    if (!arquivo) return null
    // Relativo à página: funciona em /, /discoteca/qa/ e /discoteca/.
    const url = new URL(base + arquivo, document.baseURI).href
    try {
      const { dado } = await cliente.obter<IndiceDeBusca>({
        fonte: 'Discoteca',
        url,
        tipo: 'indice',
      })
      await cache.apagarDoTipo('indice', url)
      return dado
    } catch {
      // Sem rede, arquivo fora do ar ou que não é JSON: o índice é opcional.
      // Fica a cópia de uma versão anterior, se houver.
      carregando = undefined
      return (await cache.lerDoTipo<IndiceDeBusca>('indice')) ?? null
    }
  }

  return {
    obter() {
      carregando ??= carregar()
      return carregando
    },
    async emAltaPorPais(opcoes = {}) {
      const { dado } = await cliente.obter<EmAltaPorPais>({
        ...opcoes,
        fonte: 'Discoteca',
        url: new URL(`${base}dados/em-alta.json`, document.baseURI).href,
        tipo: 'novidades',
      })
      return dado
    },
    async paginaDoExplorar(pagina, opcoes = {}) {
      const { dado } = await cliente.obter<DiscoDoExplorar[]>({
        ...opcoes,
        fonte: 'Discoteca',
        // A versão troca a cópia guardada quando os dados são gerados de novo.
        url: new URL(
          `${base}paginas/${pagina}.json?v=${versaoDoExplorar}`,
          document.baseURI,
        ).href,
        tipo: 'explorar',
      })
      return dado
    },
  }
}
