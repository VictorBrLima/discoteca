import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import {
  ErroDaConta,
  type ServicoDeConta,
  type Usuario,
} from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import { ServidorFalso } from '../dados/servidorFalso'

const ANA: Usuario = {
  id: 'conta-ana',
  email: 'ana@exemplo.com',
  nome: 'Ana Souza',
}

/** Uma conta de mentira: guarda quem está dentro e avisa as trocas. */
function contaFalsa(dentro: Usuario | null = null) {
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
  } satisfies ServicoDeConta
  return { servico, servidor }
}

let banco: BancoDoUsuario

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-conta-${crypto.randomUUID()}`)
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  await banco.delete()
})

function abrirApp(servico: ServicoDeConta, hash = '#/configuracoes') {
  window.location.hash = hash
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      conta={servico}
    />,
  )
  return userEvent.setup()
}

describe('Conta (Fase 8)', () => {
  it('sem ninguém dentro, só a tela de entrar, que avisa o que vai subir', async () => {
    await banco.escutas.add({
      id: 'e1',
      albumId: 'a1',
      data: '2026-12-20',
      retrato: {
        albumId: 'a1',
        titulo: 'OK Computer',
        artista: 'Radiohead',
        artistaId: 'r1',
        ano: 1997,
      },
      criadoEm: '2026-12-20T10:00:00.000Z',
      alteradoEm: '2026-12-20T10:00:00.000Z',
    })
    const { servico } = contaFalsa()
    abrirApp(servico)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Entrar' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Configurações' }),
    ).not.toBeInTheDocument()
    expect(
      await screen.findByText(/sobe para a conta assim que você entrar/),
    ).toBeInTheDocument()
    expect(document.title).toBe('Entrar · Discoteca')
  })

  it('entra com o Google num toque', async () => {
    const { servico } = contaFalsa()
    const usuario = abrirApp(servico)

    await usuario.click(
      await screen.findByRole('button', { name: 'Entrar com o Google' }),
    )
    expect(servico.entrarComGoogle).toHaveBeenCalledOnce()
  })

  it('entra pelo código do e-mail, sobe o que havia e abre as boas-vindas', async () => {
    await banco.configuracoes.put({
      chave: 'sempreMostrarCritica',
      valor: true,
    })
    const { servico, servidor } = contaFalsa()
    const usuario = abrirApp(servico)

    const receber = await screen.findByRole('button', {
      name: 'Receber o código',
    })
    expect(receber).toBeDisabled()
    await usuario.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await usuario.click(receber)
    expect(servico.pedirCodigo).toHaveBeenCalledWith('ana@exemplo.com')
    expect(await screen.findByText('ana@exemplo.com')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Código'), '000000')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esse código não vale',
    )

    await usuario.clear(screen.getByLabelText('Código'))
    await usuario.type(screen.getByLabelText('Código'), '123 456')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Boas-vindas, Ana',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('1 registro deste navegador já está na sua conta.'),
    ).toBeInTheDocument()
    expect(servidor.linhas.has('configuracoes/sempreMostrarCritica')).toBe(true)

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(
      screen.getByRole('heading', { level: 1, name: 'Em todo lugar' }),
    ).toHaveFocus()
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(
      screen.getByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ir para o Início' }),
    ).toHaveAttribute('href', '#/')
    // A marca sobe: o outro aparelho não mostra as boas-vindas de novo.
    await waitFor(() =>
      expect(servidor.linhas.get('configuracoes/boasVindas')?.dados).toEqual({
        chave: 'boasVindas',
        valor: true,
      }),
    )
  })

  it('o limite de e-mails tem mensagem própria', async () => {
    const { servico } = contaFalsa()
    servico.pedirCodigo.mockRejectedValueOnce(new ErroDaConta('limite'))
    const usuario = abrirApp(servico)

    await usuario.type(await screen.findByLabelText('E-mail'), 'a@b.com')
    await usuario.click(
      screen.getByRole('button', { name: 'Receber o código' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Foram muitos e-mails nesta hora',
    )
  })

  it('nas Configurações: quem está dentro, a sincronização e Sair, que limpa o navegador', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const { servico } = contaFalsa(ANA)
    const usuario = abrirApp(servico)

    expect(
      await screen.findByRole('heading', { name: 'Sua conta' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument()
    expect(await screen.findByText(/^Tudo sincronizado às/)).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Sair' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Entrar' }),
    ).toBeInTheDocument()
    expect(servico.sair).toHaveBeenCalledOnce()
    expect(await banco.configuracoes.get('boasVindas')).toBeUndefined()
  })

  it('sem sincronizar, Sair pergunta antes de perder o que não subiu', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const { servico, servidor } = contaFalsa(ANA)
    const usuario = abrirApp(servico)
    await screen.findByText(/^Tudo sincronizado às/)

    servidor.falhar = true
    await usuario.click(screen.getByRole('button', { name: 'Sair' }))
    expect(
      await screen.findByRole('heading', { name: 'Sair sem sincronizar?' }),
    ).toBeInTheDocument()
    expect(servico.sair).not.toHaveBeenCalled()
    await usuario.click(
      screen.getByRole('button', { name: 'Sair mesmo assim' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Entrar' }),
    ).toBeInTheDocument()
  })

  it('Apagar a conta pergunta antes e apaga a cópia do navegador', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const { servico } = contaFalsa(ANA)
    const usuario = abrirApp(servico)

    await usuario.click(
      await screen.findByRole('button', { name: 'Apagar a conta' }),
    )
    expect(
      screen.getByText(/neste e nos outros aparelhos. Não tem como desfazer/),
    ).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Apagar para sempre' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Entrar' }),
    ).toBeInTheDocument()
    expect(servico.apagarConta).toHaveBeenCalledOnce()
    expect(await banco.configuracoes.count()).toBe(0)
  })

  it('se apagar a conta falhar, avisa e continua dentro, sincronizando', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const { servico, servidor } = contaFalsa(ANA)
    servico.apagarConta.mockRejectedValueOnce(new ErroDaConta('sem-rede'))
    const usuario = abrirApp(servico)

    await usuario.click(
      await screen.findByRole('button', { name: 'Apagar a conta' }),
    )
    await usuario.click(
      screen.getByRole('button', { name: 'Apagar para sempre' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para apagar a conta',
    )
    await banco.configuracoes.put({
      chave: 'sempreMostrarCritica',
      valor: true,
    })
    await waitFor(
      () =>
        expect(servidor.linhas.has('configuracoes/sempreMostrarCritica')).toBe(
          true,
        ),
      { timeout: 5000 },
    )
  })

  it('o Perfil mostra o nome da conta', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const { servico } = contaFalsa(ANA)
    abrirApp(servico, '#/perfil')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Seu perfil' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
  })
})
