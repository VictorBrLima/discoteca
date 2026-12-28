// As ações de menor peso de uma linha (decisão 0075): um botão "···" que abre
// um menu, no padrão do WAI-ARIA, como o da situação. Cada opção leva a uma
// tela (`para`) ou faz algo (`escolher`).

import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { IconeReticencias } from './icones'
import { usePainelFlutuante } from './posicaoFlutuante'

export type Acao = {
  nome: string
  icone?: ReactNode
  /** É a tela aberta. */
  atual?: boolean
} & ({ para: string } | { escolher: () => void })

const OPCAO =
  'flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left text-sm font-semibold no-underline hover:bg-superficie-elevada focus:bg-superficie-elevada focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-destaque'

export function MenuDeAcoes({
  titulo,
  acoes,
  alca,
  gatilho,
  cabecalho,
  naFaixa = false,
  idDoBotao,
}: {
  /** De quem são as ações, para o nome acessível. */
  titulo: string
  acoes: readonly Acao[]
  /** Com contorno e fundo, para se ler por cima de uma foto. */
  naFaixa?: boolean
  /** Outro botão no lugar do "···", como a foto da pessoa no topo. */
  gatilho?: { nome: string; conteudo: ReactNode }
  /** De quem é o menu, escrito acima das ações. */
  cabecalho?: ReactNode
  /** Para quem precisa devolver o foco ao botão. */
  idDoBotao?: string
  /** O botão também arrasta a linha (decisão 0090); o toque abre o menu. */
  alca?: {
    nome: string
    dica: string
    icone: ReactNode
    aoPegar: (evento: PointerEvent<HTMLButtonElement>) => void
    /** Se o toque que terminou agora foi um arrasto. */
    arrastou: () => boolean
  }
}) {
  const painel = usePainelFlutuante()
  const id = useId()
  const itens = useRef<(HTMLElement | null)[]>([])
  const nome = alca?.nome ?? gatilho?.nome ?? `Mais opções de ${titulo}`

  const { aberto } = painel
  useEffect(() => {
    if (aberto) itens.current[0]?.focus()
  }, [aberto])

  function teclarNoMenu(evento: KeyboardEvent) {
    const atual = itens.current.indexOf(document.activeElement as never)
    const ultimo = acoes.length - 1
    const destino: Record<string, number> = {
      ArrowDown: atual === ultimo ? 0 : atual + 1,
      ArrowUp: atual <= 0 ? ultimo : atual - 1,
      Home: 0,
      End: ultimo,
    }
    if (evento.key in destino) {
      evento.preventDefault()
      itens.current[destino[evento.key]]?.focus()
    } else if (evento.key === ' ') {
      // O link não responde ao espaço, que um item de menu ativa.
      evento.preventDefault()
      itens.current[atual]?.click()
    } else if (evento.key === 'Escape') {
      evento.preventDefault()
      painel.fechar()
    } else if (evento.key === 'Tab') {
      painel.fechar()
    }
  }

  return (
    <div ref={painel.embrulho} onBlur={painel.sairDoFoco} className="flex">
      <button
        ref={painel.botao}
        id={idDoBotao}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? id : undefined}
        aria-label={nome}
        title={alca?.dica ?? gatilho?.nome ?? 'Mais opções'}
        onPointerDown={alca?.aoPegar}
        onClick={() => {
          if (!alca?.arrastou()) painel.alternar()
        }}
        onKeyDown={(evento) => {
          if (evento.key !== 'ArrowDown' || aberto) return
          evento.preventDefault()
          painel.alternar()
        }}
        className={`inline-flex items-center justify-center rounded-md transition-colors hover:text-tinta ${naFaixa ? `relative size-10 max-[760px]:size-11 border bg-superficie text-tinta after:absolute after:-inset-[3px] max-[760px]:after:inset-0 ${aberto ? 'border-tinta' : 'border-contorno'}` : `size-11 hover:bg-superficie-elevada ${aberto ? 'bg-superficie-elevada text-tinta' : 'text-tinta-suave'}`} ${alca ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
      >
        {alca?.icone ?? gatilho?.conteudo ?? <IconeReticencias />}
      </button>
      {aberto && (
        <div
          ref={painel.painel}
          style={painel.posicao}
          className="z-55 max-w-72 min-w-52 rounded-md border border-linha bg-superficie py-1 shadow-menu"
        >
          {cabecalho && (
            // Tocar no nome não tira o foco do menu.
            <div onMouseDown={(evento) => evento.preventDefault()}>
              {cabecalho}
            </div>
          )}
          <div id={id} role="menu" aria-label={nome} onKeyDown={teclarNoMenu}>
            {acoes.map((acao, i) => {
              const comum = {
                ref: (el: HTMLElement | null) => {
                  itens.current[i] = el
                },
                role: 'menuitem',
                tabIndex: -1,
                className: OPCAO,
              }
              return 'para' in acao ? (
                <Link
                  key={acao.nome}
                  to={acao.para}
                  aria-current={acao.atual ? 'page' : undefined}
                  {...comum}
                  // No topo, o menu continua na tela depois do toque.
                  onClick={painel.fechar}
                >
                  {acao.icone}
                  {acao.nome}
                </Link>
              ) : (
                <button
                  key={acao.nome}
                  type="button"
                  {...comum}
                  onClick={() => {
                    // Antes da ação, que pode levar o foco a outro lugar.
                    painel.fechar()
                    acao.escolher()
                  }}
                >
                  {acao.icone}
                  {acao.nome}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
