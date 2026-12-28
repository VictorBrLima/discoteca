import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { FotoComoLP } from '../../src/componentes/FotoComoLP'
import { FotoDoArtista } from '../../src/componentes/FotoDoArtista'
import { chaveDaFoto } from '../../src/componentes/enquadramento'

vi.mock('../../src/dados/enquadramentos.json', () => ({
  default: {
    // Rosto no alto de uma foto em pé de 1000 × 1500.
    ba1ecd24: [250, 100, 500, 1500],
    // Vista pelo script, sem rosto.
    bc97b159: 0,
  },
}))

const COM_ROSTO = 'Criolo.jpg'
const SEM_ROSTO = 'Palco.jpg'

const imagem = (elemento: React.ReactElement) =>
  render(elemento).container.querySelector('img')!

it('a chave é a mesma que o script grava, com acento e tudo', () => {
  expect(chaveDaFoto('João Gilberto.jpg')).toBe('b9659502')
})

it.each([
  [
    'na foto redonda',
    <FotoDoArtista key="foto" nome="Criolo" foto={COM_ROSTO} />,
  ],
  [
    'no LP',
    <FotoComoLP key="lp" nome="Criolo" foto={COM_ROSTO} largura={44} />,
  ],
])('%s, o corte põe o rosto no meio e pede a foto maior', (_, elemento) => {
  const img = imagem(elemento)
  expect(img).toHaveStyle({
    width: '200%',
    left: '-50%',
    top: '-20%',
    aspectRatio: '1000 / 1500',
  })
  // 88px mostrados são metade da largura da foto.
  expect(img.src).toMatch(/\?width=176$/)
})

it('sem rosto ou fora da tabela, vale a parte de cima da foto', () => {
  for (const foto of [SEM_ROSTO, 'Nova.jpg']) {
    const img = imagem(<FotoDoArtista nome="Criolo" foto={foto} />)
    expect(img).toHaveClass('object-cover', 'object-[50%_12%]')
    expect(img.src).toMatch(/\?width=88$/)
  }
})
