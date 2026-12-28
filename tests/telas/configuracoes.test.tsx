import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { exportarBackup } from '../../src/dados/backup'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import { irPara } from '../endereco'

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

function abrirApp(hash = '/configuracoes') {
  irPara(hash)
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
  it('/configuracoes abre a tela, com o título da aba do navegador', async () => {
    abrirApp()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Configurações' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(document.title).toBe('Configurações · Discoteca'),
    )
  })

  it('cada aba tem o seu endereço e mostra só as suas seções (decisão 0087)', async () => {
    const usuario = abrirApp()
    const secoes = () =>
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    // Sem conta no build, não há aba Conta.
    expect(
      (await screen.findAllByRole('tab')).map((a) => a.textContent),
    ).toEqual(['Preferências', 'Conexões', 'Backup'])
    expect(secoes()).toEqual(['Aparência', 'Opinião primeiro', 'App e avisos'])

    await usuario.click(screen.getByRole('tab', { name: 'Conexões' }))
    expect(secoes()).toEqual(['Outros sites'])
    expect(location.pathname).toBe('/configuracoes/conexoes')

    await usuario.keyboard('{ArrowRight}')
    const backup = screen.getByRole('tab', { name: 'Backup' })
    expect(backup).toHaveAttribute('aria-selected', 'true')
    expect(backup).toHaveFocus()
    expect(screen.getByRole('tabpanel', { name: 'Backup' })).toBeInTheDocument()
    expect(secoes()).toEqual(['Guardar uma cópia', 'Recuperar um backup'])
  })

  it('o tema segue o aparelho até a pessoa escolher outro (decisão 0053)', async () => {
    const usuario = abrirApp()
    const opcao = (name: string) => screen.findByRole('radio', { name })
    expect(await opcao('Do aparelho')).toBeChecked()

    await usuario.click(await opcao('Claro'))
    expect(await opcao('Claro')).toBeChecked()
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro')
    expect(localStorage.getItem('discoteca-tema')).toBe('claro')

    await usuario.click(await opcao('Do aparelho'))
    expect(localStorage.getItem('discoteca-tema')).toBeNull()
  })

  it('o topo leva às Configurações', async () => {
    const usuario = abrirApp('/')

    await usuario.click(
      screen.getByRole('button', { name: 'Perfil e configurações' }),
    )
    await usuario.click(screen.getByRole('menuitem', { name: 'Configurações' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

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
    const usuario = abrirApp('/configuracoes/backup')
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
    const usuario = abrirApp('/configuracoes/backup')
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

  it('recusado no primeiro registro, avisa uma vez, com link para cá', async () => {
    const usuario = abrirApp('/')
    expect(screen.queryByText(/pode apagar/)).not.toBeInTheDocument()

    // O que a primeira gravação deixa quando o navegador recusa.
    await screen.findByRole('link', { name: 'Biblioteca' })
    await new Promise((r) => setTimeout(r, 50))
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'recusada' })
    // Na tela do registro, a vez é do próximo disco (decisão 0051).
    await new Promise((r) => setTimeout(r, 50))
    expect(
      screen.queryByText(/pode apagar seus registros/),
    ).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Biblioteca' }))

    expect(
      await screen.findByText(
        'Este navegador pode apagar seus registros se faltar espaço.',
      ),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Fazer backup' }))
    expect(
      await screen.findByRole('button', { name: 'Exportar backup' }),
    ).toBeInTheDocument()

    cleanup()
    abrirApp('/')
    await screen.findByRole('button', { name: 'Perfil e configurações' })
    await new Promise((r) => setTimeout(r, 50))
    expect(
      screen.queryByText(/pode apagar seus registros/),
    ).not.toBeInTheDocument()
  })

  it('com o armazenamento garantido, não há aviso', async () => {
    await banco.configuracoes.put({ chave: 'persistencia', valor: 'concedida' })
    abrirApp('/configuracoes/backup')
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

describe('Importar backup (histórias 85 e 86)', () => {
  const RETRATO = {
    albumId: 'ok',
    titulo: 'OK Computer',
    artista: 'Radiohead',
    artistaId: 'rh',
    ano: 1997,
  }
  const QUANDO = '2026-12-10T12:00:00.000Z'
  const escuta = (id: string) => ({
    id,
    albumId: 'ok',
    data: '2026-12-10',
    retrato: RETRATO,
    criadoEm: QUANDO,
    alteradoEm: QUANDO,
  })
  /** Um backup com uma escuta, "do-backup". */
  async function arquivo(mudar?: (dados: Record<string, unknown>) => void) {
    const { conteudo } = await exportarBackup(banco)
    const backup = JSON.parse(conteudo)
    backup.dados.escutas = [escuta('do-backup')]
    mudar?.(backup.dados)
    return new File([JSON.stringify(backup)], 'backup.json', {
      type: 'application/json',
    })
  }
  const campo = () => screen.findByLabelText('Arquivo de backup')
  const ids = async () => (await banco.escutas.toArray()).map((e) => e.id)

  it('confirma, baixa uma cópia do estado atual e troca tudo', async () => {
    const novo = await arquivo()
    await banco.escutas.add(escuta('de-agora'))
    const usuario = abrirApp('/configuracoes/backup')
    await usuario.upload(await campo(), novo)

    const dialogo = await screen.findByRole('dialog', {
      name: 'Substituir tudo por este backup?',
    })
    expect(dialogo).toHaveTextContent('1 escuta, 0 jornadas')
    expect(await ids()).toEqual(['de-agora'])

    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Substituir tudo' }),
    )
    expect(
      await screen.findByText(/^Backup importado: 1 escuta/),
    ).toBeInTheDocument()
    expect(await ids()).toEqual(['do-backup'])
    expect(baixados.map((b) => b.nome)).toEqual([
      'discoteca-backup-2026-12-17-antes-de-importar.json',
    ])
    const copia = JSON.parse(await baixados[0].conteudo.text())
    expect(copia.dados.escutas[0].id).toBe('de-agora')
  })

  it('Cancelar não muda nada', async () => {
    const novo = await arquivo()
    const usuario = abrirApp('/configuracoes/backup')
    await usuario.upload(await campo(), novo)
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(await ids()).toEqual([])
    expect(baixados).toEqual([])
  })

  it('arquivo danificado: diz onde, sem perguntar nem mudar nada', async () => {
    const ruim = await arquivo((dados) => {
      dados.escutas = [{ ...escuta('x'), nota: 9 }]
    })
    await banco.escutas.add(escuta('de-agora'))
    const usuario = abrirApp('/configuracoes/backup')
    await usuario.upload(await campo(), ruim)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O backup está danificado (tabela escutas, registro 1, campo nota). Seus dados não mudaram.',
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await ids()).toEqual(['de-agora'])
  })
})

describe('App e avisos (Fase 7)', () => {
  const caixa = () =>
    screen.findByRole('checkbox', {
      name: 'Avisar dos lançamentos com notificação',
    })
  const notificacao = (resposta: NotificationPermission) =>
    vi.stubGlobal(
      'Notification',
      Object.assign(function Notification() {}, {
        permission: 'default',
        requestPermission: vi.fn(async () => resposta),
      }),
    )
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sem o pedido do navegador, explica como instalar', async () => {
    abrirApp()
    expect(
      await screen.findByRole('heading', { name: 'App e avisos' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/no iPhone, "Compartilhar"/)).toBeInTheDocument()
  })

  it('ligar pede a permissão e guarda; desligar guarda também', async () => {
    notificacao('granted')
    const usuario = abrirApp()
    await waitFor(async () => expect(await caixa()).toBeEnabled())
    await usuario.click(await caixa())
    await waitFor(async () => expect(await caixa()).toBeChecked())
    expect((await banco.configuracoes.get('notificarLancamentos'))?.valor).toBe(
      true,
    )
    expect(
      await screen.findByText(/confere os lançamentos quando você abre o app/),
    ).toBeInTheDocument()
    await usuario.click(await caixa())
    await waitFor(async () => expect(await caixa()).not.toBeChecked())
    expect((await banco.configuracoes.get('notificarLancamentos'))?.valor).toBe(
      false,
    )
  })

  it('com a permissão negada, explica e não liga', async () => {
    notificacao('denied')
    const usuario = abrirApp()
    await waitFor(async () => expect(await caixa()).toBeEnabled())
    await usuario.click(await caixa())
    expect(
      await screen.findByText(/bloqueou as notificações/),
    ).toBeInTheDocument()
    expect(await caixa()).not.toBeChecked()
    expect(
      await banco.configuracoes.get('notificarLancamentos'),
    ).toBeUndefined()
  })
})
