import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario, type Escuta } from '../../src/dados/banco'
import { ehIphone, enderecoDoApk, precisaDoApk } from '../../src/pwa/instalar'
import { criarRoteador } from '../../src/rotas'
import { servidor } from '../msw/servidor'
import { irPara, rotaAtual } from '../endereco'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const NO_INSTAGRAM =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0'
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'

let banco: BancoDoUsuario
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-instalar-${crypto.randomUUID()}`)
  servidor.use(
    http.get(/^https:/, () => HttpResponse.json({}, { status: 404 })),
  )
})
afterEach(async () => {
  vi.restoreAllMocks()
  await banco.delete()
})

const escuta = (n: number): Escuta => ({
  id: `escuta-${n}`,
  albumId: `album-${n}`,
  data: '2026-12-20',
  retrato: {
    albumId: `album-${n}`,
    titulo: `Disco ${n}`,
    artista: 'Artista',
    artistaId: 'artista',
    ano: 1997,
  },
  criadoEm: '2026-12-20T12:00:00.000Z',
  alteradoEm: '2026-12-20T12:00:00.000Z',
})

function abrir(rota = '/') {
  irPara(rota)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
  return userEvent.setup()
}

const convite = () =>
  screen.queryByRole('complementary', { name: 'Instalar a Discoteca' })

describe('o convite para instalar', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
  })

  it('chega com a segunda escuta e mostra os passos do iPhone', async () => {
    await banco.escutas.add(escuta(1))
    const usuario = abrir()
    await screen.findByRole('heading', { name: 'Sua discoteca' })
    expect(convite()).not.toBeInTheDocument()

    await act(() => banco.escutas.add(escuta(2)))
    await waitFor(() => expect(convite()).toBeInTheDocument())
    await usuario.click(
      screen.getByRole('button', { name: 'Ver como instalar' }),
    )
    expect(screen.getByText('Adicionar à Tela de Início')).toBeInTheDocument()
  })

  it('não volta depois do "Agora não"', async () => {
    await banco.escutas.bulkAdd([escuta(1), escuta(2)])
    const usuario = abrir()
    await waitFor(() => expect(convite()).toBeInTheDocument())
    await usuario.click(screen.getByRole('button', { name: 'Agora não' }))
    await waitFor(() => expect(convite()).not.toBeInTheDocument())
    expect((await banco.configuracoes.get('conviteParaInstalar'))?.valor).toBe(
      'dispensado',
    )
  })
})

describe('os passos do iPhone', () => {
  it('valem para o iPhone e o iPad, não para o Mac nem dentro de outro app', () => {
    const eh = (userAgent: string, maxTouchPoints: number) =>
      ehIphone({ userAgent, maxTouchPoints })
    expect(eh(IPHONE, 5)).toBe(true)
    expect(eh(MAC, 5)).toBe(true)
    expect(eh(MAC, 0)).toBe(false)
    expect(eh(NO_INSTAGRAM, 5)).toBe(false)
  })
})

describe('o .apk', () => {
  const FIREFOX =
    'Mozilla/5.0 (Android 16; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0'

  it('é para o Android sem o pedido de instalação do navegador', () => {
    expect(precisaDoApk({ userAgent: FIREFOX }, false)).toBe(true)
    expect(precisaDoApk({ userAgent: FIREFOX }, true)).toBe(false)
    expect(precisaDoApk({ userAgent: IPHONE }, false)).toBe(false)
    expect(precisaDoApk({ userAgent: MAC }, false)).toBe(false)
  })

  it.each(['production', 'qa'])('o arquivo de %s existe', (modo) => {
    const { base } = ambienteDoModo(modo)
    const arquivo = enderecoDoApk(ambienteDoModo(modo)).slice(base.length)
    expect(Object.keys(import.meta.glob('../../public/app/*.apk'))).toContain(
      `../../public/${arquivo}`,
    )
  })
})

describe('os atalhos do ícone', () => {
  it('Registrar escuta abre a escolha do disco e sai do endereço', async () => {
    abrir('/?atalho=registrar')
    expect(
      await screen.findByRole('dialog', { name: 'Registrar escuta' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(rotaAtual()).toBe('/'))
  })

  it('Buscar abre com o campo em foco', async () => {
    abrir('/explorar?atalho=buscar')
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus())
    await waitFor(() => expect(rotaAtual()).toBe('/explorar'))
  })
})

describe('Voltar', () => {
  it.each([
    ['/regras', 'Voltar para Início'],
    ['/privacidade', 'Voltar para Início'],
    ['/fontes', 'Voltar para Início'],
    ['/numeros', 'Voltar para Perfil'],
  ])('%s tem saída para quem entra direto', async (rota, nome) => {
    abrir(rota)
    expect(await screen.findByRole('link', { name: nome })).toBeInTheDocument()
  })
})
