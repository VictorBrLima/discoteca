// A rodada nova (decisão 0065): o que mudou no meio de uma rodada só conta
// como guardado depois de uma que começou em seguida.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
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

it('em segundo plano, não começa uma rodada pela volta da conexão nem pelo que outra aba grava', async () => {
  const servidor = new ServidorFalso()
  const receber = vi.spyOn(servidor, 'receber')
  const aVista = vi.spyOn(document, 'visibilityState', 'get')
  aVista.mockReturnValue('visible')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const sincronizador = new Sincronizador(banco, servidor, 'ana')
  try {
    sincronizador.iniciar()
    await sincronizador.rodadaNova()
    vi.clearAllTimers()
    receber.mockClear()

    aVista.mockReturnValue('hidden')
    window.dispatchEvent(new Event('online'))
    await banco.configuracoes.put({ chave: 'vitrine', valor: [] })
    vi.advanceTimersByTime(10_000)
    expect(receber).not.toHaveBeenCalled()
    expect(sincronizador.lerEstado().situacao).toBe('em-dia')

    aVista.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(sincronizador.lerEstado().situacao).toBe('sincronizando')
    expect(await sincronizador.agora()).toBe(true)
    expect(servidor.linhas.has('configuracoes/vitrine')).toBe(true)
  } finally {
    vi.useRealTimers()
    aVista.mockRestore()
    await sincronizador.encerrar()
  }
})
