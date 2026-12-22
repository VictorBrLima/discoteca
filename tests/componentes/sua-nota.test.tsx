import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProvedorDeAvisos } from '../../src/componentes/ProvedorDeAvisos'
import { SuaNota } from '../../src/componentes/SuaNota'
import type { Nota } from '../../src/dados/banco'

function montar(nota: Nota | undefined) {
  const desfazeres: ReturnType<typeof vi.fn>[] = []
  const aoSalvar = vi.fn(async () => {
    const desfazer = vi.fn(async () => {})
    desfazeres.push(desfazer)
    return desfazer
  })
  render(
    <ProvedorDeAvisos>
      <SuaNota
        albumId="ok-computer"
        titulo="OK Computer"
        nota={nota}
        aoSalvar={aoSalvar}
      />
      <p>Fora do painel</p>
      <a href="#depois">Depois</a>
    </ProvedorDeAvisos>,
  )
  return { usuario: userEvent.setup(), aoSalvar, desfazeres }
}

const gatilho = () =>
  screen.getByRole('button', { name: /^Sua nota de OK Computer/ })
const painel = () =>
  screen.queryByRole('dialog', { name: 'Sua nota de OK Computer' })
const slider = () => screen.getByRole('slider', { name: /Sua nota/ })
const meiaEstrela = (valor: number) =>
  painel()!.querySelector<HTMLElement>(`[data-valor="${valor}"]`)!

describe('SuaNota', () => {
  it('o botão diz a nota, ou que não há nota', () => {
    montar(3.5)
    expect(gatilho()).toHaveAccessibleName(
      'Sua nota de OK Computer: 3,5 de 5 estrelas',
    )
    expect(gatilho()).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('sem nota, o botão diz isso', () => {
    montar(undefined)
    expect(gatilho()).toHaveAccessibleName('Sua nota de OK Computer: Sem nota')
  })

  it('abre o painel com as estrelas grandes e o foco nelas', async () => {
    const { usuario } = montar(3)

    await usuario.click(gatilho())

    expect(painel()).toBeInTheDocument()
    expect(gatilho()).toHaveAttribute('aria-expanded', 'true')
    expect(slider()).toHaveFocus()
    expect(slider()).toHaveAttribute('aria-valuenow', '3')
  })

  it('o toque numa estrela salva, fecha o painel e avisa com Desfazer', async () => {
    const { usuario, aoSalvar, desfazeres } = montar(3)
    await usuario.click(gatilho())

    await usuario.click(meiaEstrela(4))

    expect(aoSalvar).toHaveBeenCalledWith(4)
    expect(painel()).not.toBeInTheDocument()
    expect(gatilho()).toHaveFocus()
    expect(
      await screen.findByText('Sua nota de OK Computer: 4.'),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(desfazeres[0]).toHaveBeenCalledOnce()
  })

  it('no teclado, cada passo salva; o Desfazer volta a nota de quando abriu', async () => {
    const { usuario, aoSalvar, desfazeres } = montar(3)
    await usuario.click(gatilho())

    await usuario.keyboard('{ArrowRight}{ArrowRight}')

    expect(aoSalvar.mock.calls).toEqual([[3.5], [4]])
    expect(painel()).toBeInTheDocument()
    expect(
      await screen.findByText('Sua nota de OK Computer: 4.'),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    // Do último passo ao primeiro: cada um só volta o que ele mudou.
    await waitFor(() => expect(desfazeres[0]).toHaveBeenCalledOnce())
    expect(desfazeres[1]).toHaveBeenCalledOnce()
    expect(desfazeres[1].mock.invocationCallOrder[0]).toBeLessThan(
      desfazeres[0].mock.invocationCallOrder[0],
    )
  })

  it('Ctrl+Z com o painel aberto volta as estrelas à nota de antes', async () => {
    const { usuario } = montar(3)
    await usuario.click(gatilho())
    await usuario.keyboard('{ArrowRight}')
    await screen.findByText('Sua nota de OK Computer: 3,5.')

    await usuario.keyboard('{Control>}z{/Control}')

    await waitFor(() => expect(slider()).toHaveAttribute('aria-valuenow', '3'))
  })

  it('Dar 0 e Tirar nota salvam e fecham o painel, com Enter também', async () => {
    const { usuario, aoSalvar } = montar(3)
    await usuario.click(gatilho())
    await usuario.click(screen.getByRole('button', { name: 'Dar 0' }))
    expect(aoSalvar).toHaveBeenLastCalledWith(0)
    expect(painel()).not.toBeInTheDocument()
    expect(gatilho()).toHaveFocus()

    await usuario.click(gatilho())
    screen.getByRole('button', { name: 'Tirar nota' }).focus()
    await usuario.keyboard('{Enter}')
    expect(aoSalvar).toHaveBeenLastCalledWith(undefined)
    expect(painel()).not.toBeInTheDocument()
  })

  it('só oferece o que muda a nota: sem nota, não há o que tirar', async () => {
    const { usuario } = montar(undefined)
    await usuario.click(gatilho())
    expect(
      screen.queryByRole('button', { name: 'Tirar nota' }),
    ).not.toBeInTheDocument()

    await usuario.keyboard('{Home}')
    expect(
      screen.queryByRole('button', { name: 'Dar 0' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tirar nota' })).toBeVisible()
  })

  it('tirar a nota avisa que ela saiu', async () => {
    const { usuario, aoSalvar } = montar(3)
    await usuario.click(gatilho())

    await usuario.keyboard('{Delete}')

    expect(aoSalvar).toHaveBeenCalledWith(undefined)
    expect(
      await screen.findByText('Nota tirada de OK Computer.'),
    ).toBeInTheDocument()
  })

  it('Esc e Enter fecham e devolvem o foco; clicar fora fecha', async () => {
    const { usuario } = montar(3)
    await usuario.click(gatilho())
    await usuario.keyboard('{Escape}')
    expect(painel()).not.toBeInTheDocument()
    expect(gatilho()).toHaveFocus()

    await usuario.click(gatilho())
    await usuario.keyboard('{Enter}')
    expect(painel()).not.toBeInTheDocument()
    expect(gatilho()).toHaveFocus()

    await usuario.click(gatilho())
    await usuario.click(screen.getByText('Fora do painel'))
    expect(painel()).not.toBeInTheDocument()
  })

  it('clicar de novo no botão fecha o painel, em vez de reabrir', async () => {
    const { usuario } = montar(3)
    await usuario.click(gatilho())
    expect(painel()).toBeInTheDocument()

    await usuario.click(gatilho())

    expect(painel()).not.toBeInTheDocument()
  })

  it('o Tab para fora do painel o fecha', async () => {
    const { usuario } = montar(undefined)
    await usuario.click(gatilho())

    await usuario.tab({ shift: true })
    expect(gatilho()).toHaveFocus()
    act(() => screen.getByRole('link', { name: 'Depois' }).focus())

    expect(painel()).not.toBeInTheDocument()
  })

  it('se a gravação falha, avisa sem Desfazer', async () => {
    const { usuario, aoSalvar } = montar(3)
    aoSalvar.mockRejectedValueOnce(new Error('falhou'))
    await usuario.click(gatilho())

    await usuario.keyboard('{ArrowRight}')

    expect(
      await screen.findByText('Não deu para salvar a nota. Tente de novo.'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Desfazer' }),
      ).not.toBeInTheDocument(),
    )
  })
})
