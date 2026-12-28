// O banco do navegador que não responde (decisão 0109): a tela diz o que houve
// em vez de ficar vazia.
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import {
  ESPERA_PARA_SOLTAR_MS,
  soltarBancosEmSegundoPlano,
} from '../../src/dados/vigiaDoBanco'
import { irPara } from '../endereco'

const AVISO = 'A Discoteca não conseguiu abrir seus dados neste aparelho.'
const PRIMEIRA_ESCUTA = 'Seu perfil começa na primeira escuta'

let banco: BancoDoUsuario
let outraAba: IDBDatabase | undefined
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-banco-parado-${crypto.randomUUID()}`)
})
afterEach(async () => {
  vi.restoreAllMocks()
  outraAba?.close()
  outraAba = undefined
  await banco.delete()
})

function abrirPerfil() {
  irPara('/perfil')
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
}

it('uma aba antiga que segura o banco mostra o aviso, que some quando ela fecha', async () => {
  // A versão 7, de antes das jornadas próprias, numa aba que não responde.
  outraAba = await new Promise<IDBDatabase>((resolver) => {
    const pedido = indexedDB.open(banco.name, 70)
    pedido.onsuccess = () => resolver(pedido.result)
  })
  abrirPerfil()
  expect(
    await screen.findByText(AVISO, undefined, { timeout: 5000 }),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  outraAba.close()
  expect(
    await screen.findByText(PRIMEIRA_ESCUTA, undefined, { timeout: 5000 }),
  ).toBeVisible()
  await waitFor(() => expect(screen.queryByText(AVISO)).toBeNull())
}, 15_000)

it('um banco que falha ao abrir é aberto de novo, e a tela aparece', async () => {
  const abrir = indexedDB.open.bind(indexedDB)
  let falhas = 0
  vi.spyOn(indexedDB, 'open').mockImplementation((nome, versao) => {
    if (nome === banco.name && falhas === 0) {
      falhas++
      throw new DOMException('Internal error', 'InvalidStateError')
    }
    return abrir(nome, versao)
  })
  abrirPerfil()
  expect(await screen.findByText(PRIMEIRA_ESCUTA)).toBeVisible()
  expect(falhas).toBe(1)
  expect(screen.queryByText(AVISO)).toBeNull()
})

it('escondida, a aba solta o banco; de volta, ele abre de novo', async () => {
  const aVista = vi.spyOn(document, 'visibilityState', 'get')
  aVista.mockReturnValue('visible')
  const mudar = (estado: DocumentVisibilityState) => {
    aVista.mockReturnValue(estado)
    document.dispatchEvent(new Event('visibilitychange'))
  }
  const desligar = soltarBancosEmSegundoPlano()
  try {
    abrirPerfil()
    expect(await screen.findByText(PRIMEIRA_ESCUTA)).toBeVisible()
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    mudar('hidden')
    vi.advanceTimersByTime(ESPERA_PARA_SOLTAR_MS - 1)
    expect(banco.isOpen()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(banco.isOpen()).toBe(false)
    // Uma leitura escondida o abre, e a aba o solta de novo.
    await banco.escutas.count()
    expect(banco.isOpen()).toBe(true)
    vi.advanceTimersByTime(ESPERA_PARA_SOLTAR_MS)
    expect(banco.isOpen()).toBe(false)
    vi.useRealTimers()

    mudar('visible')
    await criarRegistro(banco, { persistir: undefined }).registrarEscuta(
      {
        albumId: 'ok',
        titulo: 'OK Computer',
        artista: 'Radiohead',
        artistaId: 'rh',
        ano: 1997,
      },
      { data: '2026-02-10', nota: 5 },
    )
    expect(await screen.findByText('Discos ouvidos')).toBeVisible()
  } finally {
    vi.useRealTimers()
    desligar()
  }
})

it('um banco que só abre depois do aviso traz a tela de volta', async () => {
  const abrir = indexedDB.open.bind(indexedDB)
  let quebrado = true
  vi.spyOn(indexedDB, 'open').mockImplementation((nome, versao) => {
    if (nome === banco.name && quebrado)
      throw new DOMException('Internal error', 'InvalidStateError')
    return abrir(nome, versao)
  })
  abrirPerfil()
  expect(await screen.findByText(AVISO)).toBeVisible()
  quebrado = false
  document.dispatchEvent(new Event('visibilitychange'))
  expect(await screen.findByText(PRIMEIRA_ESCUTA)).toBeVisible()
  await waitFor(() => expect(screen.queryByText(AVISO)).toBeNull())
})
