import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import type { ReactNode } from 'react'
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
/** Ctrl+Z no elemento com o foco, ou no corpo da página. */
const ctrlZ = (alvo: Element = document.body, mais = {}) =>
  act(async () => fireEvent.keyDown(alvo, { key: 'z', ctrlKey: true, ...mais }))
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
})

describe('dois avisos', () => {
  /** Um botão por aviso, com o texto dele como rótulo. */
  function montarVarios(avisos: Aviso[], extra?: ReactNode) {
    render(
      <ProvedorDeAvisos>
        {avisos.map((aviso) => (
          <Disparo key={aviso.texto} aviso={aviso} rotulo={aviso.texto} />
        ))}
        {extra}
      </ProvedorDeAvisos>,
    )
  }
  const desfazeres = () => screen.getAllByRole('button', { name: 'Desfazer' })

  it('ficam empilhados, cada um com o seu Desfazer', async () => {
    const nota = vi.fn(() => Promise.resolve())
    const coracao = vi.fn(() => Promise.resolve())
    montarVarios([
      { texto: 'Nota.', desfazer: nota },
      { texto: 'Coração.', desfazer: coracao },
    ])

    await clicar('Nota.')
    await clicar('Coração.')
    expect(desfazeres()).toHaveLength(2)
    await act(async () => fireEvent.click(desfazeres()[0]))

    expect(nota).toHaveBeenCalledOnce()
    expect(coracao).not.toHaveBeenCalled()
    // "Desfeito." fica no lugar do desfeito; o outro continua.
    expect(regiao()).toHaveTextContent('Desfeito.')
    expect(regiao()).toHaveTextContent('Coração.')
    expect(desfazeres()).toHaveLength(1)
  })

  it('cada um tem o seu tempo, e parar um não para o outro', async () => {
    montarVarios([
      { texto: 'Um.', desfazer: vi.fn() },
      { texto: 'Dois.', desfazer: vi.fn() },
    ])

    await clicar('Um.')
    passar(3000)
    await clicar('Dois.')
    act(() => fireEvent.mouseEnter(desfazeres()[1]))
    passar(3100)
    expect(regiao()).not.toHaveTextContent('Um.')
    passar(20000)
    expect(regiao()).toHaveTextContent('Dois.')
  })

  it('o terceiro tira primeiro o que não tem Desfazer, depois o mais antigo', async () => {
    montarVarios([
      { texto: 'Um.', desfazer: vi.fn() },
      { texto: 'Dois.' },
      { texto: 'Três.', desfazer: vi.fn() },
      { texto: 'Quatro.', desfazer: vi.fn() },
    ])

    await clicar('Um.')
    await clicar('Dois.')
    await clicar('Três.')
    expect(regiao()).toHaveTextContent('Um.')
    expect(regiao()).not.toHaveTextContent('Dois.')
    await clicar('Quatro.')
    expect(regiao()).not.toHaveTextContent('Um.')
    expect(regiao()).toHaveTextContent('Três.')
    expect(regiao()).toHaveTextContent('Quatro.')
  })

  const aoAbrir = vi.fn()

  it('um aviso com link dura o que pede e não sai para dar lugar', async () => {
    montarVarios([
      {
        texto: 'Seus dados correm risco.',
        link: { texto: 'Ver', href: '/configuracoes', aoAbrir },
        duracao: 15000,
      },
      { texto: 'Um.', desfazer: vi.fn() },
      { texto: 'Dois.', desfazer: vi.fn() },
    ])
    await clicar('Seus dados correm risco.')
    await clicar('Um.')
    await clicar('Dois.')

    expect(screen.getByRole('link', { name: 'Ver' })).toHaveAttribute(
      'href',
      '/configuracoes',
    )
    expect(regiao()).not.toHaveTextContent('Um.')
    expect(regiao()).toHaveTextContent('Dois.')
    passar(14000)
    expect(regiao()).toHaveTextContent('Seus dados correm risco.')
    passar(1100)
    expect(regiao()).toHaveTextContent('')
  })

  it('o link tira o aviso da tela', async () => {
    montarVarios([
      {
        texto: 'Risco.',
        link: { texto: 'Ver', href: '/configuracoes', aoAbrir },
      },
    ])
    await clicar('Risco.')
    await act(async () => fireEvent.click(screen.getByRole('link')))
    expect(aoAbrir).toHaveBeenCalledOnce()
    expect(regiao()).toHaveTextContent('')
  })

  it('o que muda as mesmas coisas substitui o anterior', async () => {
    montarVarios([
      { texto: 'Nota 3.', desfazer: vi.fn(), muda: ['nota:a'] },
      { texto: 'Nota 4.', desfazer: vi.fn(), muda: ['nota:a'] },
      { texto: 'Escuta.', desfazer: vi.fn(), muda: ['escuta:1', 'nota:a'] },
      { texto: 'Nota 5.', desfazer: vi.fn(), muda: ['nota:a'] },
    ])

    await clicar('Nota 3.')
    await clicar('Nota 4.')
    expect(regiao()).not.toHaveTextContent('Nota 3.')
    await clicar('Escuta.')
    expect(regiao()).not.toHaveTextContent('Nota 4.')
    // A escuta muda mais do que a nota: o Desfazer dela continua valendo.
    await clicar('Nota 5.')
    expect(regiao()).toHaveTextContent('Escuta.')
    expect(regiao()).toHaveTextContent('Nota 5.')
  })

  it('Ctrl+Z e Cmd+Z desfazem o mais recente que tem Desfazer', async () => {
    const um = vi.fn(() => Promise.resolve())
    const dois = vi.fn(() => Promise.resolve())
    montarVarios([
      { texto: 'Um.', desfazer: um },
      { texto: 'Dois.', desfazer: dois },
    ])
    await clicar('Um.')
    await clicar('Dois.')

    await ctrlZ()
    expect(dois).toHaveBeenCalledOnce()
    expect(um).not.toHaveBeenCalled()
    await ctrlZ(document.body, { ctrlKey: false, metaKey: true })
    expect(um).toHaveBeenCalledOnce()
  })

  it('Ctrl+Z fica com o navegador num campo de texto, num diálogo e no refazer', async () => {
    const desfazer = vi.fn(() => Promise.resolve())
    montarVarios(
      [{ texto: 'Um.', desfazer }],
      <>
        <input aria-label="Busca" />
        <dialog aria-label="Escuta">
          <button type="button">Salvar</button>
        </dialog>
      </>,
    )
    await clicar('Um.')

    await ctrlZ(screen.getByRole('textbox', { name: 'Busca' }))
    await ctrlZ(document.body, { shiftKey: true })
    const dialogo = document.querySelector('dialog')!
    dialogo.setAttribute('open', '')
    await ctrlZ()
    expect(desfazer).not.toHaveBeenCalled()

    dialogo.removeAttribute('open')
    await ctrlZ()
    expect(desfazer).toHaveBeenCalledOnce()
  })

  it('Ctrl+Z vale com o foco num botão de opção, que não tem texto a desfazer', async () => {
    const desfazer = vi.fn(() => Promise.resolve())
    montarVarios(
      [{ texto: 'Um.', desfazer }],
      <input type="radio" aria-label="Completo" />,
    )
    await clicar('Um.')
    await ctrlZ(screen.getByRole('radio', { name: 'Completo' }))
    expect(desfazer).toHaveBeenCalledOnce()
  })

  it('só o mais recente com Desfazer mostra o atalho', async () => {
    montarVarios([
      { texto: 'Um.', desfazer: vi.fn() },
      { texto: 'Dois.', desfazer: vi.fn() },
    ])
    await clicar('Um.')
    await clicar('Dois.')

    expect(screen.getAllByText('Ctrl+Z')).toHaveLength(1)
    expect(desfazeres()[0]).not.toHaveAttribute('aria-keyshortcuts')
    expect(desfazeres()[1]).toHaveAttribute('aria-keyshortcuts', 'Control+Z')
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
