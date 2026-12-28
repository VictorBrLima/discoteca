// O painel de adicionar a uma lista (decisão 0090): ao lado da lista no
// computador; no celular, uma folha que sobe do pé da tela. A lista cresce
// atrás, e cada toque já fica salvo.

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { BOTAO_PRIMARIO } from '../../../componentes/estilos'

/** Abaixo disto não cabem duas colunas. */
const LARGA = '(min-width: 1001px)'

const assinar = (avisar: () => void) => {
  const consulta = window.matchMedia?.(LARGA)
  consulta?.addEventListener('change', avisar)
  return () => consulta?.removeEventListener('change', avisar)
}
const useTelaLarga = () =>
  useSyncExternalStore(
    assinar,
    () => window.matchMedia?.(LARGA).matches ?? true,
  )

interface Props {
  titulo: string
  aoFechar: () => void
  children: ReactNode
}

export function PainelDeAdicionar(props: Props) {
  return useTelaLarga() ? <AoLado {...props} /> : <Folha {...props} />
}

function AoLado({ titulo, aoFechar, children }: Props) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape' && !evento.defaultPrevented) aoFechar()
      }}
      className="sticky top-24 flex max-h-[calc(100dvh-7.5rem)] min-w-0 flex-col self-start rounded-md bg-superficie p-5"
    >
      <Cabeca id={id} titulo={titulo} aoFechar={aoFechar} />
      {children}
    </section>
  )
}

function Folha({ titulo, aoFechar, children }: Props) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  // O teclado do celular cobre o pé da folha: depois de tocar no campo, ela
  // cresce, e não volta, para nenhum botão fugir do dedo.
  const [alta, setAlta] = useState(false)
  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
    // No título, e não no campo: o teclado do celular cobriria as sugestões.
    document.getElementById(id)?.focus()
  }, [id])
  return (
    <dialog
      ref={dialogo}
      aria-labelledby={id}
      onClose={aoFechar}
      // Tocar na lista, atrás, fecha a folha.
      onClick={(evento) => {
        if (evento.target === dialogo.current) dialogo.current.close()
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-t-xl border-t border-contorno bg-superficie p-0 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.45)]"
    >
      <div
        onFocus={(evento) => {
          if (evento.target instanceof HTMLInputElement) setAlta(true)
        }}
        className={`flex flex-col px-4 pt-4 ${alta ? 'h-[92dvh]' : 'h-[68dvh]'}`}
      >
        <Cabeca
          id={id}
          titulo={titulo}
          aoFechar={() => dialogo.current?.close()}
        />
        {children}
      </div>
    </dialog>
  )
}

function Cabeca({
  id,
  titulo,
  aoFechar,
}: {
  id: string
  titulo: string
  aoFechar: () => void
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 id={id} tabIndex={-1} className="tipo-titulo outline-none">
        {titulo}
      </h2>
      <button type="button" onClick={aoFechar} className={BOTAO_PRIMARIO}>
        Pronto
      </button>
    </div>
  )
}
