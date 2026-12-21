import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'

let banco: BancoDoUsuario
/** Os arquivos que a tela mandou baixar: o nome e o conteúdo. */
let baixados: Array<{ nome: string; conteudo: Blob }>

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-configuracoes-${crypto.randomUUID()}`)
  baixados = []
  // Só o relógio: o userEvent precisa do setTimeout de verdade.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 17, 15, 0))
  // O jsdom não baixa arquivos: o link guarda o que seria baixado.
  const blobs = new Map<string, Blob>()
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    const endereco = `blob:teste/${blobs.size}`
    blobs.set(endereco, blob as Blob)
    return endereco
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    baixados.push({
      nome: this.download,
      conteudo: blobs.get(this.getAttribute('href') ?? '')!,
    })
  })
})
afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  await banco.delete()
})

function abrirApp(hash = '#/configuracoes') {
  window.location.hash = hash
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
  return userEvent.setup()
}

const exportar = () => screen.getByRole('button', { name: 'Exportar backup' })

describe('Configurações (F1-7, história 84)', () => {
  it('#/configuracoes abre a tela, com o título da aba do navegador', async () => {
    abrirApp()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Configurações' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(document.title).toBe('Configurações · Discoteca'),
    )
    expect(
      await screen.findByText('Você ainda não exportou um backup.'),
    ).toBeInTheDocument()
  })

  it('o topo leva às Configurações', async () => {
    const usuario = abrirApp('#/')

    await usuario.click(screen.getByRole('link', { name: 'Configurações' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Configurações' }),
    ).toBeInTheDocument()
  })

  it('exportar baixa o backup do dia e diz quando foi o último', async () => {
    await banco.artistasQueroOuvir.put({
      artistaId: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
      retrato: 'Radiohead',
      criadoEm: '2026-12-10T12:00:00.000Z',
    })
    const usuario = abrirApp()
    await screen.findByRole('heading', { level: 1, name: 'Configurações' })

    await usuario.click(exportar())

    await waitFor(() => expect(baixados).toHaveLength(1))
    expect(baixados[0].nome).toBe('discoteca-backup-2026-12-17.json')
    const backup = JSON.parse(await baixados[0].conteudo.text())
    expect(backup).toMatchObject({ formato: 'discoteca-backup', versao: 1 })
    expect(backup.dados.artistasQueroOuvir).toHaveLength(1)
    expect(baixados[0].conteudo.type).toBe('application/json')
    expect(
      await screen.findByText(
        'Backup gerado: discoteca-backup-2026-12-17.json. Confira se ele está nos seus downloads.',
      ),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Último backup: 17 dez 2026.'),
    ).toBeInTheDocument()
  })

  it('se o arquivo não sai, diz isso e não conta como backup feito', async () => {
    vi.mocked(URL.createObjectURL).mockImplementation(() => {
      throw new Error('sem memória')
    })
    const usuario = abrirApp()
    await screen.findByText('Você ainda não exportou um backup.')

    await usuario.click(exportar())

    expect(
      await screen.findByText('Não deu para exportar o backup. Tente de novo.'),
    ).toBeInTheDocument()
    expect(await banco.configuracoes.get('ultimaExportacao')).toBeUndefined()
  })

  it('com o armazenamento recusado, avisa que o navegador pode apagar os dados', async () => {
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'recusada' })
    abrirApp()

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'O navegador pode apagar seus dados',
      }),
    ).toBeInTheDocument()
  })

  it('diz que a importação ainda não existe', async () => {
    abrirApp()

    expect(
      await screen.findByText(
        /A importação chega numa próxima versão; guarde o arquivo\./,
      ),
    ).toBeInTheDocument()
  })

  it('recusado no primeiro registro, avisa uma vez, com link para cá', async () => {
    const usuario = abrirApp('#/')
    expect(screen.queryByText(/pode apagar/)).not.toBeInTheDocument()

    // O que a primeira gravação deixa quando o navegador recusa.
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'recusada' })

    expect(
      await screen.findByText(
        'Este navegador pode apagar seus registros se faltar espaço.',
      ),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Fazer backup' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Configurações' }),
    ).toBeInTheDocument()

    cleanup()
    abrirApp('#/')
    await screen.findByRole('link', { name: 'Configurações' })
    await new Promise((r) => setTimeout(r, 50))
    expect(
      screen.queryByText(/pode apagar seus registros/),
    ).not.toBeInTheDocument()
  })

  it('com o armazenamento garantido, não há aviso', async () => {
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'concedida' })
    abrirApp()
    await screen.findByRole('heading', { level: 1, name: 'Configurações' })

    // O banco responde depois do primeiro desenho: espera o backup aparecer.
    await screen.findByText('Você ainda não exportou um backup.')
    expect(
      screen.queryByRole('heading', {
        name: 'O navegador pode apagar seus dados',
      }),
    ).not.toBeInTheDocument()
  })
})

describe('Sempre mostrar a crítica (história 54)', () => {
  it('começa desligada; ligar e desligar fica guardado', async () => {
    const usuario = abrirApp()
    const caixa = () =>
      screen.findByRole('checkbox', { name: 'Sempre mostrar a crítica' })
    const guardado = async () =>
      (await banco.configuracoes.get('sempreMostrarCritica'))?.valor
    await waitFor(async () => expect(await caixa()).toBeEnabled())
    expect(await caixa()).not.toBeChecked()
    await usuario.click(await caixa())
    await waitFor(async () => expect(await caixa()).toBeChecked())
    expect(await guardado()).toBe(true)
    await usuario.click(await caixa())
    await waitFor(async () => expect(await caixa()).not.toBeChecked())
    expect(await guardado()).toBe(false)
  })
})
