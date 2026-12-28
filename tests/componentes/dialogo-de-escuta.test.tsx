import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DialogoDeEscuta } from '../../src/componentes/DialogoDeEscuta'
import type { RetratoDeAlbum } from '../../src/dados/banco'
import { RecusaDoRegistro } from '../../src/dados/registro'

const OK_COMPUTER: RetratoDeAlbum = {
  albumId: 'b1392450-e666-3926-a536-22c65f834433',
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
  ano: 1997,
}
const HOJE = '2026-12-17'

type Props = ComponentProps<typeof DialogoDeEscuta>

function abrir(props: Partial<Props> = {}) {
  const acoes = {
    aoSalvar: vi.fn<Props['aoSalvar']>(() => Promise.resolve()),
    aoExcluir: vi.fn<NonNullable<Props['aoExcluir']>>(() => Promise.resolve()),
    aoFechar: vi.fn(),
  }
  render(
    <DialogoDeEscuta
      modo="registrar"
      retrato={OK_COMPUTER}
      hoje={HOJE}
      umaNotaSo={false}
      {...acoes}
      {...props}
    />,
  )
  return { usuario: userEvent.setup(), ...acoes }
}

const dialogo = () => screen.getByRole('dialog')
const data = () => screen.getByLabelText('Quando você ouviu')
const trocarODia = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Trocar o dia' }))
const resenha = () => screen.getByLabelText(/Resenha/)
const estrelas = () => screen.getByRole('slider', { name: 'Nota desta escuta' })
const botao = (nome: string) => screen.getByRole('button', { name: nome })

describe('DialogoDeEscuta, registrar', () => {
  it('abre com o disco, o dia de hoje, sem nota e sem resenha', () => {
    abrir()

    expect(dialogo()).toHaveAccessibleName('Registrar escuta')
    expect(dialogo()).toHaveAccessibleDescription(
      'OK Computer · Radiohead, 1997',
    )
    expect(screen.getByText('Hoje')).toBeInTheDocument()
    expect(estrelas()).toHaveAttribute('aria-valuetext', 'Sem nota')
    // A nota é o que se veio dar (decisão 0053).
    expect(estrelas()).toHaveFocus()
    expect(resenha()).toHaveValue('')
    expect(
      screen.queryByRole('button', { name: 'Excluir escuta' }),
    ).not.toBeInTheDocument()
  })

  it('Trocar abre o campo do dia, com o foco nele e hoje como limite', () => {
    abrir()
    trocarODia()
    expect(data()).toHaveFocus()
    expect(data()).toHaveValue(HOJE)
    expect(data()).toHaveAttribute('max', HOJE)
  })

  it('Salvar escuta sem nota envia só o dia', async () => {
    const { usuario, aoSalvar, aoFechar } = abrir()

    await usuario.click(botao('Salvar escuta'))

    expect(aoSalvar).toHaveBeenCalledWith({ data: HOJE })
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })

  it('envia o dia escolhido, a nota e a resenha, com o contador', async () => {
    const { usuario, aoSalvar } = abrir()

    trocarODia()
    fireEvent.change(data(), { target: { value: '2026-12-10' } })
    estrelas().focus()
    await usuario.keyboard('{End}{ArrowLeft}')
    await usuario.type(resenha(), 'Paranoid Android ainda assusta.')
    expect(screen.getByText('31 caracteres')).toBeInTheDocument()
    await usuario.click(botao('Salvar escuta'))

    expect(aoSalvar).toHaveBeenCalledWith({
      data: '2026-12-10',
      nota: 4.5,
      resenha: 'Paranoid Android ainda assusta.',
    })
  })

  it('a menor nota do teclado é 0,5', async () => {
    const { usuario, aoSalvar } = abrir()

    estrelas().focus()
    await usuario.keyboard('{Home}')
    await usuario.click(botao('Salvar escuta'))

    expect(aoSalvar).toHaveBeenCalledWith({ data: HOJE, nota: 0.5 })
  })

  it('dia no futuro não salva e diz por quê', async () => {
    const { usuario, aoSalvar, aoFechar } = abrir()

    trocarODia()
    fireEvent.change(data(), { target: { value: '2026-12-18' } })
    await usuario.click(botao('Salvar escuta'))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'A data da escuta não pode ser no futuro.',
    )
    expect(aoSalvar).not.toHaveBeenCalled()
    expect(aoFechar).not.toHaveBeenCalled()
  })

  it('sem dia, pede para escolher', async () => {
    const { usuario, aoSalvar } = abrir()

    trocarODia()
    fireEvent.change(data(), { target: { value: '' } })
    await usuario.click(botao('Salvar escuta'))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escolha o dia em que você ouviu.',
    )
    expect(aoSalvar).not.toHaveBeenCalled()
  })

  it('a resenha não tem limite, e a caixa amplia sem perder o texto', async () => {
    const { usuario, aoSalvar } = abrir()
    const longa = 'a'.repeat(5000)

    fireEvent.change(resenha(), { target: { value: longa } })
    expect(screen.getByText('5.000 caracteres')).toBeInTheDocument()
    await usuario.click(botao('Ampliar a caixa'))
    expect(resenha()).toHaveValue(longa)
    expect(botao('Reduzir a caixa')).toHaveAttribute('aria-pressed', 'true')
    await usuario.click(botao('Salvar escuta'))

    expect(aoSalvar).toHaveBeenCalledWith({ data: HOJE, resenha: longa })
  })

  it('se salvar falhar, mostra a mensagem e não fecha', async () => {
    const { usuario, aoFechar } = abrir({
      aoSalvar: () =>
        Promise.reject(new RecusaDoRegistro('Esta escuta não existe mais.')),
    })

    await usuario.click(botao('Salvar escuta'))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Esta escuta não existe mais.',
    )
    expect(aoFechar).not.toHaveBeenCalled()
  })

  it('se o navegador recusa a gravação, a mensagem é em português', async () => {
    const { usuario } = abrir({
      aoSalvar: () => Promise.reject(new Error('QuotaExceededError')),
    })
    await usuario.click(botao('Salvar escuta'))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não deu para guardar a mudança. Tente de novo.',
    )
  })

  it('Cancelar fecha sem salvar', async () => {
    const { usuario, aoSalvar, aoFechar } = abrir()

    await usuario.click(botao('Cancelar'))

    expect(aoSalvar).not.toHaveBeenCalled()
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })
})

describe('DialogoDeEscuta, reescuta e edição', () => {
  it('a reescuta tem o próprio título', () => {
    abrir({ modo: 'reescuta' })

    expect(dialogo()).toHaveAccessibleName('Registrar reescuta')
  })

  it('até a primeira reescuta, a nota é Sua nota, sem explicação', () => {
    abrir({ umaNotaSo: true, inicial: { nota: 4 } })

    expect(screen.getByRole('slider', { name: 'Sua nota' })).toHaveAttribute(
      'aria-valuetext',
      '4 de 5 estrelas',
    )
    expect(screen.queryByText(/a nota vira Sua nota/)).not.toBeInTheDocument()
    expect(screen.getByText('Hoje')).toBeInTheDocument()
  })

  const EDICAO = {
    modo: 'editar' as const,
    inicial: { data: '2026-12-01', nota: 3, resenha: 'Frio.' },
  }

  it('a edição abre com a escuta e salva as alterações', async () => {
    const { usuario, aoSalvar } = abrir(EDICAO)

    expect(dialogo()).toHaveAccessibleName('Editar escuta')
    expect(data()).toHaveValue('2026-12-01')
    expect(estrelas()).toHaveAttribute('aria-valuetext', '3 de 5 estrelas')
    expect(resenha()).toHaveValue('Frio.')

    await usuario.click(botao('Salvar alterações'))
    expect(aoSalvar).toHaveBeenCalledWith({
      data: '2026-12-01',
      nota: 3,
      resenha: 'Frio.',
    })
  })

  it('a edição exclui a escuta e fecha', async () => {
    const { usuario, aoExcluir, aoSalvar, aoFechar } = abrir(EDICAO)

    await usuario.click(botao('Excluir escuta'))

    expect(aoExcluir).toHaveBeenCalledTimes(1)
    expect(aoSalvar).not.toHaveBeenCalled()
    expect(aoFechar).toHaveBeenCalledTimes(1)
  })
})
