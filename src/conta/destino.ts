// Para onde a pessoa ia quando o login a tirou do app (decisão 0058). O Google
// e o link do e-mail devolvem sempre ao endereço do Início: a rota espera aqui
// e volta antes de o roteador ler o endereço. Fica no localStorage porque o
// link do e-mail abre em outra aba.

import type { Ambiente } from '../ambiente'
import { enderecoDaRota, rotaDoEndereco } from '../enderecos'

/** Passado este prazo, o login começou por outro motivo. */
const VALIDADE = 60 * 60 * 1000

/** O que o login põe no endereço; o resto é das telas (`?edicao=`, `?aba=`). */
const DO_LOGIN = [
  'code',
  'error',
  'error_code',
  'error_description',
  'sb_flow_id',
]

const chave = (ambiente: Ambiente) => `discoteca-${ambiente.nome}-destino`

/** Só rotas do próprio app: "//outro.site" não é uma. */
const ehRota = (rota: unknown): rota is string =>
  typeof rota === 'string' && /^\/(?!\/)/.test(rota)

export function guardarDestino(ambiente: Ambiente, agora = Date.now()): void {
  try {
    const rota = rotaDoEndereco(ambiente, location)
    if (rota !== '/')
      localStorage.setItem(chave(ambiente), JSON.stringify({ rota, em: agora }))
    else localStorage.removeItem(chave(ambiente))
  } catch {
    // Sem armazenamento, o login segue e termina no Início.
  }
}

/** A rota guardada, que vale uma vez só. */
function lerDestino(ambiente: Ambiente, agora: number): string | null {
  try {
    const guardado = localStorage.getItem(chave(ambiente))
    if (!guardado) return null
    localStorage.removeItem(chave(ambiente))
    const { rota, em } = JSON.parse(guardado) as { rota?: unknown; em?: number }
    return ehRota(rota) && typeof em === 'number' && agora - em <= VALIDADE
      ? rota
      : null
  } catch {
    // Guardado ilegível: a volta fica no Início.
    return null
  }
}

/**
 * Na volta do login (`?code=` ou erro), tira do endereço o que é do login e
 * devolve a rota guardada. Quem precisa do código o lê antes.
 */
export function recolherDestino(ambiente: Ambiente, agora = Date.now()): void {
  const busca = new URLSearchParams(location.search)
  if (!busca.has('code') && !busca.has('error')) return
  for (const nome of DO_LOGIN) busca.delete(nome)
  const semLogin =
    location.pathname + (busca.size > 0 ? `?${busca}` : '') + location.hash
  // Uma rota que já veio no endereço vale mais que a guardada.
  const noInicio =
    rotaDoEndereco(ambiente, { pathname: location.pathname, search: '' }) ===
    '/'
  const rota = noInicio ? lerDestino(ambiente, agora) : null
  history.replaceState(
    history.state,
    '',
    rota === null ? semLogin : enderecoDaRota(ambiente, rota),
  )
}
