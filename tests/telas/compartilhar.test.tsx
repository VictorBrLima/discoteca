import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { ContextoAvisos } from '../../src/componentes/avisos'
import { ContextoAmbiente } from '../../src/contextoAmbiente'
import type { Nota } from '../../src/dados/banco'
import { CompartilharDisco } from '../../src/telas/album/CompartilharDisco'
import { gerarPng, pintarCartaz } from '../../src/telas/album/desenharCartaz'

// O jsdom não desenha: a imagem em si fica para o Playwright e as capturas.
vi.mock('../../src/telas/album/desenharCartaz', () => ({
  LARGURA: 1080,
  ALTURA: 1920,
  carregarCapa: vi.fn(async () => null),
  coresDaCapa: () => ({ cheia: 'red', escura: 'black' }),
  fundoEmCss: () => 'red',
  pintarCartaz: vi.fn(async () => {}),
  gerarPng: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
}))

const retrato = {
  albumId: 'd1',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'a1',
  ano: 1997,
  data: '1997-05-21',
}
const avisar = vi.fn()

function abrir(extra: { nota?: Nota; resenha?: string; edicao?: string } = {}) {
  // Antes do render: o userEvent troca a área de transferência.
  const usuario = userEvent.setup()
  render(
    <ContextoAmbiente value={ambienteDoModo('production')}>
      <ContextoAvisos value={avisar}>
        <CompartilharDisco
          retrato={retrato}
          edicao={extra.edicao ?? null}
          nota={extra.nota}
          resenha={extra.resenha}
          aoFechar={() => {}}
        />
      </ContextoAvisos>
    </ContextoAmbiente>,
  )
  return usuario
}
const pintados = () =>
  vi
    .mocked(pintarCartaz)
    .mock.calls.map(([, modelo, , , fundo]) => `${modelo}/${fundo}`)
const daImagem = 'Imagem para compartilhar: OK Computer, de Radiohead, 1997'

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
  window.matchMedia ??= vi.fn(() => ({ matches: false })) as never
})
afterEach(() => {
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'canShare')
})

describe('compartilhar um disco (decisões 0062 e 0094)', () => {
  it('abre na nota, e a pessoa troca o modelo e a cor', async () => {
    const usuario = abrir({ nota: 4.5, resenha: 'Frio, depois não.' })
    expect(
      screen.getByRole('img', { name: `${daImagem}, 4,5 de 5 estrelas` }),
    ).toBeVisible()
    expect(screen.getByRole('radio', { name: 'Nota' })).toBeChecked()
    await waitFor(() =>
      expect(pintados()).toEqual(['capa/cor', 'nota/cor', 'resenha/cor']),
    )

    await usuario.click(screen.getByRole('radio', { name: 'Resenha' }))
    expect(
      screen.getByRole('img', {
        name: `${daImagem}, 4,5 de 5 estrelas, com a sua resenha`,
      }),
    ).toBeVisible()

    await usuario.click(screen.getByRole('radio', { name: 'Capa' }))
    expect(screen.getByRole('img', { name: daImagem })).toBeVisible()

    await usuario.click(
      screen.getByRole('radio', { name: 'Azul da Discoteca' }),
    )
    await waitFor(() => expect(pintados()).toContain('capa/cobalto'))
  })

  it('só oferece o que o disco tem', () => {
    abrir({ resenha: '  ' })
    expect(screen.getByRole('img', { name: daImagem })).toBeVisible()
    for (const nome of ['Capa', 'Nota', 'Resenha'])
      expect(screen.queryByRole('radio', { name: nome })).toBeNull()
  })

  it('manda o modelo escolhido, e não o que veio antes', async () => {
    const usuario = abrir({ nota: 5 })
    const baixar = screen.getByRole('button', { name: 'Baixar imagem' })
    await waitFor(() => expect(baixar).toBeEnabled())
    // A imagem nova ainda não ficou pronta: o botão espera por ela.
    vi.mocked(gerarPng).mockReturnValueOnce(new Promise(() => {}))
    await usuario.click(screen.getByRole('radio', { name: 'Capa' }))
    expect(baixar).toBeDisabled()
  })

  it('fecha com um toque na alça ou no fundo, e não ao arrastar para fora', async () => {
    const usuario = abrir()
    const folha = screen.getByRole<HTMLDialogElement>('dialog')
    folha.getBoundingClientRect = () => new DOMRect(0, 200, 390, 600)
    const clicar = (de: number, ate: number) => {
      fireEvent.pointerDown(folha, { clientX: 100, clientY: de })
      fireEvent.click(folha, { clientX: 100, clientY: ate })
    }
    clicar(300, 50)
    expect(folha.open).toBe(true)
    clicar(50, 50)
    expect(folha.open).toBe(false)

    folha.showModal()
    Element.prototype.setPointerCapture ??= () => {}
    await usuario.click(screen.getAllByRole('button', { name: 'Fechar' })[0])
    expect(folha.open).toBe(false)
  })

  it('o link copiado é o do disco, com a edição do endereço', async () => {
    const usuario = abrir({ edicao: 'e1' })
    await usuario.click(screen.getByRole('button', { name: 'Copiar link' }))
    expect(await navigator.clipboard.readText()).toBe(
      `${location.origin}/discoteca/album/d1?edicao=e1`,
    )
    expect(avisar).toHaveBeenCalledWith({ texto: 'Link copiado.' })
  })

  it('onde o aparelho compartilha arquivos, manda a imagem com o link', async () => {
    const share = vi.fn(async (_: ShareData) => {})
    Object.assign(navigator, { share, canShare: () => true })
    const usuario = abrir()
    const enviar = screen.getByRole('button', { name: 'Enviar para…' })
    await waitFor(() => expect(enviar).toBeEnabled())
    await usuario.click(enviar)
    await waitFor(() => expect(share).toHaveBeenCalledOnce())
    const { files, text } = share.mock.lastCall![0]
    expect(files![0].name).toBe('ok-computer.png')
    expect(text).toBe(`${location.origin}/discoteca/album/d1`)
  })

  it('onde o navegador só manda texto, manda o link', async () => {
    const share = vi.fn(async (_: ShareData) => {})
    Object.assign(navigator, { share, canShare: () => false })
    const usuario = abrir()
    await usuario.click(screen.getByRole('button', { name: 'Enviar link…' }))
    expect(share).toHaveBeenCalledWith({
      title: 'OK Computer',
      url: `${location.origin}/discoteca/album/d1`,
    })
  })

  it('onde o navegador não manda nada, leva o link ao WhatsApp', () => {
    abrir()
    const endereco = new URL(
      screen
        .getByRole<HTMLAnchorElement>('link', { name: 'Link no WhatsApp' })
        .getAttribute('href')!,
    )
    expect(endereco.hostname).toBe('wa.me')
    expect(endereco.searchParams.get('text')).toBe(
      `OK Computer, de Radiohead: ${location.origin}/discoteca/album/d1`,
    )
  })

  it('sem conseguir desenhar, avisa e o link continua', async () => {
    vi.mocked(pintarCartaz).mockRejectedValueOnce(new Error('sem canvas'))
    abrir()
    expect(await screen.findByText(/Não deu para fazer a imagem/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Enviar para…' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Baixar imagem' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeEnabled()
  })
})
