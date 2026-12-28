// Uma conta de mentira para os testes das telas (Fases 8 e 9).

import { vi } from 'vitest'
import {
  ErroDaConta,
  type ServicoDeConta,
  type Usuario,
} from '../../src/conta/tipos'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ConversaFalsa } from '../dados/conversaFalsa'
import { CorrecoesFalsas } from '../dados/correcoesFalsas'
import { JornadasFalsas } from '../dados/jornadasFalsas'
import { ServidorFalso } from '../dados/servidorFalso'

export const ANA: Usuario = {
  id: 'conta-ana',
  email: 'ana@exemplo.com',
  nome: 'Ana Souza',
}

/** Uma conta de mentira: guarda quem está dentro e avisa as trocas. */
export function contaFalsa(
  dentro: Usuario | null = null,
  comunidade = new ComunidadeFalsa(),
  correcoes = new CorrecoesFalsas(),
  conversa = new ConversaFalsa(),
  jornadas = new JornadasFalsas(),
) {
  let usuario = dentro
  const ouvintes = new Set<(u: Usuario | null) => void>()
  const trocar = (u: Usuario | null) => {
    usuario = u
    for (const avisar of ouvintes) avisar(u)
  }
  const servidor = new ServidorFalso()
  const servico = {
    usuarioAtual: async () => usuario,
    aoMudar: (avisar: (u: Usuario | null) => void) => {
      ouvintes.add(avisar)
      return () => ouvintes.delete(avisar)
    },
    erroDoRetorno: () => null,
    entrarComGoogle: vi.fn(async () => {}),
    pedirCodigo: vi.fn(async (_email: string) => {}),
    confirmarCodigo: vi.fn(async (_email: string, codigo: string) => {
      if (codigo !== '123456') throw new ErroDaConta('codigo')
      trocar(ANA)
    }),
    sair: vi.fn(async () => trocar(null)),
    apagarConta: vi.fn(async () => {}),
    servidor,
    comunidade,
    correcoes,
    conversa,
    jornadas,
  } satisfies ServicoDeConta
  return { servico, servidor, comunidade, correcoes, conversa, jornadas }
}
