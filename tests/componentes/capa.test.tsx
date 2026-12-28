import { fireEvent, render, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Capas } from '../../src/api/capas'
import {
  ContextoBusca,
  useFontesDaBusca,
} from '../../src/componentes/busca/fontes'
import { Capa } from '../../src/componentes/Capa'

function ComCapas({ capas }: { capas: Capas }) {
  const fontes = useFontesDaBusca()
  return (
    <ContextoBusca value={{ ...fontes, capas }}>
      <Capa titulo="Nó na Orelha" releaseGroup="disco" />
    </ContextoBusca>
  )
}
const respondendo = (caminho: string | null | undefined): Capas => ({
  ligadas: true,
  conhecida: () => undefined,
  buscar: async () => caminho,
})
const CAA = 'https://coverartarchive.org/release-group/disco/front-250'

describe('de onde vem a capa (0077)', () => {
  it('do endereço direto; se ele falha, do Cover Art Archive; depois, as iniciais', async () => {
    const { container } = render(<ComCapas capas={respondendo('mbid-x/y')} />)
    const imagem = () => container.querySelector('img')
    expect(imagem()).toBeNull()
    expect(container.querySelector('.esqueleto')).not.toBeNull()
    await waitFor(() =>
      expect(imagem()?.src).toBe(
        'https://archive.org/download/mbid-x/y_thumb250.jpg',
      ),
    )
    fireEvent.error(imagem()!)
    expect(imagem()?.src).toBe(CAA)
    fireEvent.error(imagem()!)
    expect(imagem()).toBeNull()
    expect(container).toHaveTextContent('NN')
  })

  it('do Cover Art Archive, quando o servidor ainda não sabe', async () => {
    const { container } = render(<ComCapas capas={respondendo(undefined)} />)
    await waitFor(() => expect(container.querySelector('img')?.src).toBe(CAA))
  })

  it('sem capa, as iniciais na hora', async () => {
    const { container } = render(<ComCapas capas={respondendo(null)} />)
    await waitFor(() => expect(container).toHaveTextContent('NN'))
    expect(container.querySelector('img')).toBeNull()
  })
})
