import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { ErroDaConta, type ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import { ANA, contaFalsa } from './contaFalsa'
import { irPara } from '../endereco'

let banco: BancoDoUsuario

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-conta-${crypto.randomUUID()}`)
})

afterEach(async () => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
  await banco.delete()
})

function abrirApp(servico: ServicoDeConta, hash = '/configuracoes') {
  irPara(hash)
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
  it('sem ninguém dentro, uma tela pessoal pede a conta e avisa o que vai subir', async () => {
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
    await usuario.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esse código não vale',
    )

    await usuario.clear(screen.getByLabelText('Código'))
    await usuario.type(screen.getByLabelText('Código'), '123 456')
    await usuario.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }),
    )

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
      screen.getByRole('link', { name: 'Voltar para onde você estava' }),
    ).toHaveAttribute('href', '/configuracoes')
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

  it('no topo, a foto da conta; quando ela não carrega, a primeira letra do nome', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const { servico } = contaFalsa({
      ...ANA,
      foto: 'https://exemplo.com/a.jpg',
    })
    const usuario = abrirApp(servico, '/perfil')

    const botao = await screen.findByRole('button', {
      name: 'Perfil e configurações',
    })
    fireEvent.error(botao.querySelector('img')!)
    expect(botao.querySelector('img')).toBeNull()
    expect(botao).toHaveTextContent(/^A$/)

    await usuario.click(botao)
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Perfil' })).toHaveFocus()
  })

  it('as boas-vindas do celular convidam a instalar, e quem segue sem isso não vê o convite de novo', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Android 16; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0',
    )
    const { servico } = contaFalsa(ANA)
    const usuario = abrirApp(servico, '/boas-vindas')
    await usuario.click(
      await screen.findByRole('button', { name: 'Continuar' }),
    )

    // O Firefox não tem o botão de instalar do Chrome.
    expect(
      screen.getByRole('link', { name: 'Baixar o app (.apk)' }),
    ).toHaveAttribute('href', '/discoteca/app/discoteca.apk')
    expect(
      screen.getByText(/é só ir em Configurações, na aba Preferências/),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))
    await waitFor(async () =>
      expect(
        (await banco.configuracoes.get('conviteParaInstalar'))?.valor,
      ).toBe('dispensado'),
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
    expect(screen.getByRole('tab', { name: 'Conta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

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
    abrirApp(servico, '/perfil')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Seu perfil' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
  })
})

describe('Sem conta (decisão 0060)', () => {
  const semRegistro = async () => {
    const tabelas = await Promise.all(
      banco.tables.map(async (t) => [t.name, await t.count()] as const),
    )
    return tabelas.filter(([, quantos]) => quantos > 0)
  }

  it('o catálogo abre, com o menu dele e o Entrar no topo', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/explorar')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Explorar' }),
    ).toBeInTheDocument()
    const menu = within(screen.getByRole('navigation', { name: 'Principal' }))
    expect(
      menu.getAllByRole('link').map((l) => l.getAttribute('aria-label')),
    ).toEqual(['Início', 'Explorar', 'Trilhas', 'Novidades'])
    expect(
      screen.queryByRole('button', { name: 'Perfil e configurações' }),
    ).toBeNull()

    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(
      screen.getByRole('dialog', { name: 'Entrar ou criar a conta' }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it.each([
    'biblioteca',
    'diario',
    'minhas-musicas',
    'listas/l1',
    'perfil',
    'numeros',
    'retrospectiva/2026',
    'ouvindo/a1',
    'comunidade',
    'comunidade/p1',
    'pessoa/ana',
    'configuracoes',
    'boas-vindas',
  ])('/%s pede a conta', async (rota) => {
    abrirApp(contaFalsa().servico, `/${rota}`)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Entrar' }),
    ).toBeInTheDocument()
  })

  it('começar uma trilha pede a conta e não grava nada', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    await usuario.click(await screen.findByRole('button', { name: /^Começar/ }))
    expect(
      screen.getByRole('dialog', {
        name: 'Crie a conta para começar a trilha',
      }),
    ).toBeInTheDocument()
    expect(await semRegistro()).toEqual([])
  })

  it('registrar a escuta pede a conta antes de abrir a resenha', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    const [registrar] = await screen.findAllByRole('button', {
      name: /^Registrar escuta/,
    })
    await usuario.click(registrar!)
    expect(
      await screen.findByRole('dialog', {
        name: 'Crie a conta para registrar sua escuta',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText(/Resenha/)).toBeNull()
  })

  /** Pelo código do e-mail, no diálogo que já está aberto. */
  async function entrar(usuario: ReturnType<typeof userEvent.setup>) {
    await usuario.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await usuario.click(
      screen.getByRole('button', { name: 'Receber o código' }),
    )
    await usuario.type(await screen.findByLabelText('Código'), '123456')
    await usuario.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Entrar',
      }),
    )
  }

  it('entrar conclui o que a pessoa tocou, na mesma tela (decisão 0070)', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    const titulo = await screen.findByRole('heading', { level: 1, name: 'MPB' })
    await usuario.click(await screen.findByRole('button', { name: /^Começar/ }))
    await entrar(usuario)
    await waitFor(async () => expect(await banco.trilhas.count()).toBe(1))
    expect(titulo).toBeInTheDocument()
    // As boas-vindas ficam para a próxima visita.
    expect(await banco.configuracoes.get('boasVindas')).toBeUndefined()
  })

  it('criar a conta para registrar a escuta abre a escuta, e não as boas-vindas', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    const [registrar] = await screen.findAllByRole('button', {
      name: /^Registrar escuta/,
    })
    await usuario.click(registrar!)
    await entrar(usuario)
    const dialogo = await screen.findByRole('dialog', {
      name: /^Registrar escuta/,
    })
    // Nada é registrado sem a pessoa salvar.
    expect(await banco.escutas.count()).toBe(0)
    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Salvar escuta' }),
    )
    await waitFor(async () => expect(await banco.escutas.count()).toBe(1))
    expect(screen.getByRole('heading', { level: 1, name: 'MPB' })).toBeVisible()
  })

  it('na volta do Google, que recarrega o app, também conclui', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    await usuario.click(await screen.findByRole('button', { name: /^Começar/ }))
    cleanup()
    abrirApp(contaFalsa(ANA).servico, '/trilhas/mpb')
    await waitFor(async () => expect(await banco.trilhas.count()).toBe(1))
  })

  it('com duas abas, conclui na que está à vista', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    await usuario.click(await screen.findByRole('button', { name: /^Começar/ }))
    cleanup()
    const aba = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden')
    const { servico, servidor } = contaFalsa(ANA)
    const receber = vi.spyOn(servidor, 'receber')
    abrirApp(servico, '/trilhas/mpb')
    await screen.findByRole('button', { name: /^Começar/ })
    await waitFor(() => expect(receber).toHaveBeenCalled())
    expect(await banco.trilhas.count()).toBe(0)
    aba.mockReturnValue('visible')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    await waitFor(async () => expect(await banco.trilhas.count()).toBe(1))
  })

  it('depois de "Agora não", entrar não conclui nada', async () => {
    const usuario = abrirApp(contaFalsa().servico, '/trilhas/mpb')
    await usuario.click(await screen.findByRole('button', { name: /^Começar/ }))
    await usuario.click(screen.getByRole('button', { name: 'Agora não' }))
    cleanup()
    abrirApp(contaFalsa(ANA).servico, '/trilhas/mpb')
    expect(
      await screen.findByRole('heading', { level: 1, name: /^Boas-vindas/ }),
    ).toBeInTheDocument()
    expect(await banco.trilhas.count()).toBe(0)
  })

  it('o login que falhou volta com o motivo', async () => {
    const { servico } = contaFalsa()
    abrirApp({ ...servico, erroDoRetorno: () => 'access_denied' }, '/explorar')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O login não terminou',
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'Explorar' }),
    ).toBeInTheDocument()
  })
})
