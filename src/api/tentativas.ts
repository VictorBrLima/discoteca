// Política de nova tentativa de todas as fontes, a mesma de
// scripts/levantamento-spotify.mjs (docs/fase-1.md, Camadas).

import { erroDaFalha, erroDaResposta, ErroApi, type Fonte } from './erros'
import { dormir } from './tempo'

const MAXIMO_DE_TENTATIVAS = 4

export interface OpcoesDasTentativas {
  signal?: AbortSignal
  /** Espera antes da tentativa n: base × n. Padrão: 3 s. Os testes usam 0. */
  esperaBaseMs?: number
}

function vaiTentarDeNovo(status: number): boolean {
  return status === 429 || status >= 500
}

/**
 * Quanto esperar antes da próxima tentativa: o `Retry-After` (em segundos ou
 * como data), quando vier e for legível; senão 3 s × número da tentativa.
 * No navegador, o `Retry-After` só é visível se a fonte o liberar no CORS
 * (`Access-Control-Expose-Headers`); sem isso, vale a espera padrão.
 */
function espera(
  resposta: Response | undefined,
  tentativa: number,
  esperaBaseMs: number,
): number {
  const padrao = esperaBaseMs * tentativa
  const valor = resposta?.headers.get('Retry-After')?.trim()
  if (!valor) return padrao
  if (/^\d+$/.test(valor)) return Number(valor) * 1000
  const data = Date.parse(valor)
  return Number.isNaN(data) ? padrao : Math.max(0, data - Date.now())
}

/**
 * Chama `fazer` até dar certo, no máximo 4 vezes. Cada chamada a `fazer` é
 * uma nova entrada na fila da fonte, por isso cada tentativa volta à fila.
 * Lança `ErroApi` no fim, ou o `AbortError` se o sinal for cancelado.
 */
export async function comTentativas(
  fonte: Fonte,
  fazer: () => Promise<Response>,
  { signal, esperaBaseMs = 3000 }: OpcoesDasTentativas = {},
): Promise<Response> {
  for (let tentativa = 1; ; tentativa++) {
    const ultima = tentativa >= MAXIMO_DE_TENTATIVAS
    let resposta: Response | undefined

    try {
      resposta = await fazer()
    } catch (causa) {
      const erro = erroDaFalha(fonte, causa)
      // Só a falha de rede vale nova tentativa; cancelamento e erros
      // desconhecidos sobem direto.
      if (!(erro instanceof ErroApi) || ultima) throw erro
    }

    if (resposta) {
      if (resposta.ok) return resposta
      if (!vaiTentarDeNovo(resposta.status) || ultima) {
        throw erroDaResposta(fonte, resposta.status)
      }
    }

    await dormir(espera(resposta, tentativa, esperaBaseMs), signal)
  }
}
