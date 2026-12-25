// A rodada nova (decisão 0065): o que mudou no meio de uma rodada só conta
// como guardado depois de uma que começou em seguida.
import { afterEach, beforeEach, expect, it } from 'vitest'
import { Sincronizador } from '../../src/conta/sincronizador'
import { BancoDoUsuario } from '../../src/dados/banco'
import { ServidorFalso } from './servidorFalso'

let banco: BancoDoUsuario
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-sincronizador-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await banco.delete()
})

it('rodadaNova espera a que está andando e roda outra', async () => {
  const servidor = new ServidorFalso()
  // A primeira rodada para no recebimento, depois de ler o banco.
  let soltar = () => {}
  let parou = () => {}
  const parada = new Promise<void>((resolver) => (parou = resolver))
  const receber = servidor.receber.bind(servidor)
  servidor.receber = async (desde) => {
    servidor.receber = receber
    parou()
    await new Promise<void>((resolver) => (soltar = resolver))
    return receber(desde)
  }
  const sincronizador = new Sincronizador(banco, servidor, 'ana')
  void sincronizador.agora()
  await parada
  await banco.configuracoes.put({ chave: 'vitrinePublica', valor: 'ninguem' })
  const nova = sincronizador.rodadaNova()
  soltar()
  expect(await nova).toBe(true)
  expect(
    servidor.linhas.get('configuracoes/vitrinePublica')?.dados,
  ).toMatchObject({ valor: 'ninguem' })
})
