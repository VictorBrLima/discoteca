// O endereço direto de cada capa (decisão 0077): o Cover Art Archive leva de 1
// a 13 s só para dizer onde a imagem está. O servidor da Discoteca guarda esse
// caminho, nunca a imagem.

import type { Cache } from './cache'
import type { Catalogo } from './catalogo'

/** Os discos que uma tela mostra juntos vão num pedido só. */
const JUNTAR_MS = 30
/** O máximo que o servidor aceita por pedido. */
const POR_PEDIDO = 200
/** O que o servidor não sabia, ele pode saber daqui a pouco. */
const PERGUNTAR_DE_NOVO_MS = 5 * 60_000

/** Os tamanhos que o Cover Art Archive prepara de cada capa. */
export type LadoDaCapa = 250 | 500 | 1200

const chaveDaCapa = (album: string) => `capa:${album}`

export function enderecoDireto(caminho: string, lado: LadoDaCapa): string {
  return `https://archive.org/download/${caminho}_thumb${lado}.jpg`
}

export interface Capas {
  /** Sem servidor, ninguém espera: vale o endereço do Cover Art Archive. */
  ligadas: boolean
  /** A última resposta, sem esperar; undefined é "ainda não perguntou". */
  conhecida(album: string): { caminho: string | null | undefined } | undefined
  /** O caminho; null é "não tem capa", undefined é "o servidor não sabe". */
  buscar(album: string): Promise<string | null | undefined>
}

export function criarCapas(
  catalogo: Pick<Catalogo, 'capas'> | undefined,
  cache: Cache,
): Capas {
  const conhecidas = new Map<string, string | null>()
  /** Até quando não perguntar de novo por um disco que o servidor não sabe. */
  const desconhecidas = new Map<string, number>()
  const conhecida: Capas['conhecida'] = (album) => {
    if (conhecidas.has(album)) return { caminho: conhecidas.get(album) }
    return (desconhecidas.get(album) ?? 0) > Date.now()
      ? { caminho: undefined }
      : undefined
  }
  let lote = new Map<string, Promise<string | null | undefined>>()
  let doLote: Promise<Map<string, string | null>> | undefined

  async function resolver(
    albuns: readonly string[],
  ): Promise<Map<string, string | null>> {
    const achadas = await cache
      .lerVarias<string | null>(albuns.map(chaveDaCapa))
      .catch(() => new Map<string, string | null>())
    const resposta = new Map<string, string | null>()
    const faltam: string[] = []
    for (const album of albuns) {
      const caminho = achadas.get(chaveDaCapa(album))
      if (caminho === undefined) faltam.push(album)
      else resposta.set(album, caminho)
    }
    for (let i = 0; i < faltam.length; i += POR_PEDIDO)
      for (const [album, caminho] of await catalogo!.capas(
        faltam.slice(i, i + POR_PEDIDO),
      )) {
        resposta.set(album, caminho)
        void cache.guardar(chaveDaCapa(album), 'capa', caminho).catch(() => {})
      }
    for (const [album, caminho] of resposta) conhecidas.set(album, caminho)
    for (const album of albuns)
      if (!resposta.has(album))
        desconhecidas.set(album, Date.now() + PERGUNTAR_DE_NOVO_MS)
    return resposta
  }

  return {
    ligadas: catalogo !== undefined,
    conhecida,
    buscar(album) {
      if (!catalogo) return Promise.resolve(undefined)
      const sabida = conhecida(album)
      if (sabida) return Promise.resolve(sabida.caminho)
      const pedida = lote.get(album)
      if (pedida) return pedida
      doLote ??= new Promise((pronto) => {
        setTimeout(() => {
          const albuns = [...lote.keys()]
          lote = new Map()
          doLote = undefined
          pronto(resolver(albuns))
        }, JUNTAR_MS)
      })
      const caminho = doLote.then((r) => r.get(album))
      lote.set(album, caminho)
      return caminho
    },
  }
}
