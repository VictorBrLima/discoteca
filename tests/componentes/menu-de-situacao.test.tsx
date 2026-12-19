import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MenuDeSituacao } from '../../src/componentes/MenuDeSituacao'
import type { Situacao } from '../../src/dominio/registro'

function montar(situacao: Situacao | undefined) {
  const acoes = {
    aoGuardar: vi.fn(),
    aoRegistrar: vi.fn(),
    aoEditarUltima: vi.fn(),
  }
  render(
    <>
      <MenuDeSituacao titulo="OK Computer" situacao={situacao} {...acoes} />
      <p>Fora do menu</p>
    </>,
  )
  return { usuario: userEvent.setup(), ...acoes }
}

const gatilho = () =>
  screen.getByRole('button', { name: /^Situação de OK Computer/ })
const menu = () => screen.getByRole('menu', { name: 'Situação de OK Computer' })
const opcao = (nome: string) =>
  screen.getByRole('menuitemradio', { name: nome })
const item = (nome: string) => screen.getByRole('menuitem', { name: nome })

describe('MenuDeSituacao num disco ainda não ouvido', () => {
  it('o botão diz a situação; o menu marca a atual', async () => {
    const { usuario } = montar('quero-ouvir')

    expect(gatilho()).toHaveAccessibleName(
      'Situação de OK Computer: Quero ouvir',
    )
    expect(gatilho()).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(gatilho())

    expect(gatilho()).toHaveAttribute('aria-expanded', 'true')
    expect(opcao('Quero ouvir')).toHaveAttribute('aria-checked', 'true')
    expect(opcao('Ouvindo')).toHaveAttribute('aria-checked', 'false')
    expect(opcao('Abandonado')).toBeInTheDocument()
    expect(opcao('Sem situação')).toHaveAttribute('aria-checked', 'false')
    expect(item('Ouvido: registrar a escuta')).toBeInTheDocument()
    expect(opcao('Quero ouvir')).toHaveFocus()
  })

  it('escolher guarda a situação, fecha o menu e devolve o foco ao botão', async () => {
    const { usuario, aoGuardar } = montar(undefined)

    expect(gatilho()).toHaveAccessibleName(
      'Situação de OK Computer: Sem situação',
    )
    await usuario.click(gatilho())
    await usuario.click(opcao('Ouvindo'))

    expect(aoGuardar).toHaveBeenCalledWith('ouvindo')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(gatilho()).toHaveFocus()
  })

  it('Sem situação tira a situação guardada', async () => {
    const { usuario, aoGuardar } = montar('abandonado')

    await usuario.click(gatilho())
    await usuario.click(opcao('Sem situação'))

    expect(aoGuardar).toHaveBeenCalledWith(undefined)
  })

  it('Ouvido abre o registro da escuta, sem guardar situação', async () => {
    const { usuario, aoGuardar, aoRegistrar } = montar('ouvindo')

    await usuario.click(gatilho())
    await usuario.click(item('Ouvido: registrar a escuta'))

    expect(aoRegistrar).toHaveBeenCalledTimes(1)
    expect(aoGuardar).not.toHaveBeenCalled()
  })
})

describe('MenuDeSituacao num disco Ouvido', () => {
  it('explica de onde vem o Ouvido e como mudar', async () => {
    const { usuario } = montar('ouvido')

    await usuario.click(gatilho())

    expect(menu()).toHaveAccessibleDescription(
      'Ouvido vem das suas escutas. Para mudar, apague a escuta.',
    )
  })

  it('oferece só a reescuta e a edição da última escuta', async () => {
    const { usuario, aoRegistrar, aoEditarUltima } = montar('ouvido')

    expect(gatilho()).toHaveAccessibleName('Situação de OK Computer: Ouvido')
    await usuario.click(gatilho())

    expect(screen.queryAllByRole('menuitemradio')).toHaveLength(0)
    await usuario.click(item('Registrar reescuta'))
    expect(aoRegistrar).toHaveBeenCalledTimes(1)

    await usuario.click(gatilho())
    await usuario.click(item('Editar a última escuta'))
    expect(aoEditarUltima).toHaveBeenCalledTimes(1)
  })
})

describe('MenuDeSituacao pelo teclado', () => {
  it('seta para baixo abre; as setas andam em círculo; Home e End vão às pontas', async () => {
    const { usuario } = montar(undefined)

    gatilho().focus()
    await usuario.keyboard('{ArrowDown}')
    expect(menu()).toBeInTheDocument()
    expect(opcao('Sem situação')).toHaveFocus()

    await usuario.keyboard('{ArrowDown}')
    expect(opcao('Quero ouvir')).toHaveFocus()
    await usuario.keyboard('{ArrowUp}')
    expect(opcao('Sem situação')).toHaveFocus()
    await usuario.keyboard('{Home}')
    expect(opcao('Quero ouvir')).toHaveFocus()
    await usuario.keyboard('{End}')
    expect(opcao('Sem situação')).toHaveFocus()
  })

  it('Enter escolhe; Esc fecha sem escolher e devolve o foco', async () => {
    const { usuario, aoGuardar } = montar(undefined)

    gatilho().focus()
    await usuario.keyboard('{Enter}')
    await usuario.keyboard('{Home}{Enter}')
    expect(aoGuardar).toHaveBeenCalledWith('quero-ouvir')

    await usuario.keyboard('{Enter}{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(gatilho()).toHaveFocus()
    expect(aoGuardar).toHaveBeenCalledTimes(1)
  })

  it('clicar fora fecha o menu', async () => {
    const { usuario } = montar(undefined)

    await usuario.click(gatilho())
    await usuario.click(screen.getByText('Fora do menu'))

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
