import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { ContextoAvisos } from '../../src/componentes/avisos'
import { ContextoAmbiente } from '../../src/contextoAmbiente'
import { CompartilharDisco } from '../../src/telas/album/CompartilharDisco'
import { desenharCartaz } from '../../src/telas/album/desenharCartaz'

// O jsdom não desenha: a imagem em si fica para as capturas.
vi.mock('../../src/telas/album/desenharCartaz', () => ({
  LARGURA: 1080,
  ALTURA: 1350,
  carregarCapa: vi.fn(async () => null),
  desenharCartaz: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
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

function abrir(extra: { resenha?: string; edicao?: string } = {}) {
  // Antes do render: o userEvent troca a área de transferência.
  const usuario = userEvent.setup()
  render(
    <ContextoAmbiente value={ambienteDoModo('production')}>
      <ContextoAvisos value={avisar}>
        <CompartilharDisco
          retrato={retrato}
          edicao={extra.edicao ?? null}
          nota={4.5}
          resenha={extra.resenha}
          aoFechar={() => {}}
        />
      </ContextoAvisos>
    </ContextoAmbiente>,
  )
  return usuario
}
const ultimoDesenho = () => vi.mocked(desenharCartaz).mock.lastCall![0]

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'canShare')
})

describe('compartilhar um disco (decisão 0062)', () => {
  it('mostra a imagem com a nota e a resenha, que a pessoa pode tirar', async () => {
    const usuario = abrir({ resenha: 'Frio, depois não.' })
    await screen.findByRole('img', {
      name: 'Imagem para compartilhar: OK Computer, de Radiohead, 1997, 4,5 de 5 estrelas, com a sua resenha',
    })
    expect(ultimoDesenho()).toMatchObject({
      nota: 4.5,
      resenha: 'Frio, depois não.',
    })

    await usuario.click(screen.getByLabelText('Mostrar minha resenha'))
    await usuario.click(screen.getByLabelText('Mostrar minha nota'))
    await screen.findByRole('img', {
      name: 'Imagem para compartilhar: OK Computer, de Radiohead, 1997',
    })
    expect(ultimoDesenho()).toMatchObject({
      nota: undefined,
      resenha: undefined,
    })
  })

  it('o link copiado é o do disco, com a edição do endereço', async () => {
    const usuario = abrir({ edicao: 'e1' })
    expect(screen.queryByLabelText('Mostrar minha resenha')).toBeNull()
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
    await usuario.click(
      await screen.findByRole('button', { name: 'Compartilhar imagem' }),
    )
    await waitFor(() => expect(share).toHaveBeenCalledOnce())
    const { files, text } = share.mock.lastCall![0]
    expect(files![0].name).toBe('ok-computer.png')
    expect(text).toBe(`${location.origin}/discoteca/album/d1`)
  })

  it('sem conseguir desenhar, avisa e o link continua', async () => {
    vi.mocked(desenharCartaz).mockRejectedValueOnce(new Error('sem canvas'))
    abrir()
    expect(await screen.findByText(/Não deu para fazer a imagem/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Baixar imagem' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeEnabled()
  })
})
