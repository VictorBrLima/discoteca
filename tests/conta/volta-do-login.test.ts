// A volta do Google ou do link do e-mail: o serviço lê o código antes de tirá-lo
// do endereço e o troca pela sessão (decisão 0061).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { criarServicoDeConta } from '../../src/conta/supabase'

const auth = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  getSession: vi.fn(),
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth }) }))

const PRD = ambienteDoModo('production')
const criar = () =>
  criarServicoDeConta(PRD, { url: 'https://s.co', chave: 'k' })
const verificador = (login = '') =>
  localStorage.setItem(`discoteca-prd-sessao${login}-code-verifier`, '"v"')

beforeEach(() => {
  localStorage.clear()
  auth.exchangeCodeForSession.mockReset().mockResolvedValue({ error: null })
  auth.getSession
    .mockReset()
    .mockResolvedValue({ data: { session: { user: { id: 'u1' } } } })
})

describe('volta do login', () => {
  it('troca o código pela sessão e deixa o endereço limpo na hora', async () => {
    verificador()
    history.replaceState(null, '', '/discoteca/?code=xyz')
    const servico = criar()
    expect(location.pathname + location.search).toBe('/discoteca/')
    expect(await servico.usuarioAtual()).toMatchObject({ id: 'u1' })
    expect(auth.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith(
      'xyz',
      undefined,
    )
  })

  it('usa o verificador do próprio login, quando o endereço diz qual é', async () => {
    verificador('-flow-abc')
    history.replaceState(null, '', '/discoteca/?code=xyz&sb_flow_id=abc')
    await criar().usuarioAtual()
    expect(location.search).toBe('')
    expect(auth.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith('xyz', {
      flowId: 'abc',
    })
  })

  it('um código de outro navegador fica de fora, sem erro', async () => {
    history.replaceState(null, '', '/discoteca/?code=xyz')
    const servico = criar()
    await servico.usuarioAtual()
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled()
    expect(servico.erroDoRetorno()).toBeNull()
  })

  it('o código recusado e o erro do endereço chegam à tela Entrar', async () => {
    verificador()
    auth.exchangeCodeForSession.mockResolvedValue({
      error: new Error('vencido'),
    })
    history.replaceState(null, '', '/discoteca/?code=xyz')
    const servico = criar()
    await servico.usuarioAtual()
    expect(servico.erroDoRetorno()).toBe('vencido')

    history.replaceState(null, '', '/discoteca/#error=x&error_description=link')
    expect(criar().erroDoRetorno()).toBe('link')
    expect(location.hash).toBe('')
  })
})
