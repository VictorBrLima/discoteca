// Sua nota numa linha de lista (DESIGN.md, Estrelas; decisão 0019): as
// estrelas de leitura num botão que abre um painel com as estrelas grandes,
// porque as de 18px dariam alvos de 9px. A nota salva no toque, com aviso e
// Desfazer; o Desfazer volta a nota de quando o painel abriu.

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import type { Nota } from '../dados/banco'
import type { Desfazer } from '../dados/registro'
import { textoDaNota, textoDasEstrelas } from '../dominio/registro'
import { useAvisar } from './avisos'
import { EstrelasDeLeitura, EstrelasInterativas } from './Estrelas'
import { usePosicaoFlutuante } from './posicaoFlutuante'

interface Props {
  albumId: string
  titulo: string
  nota: Nota | undefined
  /** Grava Sua nota; undefined tira a nota. */
  aoSalvar: (nota: Nota | undefined) => Promise<Desfazer>
}

const ESTILO_DO_BOTAO =
  'inline-flex min-h-9 items-center rounded-md px-3 text-sm font-semibold transition-colors hover:bg-superficie-elevada focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque max-[760px]:min-h-11'

export function SuaNota({ albumId, titulo, nota, aoSalvar }: Props) {
  const avisar = useAvisar()
  const [aberto, setAberto] = useState(false)
  // O valor do painel muda no toque, antes de o banco responder.
  const [valor, setValor] = useState(nota)
  const embrulho = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const posicao = usePosicaoFlutuante(botao, painel, aberto)
  // Os desfazeres das gravações desde que o painel abriu, na ordem.
  const desfazeres = useRef<Desfazer[]>([])
  const original = useRef(nota)
  const idDoRotulo = useId()

  useEffect(() => {
    if (aberto)
      painel.current?.querySelector<HTMLElement>('[role="slider"]')?.focus()
  }, [aberto])

  // Clicar fora fecha, sem mexer no foco.
  useEffect(() => {
    if (!aberto) return
    const fora = (evento: PointerEvent) => {
      if (!embrulho.current?.contains(evento.target as Node)) setAberto(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  function abrir() {
    setValor(nota)
    desfazeres.current = []
    original.current = nota
    setAberto(true)
  }

  function fechar() {
    setAberto(false)
    botao.current?.focus()
  }

  /** Desfaz do último passo ao primeiro: cada um volta só o que mudou. */
  async function desfazerTudo(daVez: Desfazer[], original: Nota | undefined) {
    for (const desfazer of daVez.toReversed()) await desfazer()
    daVez.length = 0
    setValor(original)
  }

  async function mudar(nova: Nota | undefined) {
    const daVez = desfazeres.current
    const antes = original.current
    setValor(nova)
    try {
      daVez.push(await aoSalvar(nova))
      avisar({
        texto:
          nova === undefined
            ? `Nota tirada de ${titulo}.`
            : `Sua nota de ${titulo}: ${textoDaNota(nova)}.`,
        desfazer: () => desfazerTudo(daVez, antes),
        muda: [`nota:${albumId}`],
      })
    } catch {
      avisar({ texto: 'Não deu para salvar a nota. Tente de novo.' })
    }
  }

  function teclar(evento: KeyboardEvent) {
    // Enter nas estrelas fecha; nos botões, aperta o botão.
    const nasEstrelas =
      (evento.target as Element).closest('[role="slider"]') !== null
    if (evento.key === 'Escape' || (evento.key === 'Enter' && nasEstrelas)) {
      evento.preventDefault()
      fechar()
    }
  }

  // O toque numa estrela já salvou: o painel fecha.
  function clicar(evento: MouseEvent) {
    if ((evento.target as Element).closest('[data-valor]')) fechar()
  }

  /** Dar 0 e Tirar nota: salvam e fecham, como o toque numa estrela. */
  function escolher(nova: Nota | undefined) {
    void mudar(nova)
    fechar()
  }

  // O Tab para fora do painel e do botão o fecha. Sem destino (o clique num
  // botão no Safari, a troca de janela), fica como está: o clique fora e o
  // próprio botão já fecham, e fechar aqui faria o botão reabrir.
  function sairDoFoco(evento: FocusEvent) {
    const destino = evento.relatedTarget as Node | null
    if (destino && !embrulho.current?.contains(destino)) setAberto(false)
  }

  return (
    <div ref={embrulho} onBlur={sairDoFoco} className="inline-block">
      <button
        ref={botao}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-label={`Sua nota de ${titulo}: ${textoDasEstrelas(nota)}`}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        className="relative inline-flex min-h-8 items-center gap-2 max-[480px]:gap-1 max-[480px]:px-0.5 after:absolute after:inset-x-0 after:-inset-y-1.5 rounded-sm px-1.5 whitespace-nowrap transition-colors hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque"
      >
        <EstrelasDeLeitura nota={nota} />
        {nota !== undefined && (
          <span className="min-w-[2.2ch] text-sm font-semibold max-[340px]:hidden">
            {textoDaNota(nota)}
          </span>
        )}
      </button>
      {aberto && (
        <div
          ref={painel}
          role="dialog"
          aria-labelledby={idDoRotulo}
          style={posicao}
          onKeyDown={teclar}
          onClick={clicar}
          className="z-40 flex flex-col gap-3 rounded-md border border-linha bg-superficie p-4 shadow-menu"
        >
          <p id={idDoRotulo} className="max-w-72 text-sm font-semibold">
            Sua nota de {titulo}
          </p>
          <div className="flex items-center gap-4">
            <EstrelasInterativas
              valor={valor}
              aoMudar={(nova) => void mudar(nova)}
              rotuladoPor={idDoRotulo}
            />
            {/* O slider já diz o valor; o texto é para quem vê. */}
            <output
              aria-hidden="true"
              className={`min-w-[4.5rem] ${valor === undefined ? 'text-tinta-suave' : 'font-semibold'}`}
            >
              {valor === undefined ? 'Sem nota' : textoDaNota(valor)}
            </output>
          </div>
          {/* Com o toque, o 0 e a nota vazia não têm estrela para tocar. */}
          <div className="-mx-2 -mb-1 flex gap-1 border-t border-linha pt-2">
            {valor !== 0 && (
              <button
                type="button"
                onClick={() => escolher(0)}
                className={ESTILO_DO_BOTAO}
              >
                Dar 0
              </button>
            )}
            {valor !== undefined && (
              <button
                type="button"
                onClick={() => escolher(undefined)}
                className={ESTILO_DO_BOTAO}
              >
                Tirar nota
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
