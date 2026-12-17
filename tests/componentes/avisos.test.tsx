import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProvedorDeAvisos } from '../../src/componentes/ProvedorDeAvisos'
import { useAvisar, type Aviso } from '../../src/componentes/avisos'

// Relógio falso e fireEvent: o userEvent espera um setTimeout(0) depois de
// cada ação, que com o relógio do Vitest nunca dispara.

/** Um botão que dispara o aviso, como a tabela da Discografia vai fazer. */
function Disparo({
  aviso,
  rotulo = 'Dar nota',
}: {
  aviso: Aviso
  rotulo?: string
}) {
  const avisar = useAvisar()
  return (
    <button type="button" onClick={() => avisar(aviso)}>
      {rotulo}
    </button>
  )
}

const regiao = () => screen.getByRole('status')
const botao = (nome: string) => screen.getByRole('button', { name: nome })
const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms))
/** Clica e deixa terminar o que o clique esperava (o desfazer é assíncrono). */
const clicar = (nome: string) => act(async () => fireEvent.click(botao(nome)))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

function montar(aviso: Aviso) {
  render(
    <ProvedorDeAvisos>
      <Disparo aviso={aviso} />
    </ProvedorDeAvisos>,
  )
}

describe('aviso com Desfazer', () => {
  it('aparece na região anunciada e some depois de 6 segundos', async () => {
    montar({ texto: 'Sua nota: 4.' })

    await clicar('Dar nota')
    expect(regiao()).toHaveTextContent('Sua nota: 4.')

    passar(5900)
    expect(regiao()).toHaveTextContent('Sua nota: 4.')
    passar(200)
    expect(regiao()).toHaveTextContent('')
  })

  it('Desfazer chama o desfazer da operação e confirma que desfez', async () => {
    const desfazer = vi.fn(() => Promise.resolve())
    montar({ texto: 'Escuta registrada.', desfazer })

    await clicar('Dar nota')
    await clicar('Desfazer')

    expect(desfazer).toHaveBeenCalledTimes(1)
    expect(regiao()).toHaveTextContent('Desfeito.')
    expect(
      screen.queryByRole('button', { name: 'Desfazer' }),
    ).not.toBeInTheDocument()
  })

  it('se o desfazer falhar, diz que não deu e deixa tentar de novo', async () => {
    montar({
      texto: 'Escuta registrada.',
      desfazer: () => Promise.reject(new Error('banco fechado')),
    })

    await clicar('Dar nota')
    await clicar('Desfazer')

    expect(regiao()).toHaveTextContent('Não deu para desfazer. Tente de novo.')
    expect(botao('Desfazer')).toBeInTheDocument()
  })

  it('sem desfazer, o aviso não tem o botão', async () => {
    montar({ texto: 'Backup exportado.' })

    await clicar('Dar nota')

    expect(regiao()).toHaveTextContent('Backup exportado.')
    expect(
      screen.queryByRole('button', { name: 'Desfazer' }),
    ).not.toBeInTheDocument()
  })

  it('com o mouse em cima, o tempo para; ao sair, conta o que faltava', async () => {
    montar({ texto: 'Sua nota: 4.', desfazer: vi.fn() })

    await clicar('Dar nota')
    passar(4000)
    act(() => fireEvent.mouseEnter(botao('Desfazer')))
    passar(20000)
    expect(regiao()).toHaveTextContent('Sua nota: 4.')

    act(() => fireEvent.mouseLeave(botao('Desfazer')))
    passar(1900)
    expect(regiao()).toHaveTextContent('Sua nota: 4.')
    passar(200)
    expect(regiao()).toHaveTextContent('')
  })

  it('com o foco no Desfazer, o tempo para', async () => {
    montar({ texto: 'Sua nota: 4.', desfazer: vi.fn() })

    await clicar('Dar nota')
    act(() => botao('Desfazer').focus())
    passar(20000)

    expect(regiao()).toHaveTextContent('Sua nota: 4.')
  })

  it('um aviso novo substitui o anterior e recomeça o tempo', async () => {
    render(
      <ProvedorDeAvisos>
        <Disparo aviso={{ texto: 'Primeiro.' }} rotulo="Um" />
        <Disparo aviso={{ texto: 'Segundo.' }} rotulo="Dois" />
      </ProvedorDeAvisos>,
    )

    await clicar('Um')
    passar(5000)
    await clicar('Dois')
    passar(5000)

    expect(regiao()).toHaveTextContent('Segundo.')
    expect(regiao()).not.toHaveTextContent('Primeiro.')
  })
})

describe('useAvisar', () => {
  it('fora do app, avisa que precisa estar dentro de <App>', () => {
    vi.useRealTimers()
    expect(() => renderHook(() => useAvisar())).toThrow(
      'useAvisar precisa estar dentro de <App>.',
    )
  })
})
