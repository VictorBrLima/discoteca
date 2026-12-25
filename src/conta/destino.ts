// Para onde a pessoa ia quando o login a tirou do app (decisão 0058). O Google
// e o link do e-mail devolvem ao endereço do app sem o #, onde ficam as rotas:
// a rota espera aqui e volta antes de o roteador ler o endereço. Fica no
// localStorage porque o link do e-mail abre em outra aba.

import type { Ambiente } from '../ambiente'

/** Passado este prazo, o login começou por outro motivo. */
const VALIDADE = 60 * 60 * 1000

const chave = (ambiente: Ambiente) => `discoteca-${ambiente.nome}-destino`

/** Só rotas do próprio app. */
const ehRota = (hash: unknown): hash is string =>
  typeof hash === 'string' && hash.startsWith('#/')

export function guardarDestino(ambiente: Ambiente, agora = Date.now()): void {
  try {
    if (ehRota(location.hash) && location.hash !== '#/')
      localStorage.setItem(
        chave(ambiente),
        JSON.stringify({ hash: location.hash, em: agora }),
      )
    else localStorage.removeItem(chave(ambiente))
  } catch {
    // Sem armazenamento, o login segue e termina no Início.
  }
}

/** Na volta do login (`?code=` ou erro), devolve a rota guardada ao endereço. */
export function recolherDestino(ambiente: Ambiente, agora = Date.now()): void {
  const busca = new URLSearchParams(location.search)
  if (!busca.has('code') && !busca.has('error')) return
  try {
    const guardado = localStorage.getItem(chave(ambiente))
    if (!guardado) return
    localStorage.removeItem(chave(ambiente))
    const { hash, em } = JSON.parse(guardado) as { hash?: unknown; em?: number }
    if (!ehRota(hash) || typeof em !== 'number' || agora - em > VALIDADE) return
    // Uma rota que já veio no endereço vale mais que a guardada.
    if (ehRota(location.hash) && location.hash !== '#/') return
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + hash,
    )
  } catch {
    // Guardado ilegível: a volta fica no Início.
  }
}
