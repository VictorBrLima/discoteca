import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import type { Nota } from '../../src/dados/banco'
import {
  EstrelasDeLeitura,
  EstrelasInterativas,
} from '../../src/componentes/Estrelas'

describe('EstrelasDeLeitura', () => {
  it('diz a nota com vírgula, o 0 antigo e a falta de nota', () => {
    const { rerender } = render(<EstrelasDeLeitura nota={3.5} />)
    expect(
      screen.getByRole('img', { name: '3,5 de 5 estrelas' }),
    ).toBeInTheDocument()

    rerender(<EstrelasDeLeitura nota={0} />)
    expect(
      screen.getByRole('img', { name: '0 de 5 estrelas' }),
    ).toBeInTheDocument()

    rerender(<EstrelasDeLeitura nota={undefined} />)
    expect(screen.getByRole('img', { name: 'Sem nota' })).toBeInTheDocument()
  })
})

/** As estrelas com estado, como o diálogo e a tabela vão usar. */
function Nota({ inicial }: { inicial?: Nota }) {
  const [nota, setNota] = useState<Nota | undefined>(inicial)
  return (
    <>
      <span id="rotulo">Nota desta escuta</span>
      <EstrelasInterativas
        valor={nota}
        aoMudar={setNota}
        rotuladoPor="rotulo"
      />
    </>
  )
}

const slider = () => screen.getByRole('slider', { name: 'Nota desta escuta' })
const metade = (valor: number) =>
  document.querySelector<HTMLElement>(`[data-valor="${valor}"]`)!

describe('EstrelasInterativas pelo teclado', () => {
  it('as setas sobem e descem de meia em meia; a primeira vai a 0,5, e abaixo dela fica sem nota', async () => {
    const usuario = userEvent.setup()
    render(<Nota />)
    expect(slider()).toHaveAttribute('aria-valuetext', 'Sem nota')

    slider().focus()
    await usuario.keyboard('{ArrowRight}')
    expect(slider()).toHaveAttribute('aria-valuetext', '0,5 de 5 estrelas')
    await usuario.keyboard('{ArrowUp}')
    expect(slider()).toHaveAttribute('aria-valuetext', '1 de 5 estrelas')
    expect(slider()).toHaveAttribute('aria-valuenow', '1')

    await usuario.keyboard('{ArrowLeft}{ArrowDown}')
    expect(slider()).toHaveAttribute('aria-valuetext', 'Sem nota')
    expect(slider()).not.toHaveAttribute('aria-valuenow')
  })

  it('Home dá 0,5, End dá 5 e Delete tira a nota', async () => {
    const usuario = userEvent.setup()
    render(<Nota inicial={3} />)

    slider().focus()
    await usuario.keyboard('{End}')
    expect(slider()).toHaveAttribute('aria-valuetext', '5 de 5 estrelas')
    await usuario.keyboard('{ArrowRight}')
    expect(slider()).toHaveAttribute('aria-valuetext', '5 de 5 estrelas')
    await usuario.keyboard('{Home}')
    expect(slider()).toHaveAttribute('aria-valuetext', '0,5 de 5 estrelas')
    await usuario.keyboard('{Delete}')
    expect(slider()).toHaveAttribute('aria-valuetext', 'Sem nota')
  })
})

describe('EstrelasInterativas pelo toque', () => {
  it('a metade esquerda dá meia estrela, a direita a estrela inteira', async () => {
    const usuario = userEvent.setup()
    render(<Nota />)

    await usuario.click(metade(3.5))
    expect(slider()).toHaveAttribute('aria-valuetext', '3,5 de 5 estrelas')
    await usuario.click(metade(5))
    expect(slider()).toHaveAttribute('aria-valuetext', '5 de 5 estrelas')
  })

  it('tocar de novo na nota marcada a tira', async () => {
    const usuario = userEvent.setup()
    render(<Nota inicial={4} />)

    await usuario.click(metade(4))
    expect(slider()).toHaveAttribute('aria-valuetext', 'Sem nota')
  })

  it('a primeira meia estrela, tocada de novo, tira a nota, sem passar pelo 0', async () => {
    const usuario = userEvent.setup()
    render(<Nota />)

    await usuario.click(metade(0.5))
    expect(slider()).toHaveAttribute('aria-valuetext', '0,5 de 5 estrelas')
    await usuario.click(metade(0.5))
    expect(slider()).toHaveAttribute('aria-valuetext', 'Sem nota')
  })

  it('do 0 antigo, sai por uma estrela ou pela seta', async () => {
    const usuario = userEvent.setup()
    render(<Nota inicial={0} />)
    expect(slider()).toHaveAttribute('aria-valuemin', '0')

    slider().focus()
    await usuario.keyboard('{ArrowRight}')
    expect(slider()).toHaveAttribute('aria-valuetext', '0,5 de 5 estrelas')
    expect(slider()).toHaveAttribute('aria-valuemin', '0.5')
  })
})
