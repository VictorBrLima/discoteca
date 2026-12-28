// Política de nova tentativa de todas as fontes (docs/fase-1.md, Camadas). A
// primeira volta logo: o MusicBrainz recusa por lotação e costuma aceitar um
// segundo depois (decisão 0077).

import { semInternet } from './conexao'
import { erroDaFalha, erroDaResposta, ErroApi, type Fonte } from './erros'
import { dormir } from './tempo'

const MAXIMO_DE_TENTATIVAS = 4

export interface OpcoesDasTentativas {
  signal?: AbortSignal
  /** Esperas de 1, 3 e 6 vezes a base. Padrão: 1 s. Os testes usam 0. */
  esperaBaseMs?: number
}

function vaiTentarDeNovo(status: number): boolean {
  return status === 429 || status >= 500
}

/**
 * Quanto esperar antes da próxima tentativa: o `Retry-After` (em segundos ou
 * como data), quando vier e for legível; senão 1 s, 3 s e 6 s.
 * No navegador, o `Retry-After` só é visível se a fonte o liberar no CORS
 * (`Access-Control-Expose-Headers`); sem isso, vale a espera padrão.
 */
function espera(
  resposta: Response | undefined,
  tentativa: number,
  esperaBaseMs: number,
): number {
  const padrao = (esperaBaseMs * tentativa * (tentativa + 1)) / 2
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
  { signal, esperaBaseMs = 1000 }: OpcoesDasTentativas = {},
): Promise<Response> {
  for (let tentativa = 1; ; tentativa++) {
    const ultima = tentativa >= MAXIMO_DE_TENTATIVAS
    let resposta: Response | undefined

    try {
      resposta = await fazer()
    } catch (causa) {
      const erro = erroDaFalha(fonte, causa)
      // Só a falha de rede vale nova tentativa; cancelamento e erros
      // desconhecidos sobem direto. Com o aparelho sem conexão, insistir só
      // atrasa a mensagem (decisão 0099).
      if (!(erro instanceof ErroApi) || ultima || semInternet()) throw erro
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
