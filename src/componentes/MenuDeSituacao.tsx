// Situação de um disco (DESIGN.md, Situação; decisão 0019): a marca com o
// texto num botão que abre um menu. Num disco ainda não ouvido, Quero ouvir,
// Ouvindo, Abandonado e Sem situação ficam guardados, e Ouvido abre o
// registro da escuta. Num disco Ouvido, o menu registra a reescuta ou edita a
// última escuta. Teclado: o padrão de menu do WAI-ARIA.

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type { SituacaoGuardada } from '../dados/banco'
import { NOMES_DAS_SITUACOES, type Situacao } from '../dominio/registro'
import { IconeAbrir, IconeEditar, IconeNovamente, IconeVisto } from './icones'
import { usePosicaoFlutuante } from './posicaoFlutuante'

/** O círculo da situação: vazado, meio cheio, cheio, cortado ou tracejado. */
export function MarcaDaSituacao({
  situacao,
}: {
  situacao: Situacao | undefined
}) {
  return (
    <svg
      viewBox="0 0 18 18"
      aria-hidden="true"
      focusable="false"
      className="size-[18px] flex-none"
    >
      <circle
        cx="9"
        cy="9"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray={situacao ? undefined : '2.2 2.2'}
      />
      {situacao === 'ouvindo' && (
        <path d="M9 2a7 7 0 0 1 0 14z" fill="currentColor" />
      )}
      {situacao === 'ouvido' && (
        <circle cx="9" cy="9" r="7" fill="currentColor" />
      )}
      {situacao === 'abandonado' && (
        <path d="M4.2 13.8l9.6-9.6" stroke="currentColor" strokeWidth="1.4" />
      )}
    </svg>
  )
}

/** Uma linha do menu: o que ela faz e se está marcada (só as de situação). */
interface Opcao {
  nome: string
  marca: ReactNode
  /** undefined: ação, não situação (menuitem em vez de menuitemradio). */
  marcada?: boolean
  escolher: () => void
}

const GUARDADAS: readonly SituacaoGuardada[] = [
  'quero-ouvir',
  'ouvindo',
  'abandonado',
]

export function MenuDeSituacao({
  titulo,
  situacao,
  aoGuardar,
  aoRegistrar,
  aoEditarUltima,
  naFaixa = false,
}: {
  /** O título do disco, para o nome acessível. */
  titulo: string
  situacao: Situacao | undefined
  aoGuardar: (situacao: SituacaoGuardada | undefined) => void
  /** Ouvido pela primeira vez, ou Registrar reescuta. */
  aoRegistrar: () => void
  aoEditarUltima: () => void
  /** No cabeçalho do álbum: maior, com contorno, e convida a marcar. */
  naFaixa?: boolean
}) {
  const [aberto, setAberto] = useState(false)
  const idDoMenu = useId()
  const idDaNota = useId()
  const embrulho = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const itens = useRef<(HTMLButtonElement | null)[]>([])
  const menu = useRef<HTMLDivElement>(null)
  const posicao = usePosicaoFlutuante(botao, menu, aberto)
  const nome = situacao ? NOMES_DAS_SITUACOES[situacao] : 'Sem situação'

  const opcoes: Opcao[] =
    situacao === 'ouvido'
      ? [
          {
            nome: 'Registrar reescuta',
            marca: <IconeNovamente className="size-[18px]" />,
            escolher: aoRegistrar,
          },
          {
            nome: 'Editar a última escuta',
            marca: <IconeEditar className="size-[18px]" />,
            escolher: aoEditarUltima,
          },
        ]
      : [
          ...GUARDADAS.slice(0, 2).map(guardada(situacao, aoGuardar)),
          {
            nome: 'Ouvido: registrar a escuta',
            marca: <MarcaDaSituacao situacao="ouvido" />,
            escolher: aoRegistrar,
          },
          guardada(situacao, aoGuardar)('abandonado'),
          {
            nome: 'Sem situação',
            marca: <MarcaDaSituacao situacao={undefined} />,
            marcada: situacao === undefined,
            escolher: () => aoGuardar(undefined),
          },
        ]

  // Ao abrir, o foco vai à opção marcada, ou à primeira. É um número, e não
  // a lista de opções, para o efeito não rodar de novo a cada render e puxar
  // o foco de volta enquanto o usuário anda pelo menu.
  const inicial = Math.max(
    0,
    opcoes.findIndex((o) => o.marcada),
  )
  useEffect(() => {
    if (aberto) itens.current[inicial]?.focus()
  }, [aberto, inicial])

  // Clicar fora fecha, sem mexer no foco.
  useEffect(() => {
    if (!aberto) return
    const fora = (evento: PointerEvent) => {
      if (!embrulho.current?.contains(evento.target as Node)) setAberto(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  function fechar() {
    setAberto(false)
    botao.current?.focus()
  }

  function teclarNoBotao(evento: KeyboardEvent) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      setAberto(true)
    }
  }

  function teclarNoMenu(evento: KeyboardEvent) {
    const atual = itens.current.indexOf(document.activeElement as never)
    const ultimo = opcoes.length - 1
    const destino: Record<string, number> = {
      ArrowDown: atual === ultimo ? 0 : atual + 1,
      ArrowUp: atual <= 0 ? ultimo : atual - 1,
      Home: 0,
      End: ultimo,
    }
    if (evento.key in destino) {
      evento.preventDefault()
      itens.current[destino[evento.key]]?.focus()
    } else if (evento.key === 'Escape') {
      evento.preventDefault()
      fechar()
    } else if (evento.key === 'Tab') {
      setAberto(false)
    }
  }

  return (
    <div ref={embrulho} className="relative inline-block">
      <button
        ref={botao}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idDoMenu : undefined}
        aria-label={
          naFaixa && !situacao
            ? `Marcar situação de ${titulo}`
            : `Situação de ${titulo}: ${nome}`
        }
        onClick={() => setAberto((a) => !a)}
        onKeyDown={teclarNoBotao}
        // Sem situação, o botão fica quieto, sem contorno (a etiqueta vazia do
        // mockup): a tabela não repete uma moldura em cada linha.
        className={`relative inline-flex items-center after:absolute after:-inset-x-px border font-semibold whitespace-nowrap transition-colors hover:border-tinta hover:bg-superficie hover:text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque ${
          naFaixa
            ? 'min-h-10 max-[760px]:min-h-11 gap-2 rounded-md py-0 pr-2 pl-3 text-[15px] after:-inset-y-[3px] max-[760px]:after:inset-y-0'
            : 'min-h-8 gap-1.5 rounded-sm py-0.5 pr-1 pl-2 text-sm max-[380px]:text-xs after:-inset-y-[7px]'
        } ${
          situacao || naFaixa
            ? 'border-contorno/60 text-tinta'
            : 'border-transparent text-tinta-suave'
        }`}
      >
        <MarcaDaSituacao situacao={situacao} />
        {naFaixa && !situacao ? (
          // Até 340px, só "Situação": os quatro botões cabem numa linha.
          <span className="inline-block first-letter:uppercase">
            <span className="max-[340px]:hidden">Marcar </span>situação
          </span>
        ) : (
          nome
        )}
        {/* Em telas muito estreitas, o lugar da seta é da nota. */}
        <IconeAbrir className="size-4 text-tinta-suave max-[380px]:hidden" />
      </button>
      {aberto && (
        <div
          ref={menu}
          style={posicao}
          className="z-55 min-w-60 rounded-md border border-linha bg-superficie py-1 shadow-menu"
        >
          <div
            id={idDoMenu}
            role="menu"
            aria-label={`Situação de ${titulo}`}
            aria-describedby={situacao === 'ouvido' ? idDaNota : undefined}
            onKeyDown={teclarNoMenu}
          >
            {opcoes.map((opcao, i) => (
              <button
                key={opcao.nome}
                ref={(el) => {
                  itens.current[i] = el
                }}
                type="button"
                role={
                  opcao.marcada === undefined ? 'menuitem' : 'menuitemradio'
                }
                aria-checked={opcao.marcada}
                tabIndex={-1}
                onClick={() => {
                  opcao.escolher()
                  fechar()
                }}
                className={`flex min-h-10 w-full items-center gap-2.5 px-3 text-left text-sm text-tinta hover:bg-superficie-elevada focus:bg-superficie-elevada focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-destaque ${opcao.nome === 'Sem situação' ? 'mt-1 border-t border-linha' : ''}`}
              >
                {opcao.marca}
                <span className="flex-1">{opcao.nome}</span>
                {opcao.marcada && <IconeVisto className="size-4" />}
              </button>
            ))}
          </div>
          {/* Fora do role="menu", que só aceita itens. */}
          {situacao === 'ouvido' && (
            <p
              id={idDaNota}
              className="mt-1 max-w-60 border-t border-linha px-3 pt-2.5 pb-2 text-xs leading-snug text-tinta-suave"
            >
              Ouvido vem das suas escutas. Para mudar, apague a escuta.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/** Uma opção que guarda a situação; tocar na marcada a mantém. */
function guardada(
  atual: Situacao | undefined,
  aoGuardar: (situacao: SituacaoGuardada | undefined) => void,
) {
  return (valor: SituacaoGuardada): Opcao => ({
    nome: NOMES_DAS_SITUACOES[valor],
    marca: <MarcaDaSituacao situacao={valor} />,
    marcada: atual === valor,
    escolher: () => aoGuardar(valor),
  })
}
