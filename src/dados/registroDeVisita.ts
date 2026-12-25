// O registro de quem está sem conta: nada vai para o navegador (decisão
// 0060). As telas pedem a conta antes de chamar uma operação; esta é a rede
// de proteção para a que escapar.

import { RecusaDoRegistro, type Registro } from './registro'

/** O que o app guarda sozinho, sem a pessoa pedir: sem conta, nada a fazer. */
const SOZINHAS: ReadonlySet<keyof Registro> = new Set([
  'atualizarRetratos',
  'atualizarDiscosDaJornada',
  'guardarBuscaAberta',
])

export function registroDeVisita(
  registro: Registro,
  pedirConta: (para: string) => void,
): Registro {
  const operacoes = Object.keys(registro) as (keyof Registro)[]
  return Object.fromEntries(
    operacoes.map((nome) => [
      nome,
      SOZINHAS.has(nome)
        ? async () => {}
        : async () => {
            pedirConta('guardar seus registros')
            throw new RecusaDoRegistro('Entre na sua conta para guardar.')
          },
    ]),
  ) as unknown as Registro
}
