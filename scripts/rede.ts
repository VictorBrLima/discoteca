// Rede dos scripts de linha de comando (fora do app, que usa src/api).
// A política de nova tentativa e a paginação do ranking vêm do levantamento
// 0006 (scripts/levantamento-spotify.mjs). A rede e o relógio chegam como
// dependências, para os testes não irem à rede nem esperarem de verdade.

export const UA = 'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'

const TENTATIVAS = 4
/** Entre dois pedidos à mesma fonte: 1 req/s do MusicBrainz e do ListenBrainz (decisão 0014), com folga. */
export const INTERVALO = 1100
/** O maior `count` que o ranking do ListenBrainz aceita por página. */
const PAGINA_LB = 1000
const BASE_LB = 'https://api.listenbrainz.org/1/stats/sitewide/'

const temporario = (status: number) => status === 429 || status >= 500

export interface Rede {
  obter: (url: string, init?: RequestInit) => Promise<Response>
  esperar: (ms: number) => Promise<void>
  /** Quantas vezes tentar cada pedido; sem dizer, 4. */
  tentativas?: number
}

/**
 * Resposta 200 que não é JSON. É o que a verificação antirrobô da
 * MetaBrainz devolve (página "Verifying your browser", 8 dez 2026).
 */
export class RespostaNaoJson extends Error {
  constructor(url: string) {
    super(`a resposta de ${url} não é JSON (verificação antirrobô?)`)
    this.name = 'RespostaNaoJson'
  }
}

/**
 * O corpo da resposta como veio. 429, 5xx e falha de rede tentam de novo
 * depois de 3 s × número da tentativa, até `rede.tentativas`; outro erro HTTP
 * desiste na hora.
 */
export async function baixarTexto(url: string, rede: Rede): Promise<string> {
  const { tentativas = TENTATIVAS } = rede
  for (let tentativa = 1; ; tentativa++) {
    let resposta: Response
    try {
      resposta = await rede.obter(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
      })
    } catch (erro) {
      if (tentativa === tentativas) throw erro
      await rede.esperar(3000 * tentativa)
      continue
    }
    if (resposta.ok) return resposta.text()
    if (!temporario(resposta.status) || tentativa === tentativas)
      throw new Error(`HTTP ${resposta.status} em ${url}`)
    await rede.esperar(3000 * tentativa)
  }
}

/** O corpo da resposta lido como JSON; se não for, lança `RespostaNaoJson`. */
export async function obterJson<T>(url: string, rede: Rede): Promise<T> {
  const texto = await baixarTexto(url, rede)
  try {
    return JSON.parse(texto) as T
  } catch {
    throw new RespostaNaoJson(url)
  }
}

export type Ranking = 'artists' | 'release-groups' | 'recordings'

/**
 * Os `total` primeiros do ranking geral do ListenBrainz, de todos os tempos,
 * em páginas de até 1000. Uma página vazia encerra antes do total.
 */
export async function paginarRanking<T>(
  ranking: Ranking,
  total: number,
  rede: Rede,
): Promise<T[]> {
  // O payload usa sublinhado: release-groups vem em `release_groups`.
  const chave = ranking.replace('-', '_')
  const lista: T[] = []
  while (lista.length < total) {
    if (lista.length > 0) await rede.esperar(INTERVALO)
    const count = Math.min(PAGINA_LB, total - lista.length)
    const url = `${BASE_LB}${ranking}?range=all_time&count=${count}&offset=${lista.length}`
    const resposta = await obterJson<{ payload?: Record<string, T[]> }>(
      url,
      rede,
    )
    const pagina = resposta.payload?.[chave] ?? []
    if (pagina.length === 0) break
    lista.push(...pagina)
  }
  return lista.slice(0, total)
}
