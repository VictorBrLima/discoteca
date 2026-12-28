import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Capa } from '../../src/componentes/Capa'
import { FotoDoArtista } from '../../src/componentes/FotoDoArtista'

describe('o degradê enquanto a imagem não chega (decisão 0055)', () => {
  it.each([
    ['a capa', <Capa titulo="Nó na Orelha" releaseGroup="no-na-orelha" />],
    ['a foto', <FotoDoArtista nome="Criolo" foto="Criolo.jpg" />],
  ])('%s mostra o degradê até carregar', (_, elemento) => {
    const { container } = render(elemento)
    const imagem = container.querySelector('img')!
    expect(imagem).toHaveClass('esqueleto')
    fireEvent.load(imagem)
    expect(imagem).not.toHaveClass('esqueleto')
  })

  it('outro disco no mesmo lugar espera de novo', () => {
    const { container, rerender } = render(<Capa titulo="A" releaseGroup="a" />)
    const imagem = () => container.querySelector('img')!
    fireEvent.load(imagem())
    rerender(<Capa titulo="B" releaseGroup="b" />)
    expect(imagem()).toHaveClass('esqueleto')
  })
})
