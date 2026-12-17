// Aviso com Desfazer (DESIGN.md): no canto inferior esquerdo, invertido, por
// 6 segundos, com o tempo parado enquanto o mouse ou o foco estão nele. Um
// aviso por vez: o novo substitui o anterior. Fica numa região que o leitor
// de tela anuncia.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ContextoAvisos, DURACAO_DO_AVISO, type Aviso } from './avisos'

interface AvisoNaTela extends Aviso {
  /** Muda a cada aviso, para a entrada animar de novo. */
  numero: number
}

export function ProvedorDeAvisos({ children }: { children: ReactNode }) {
  const [atual, setAtual] = useState<AvisoNaTela | null>(null)
  const contador = useRef(0)
  // O relógio fica fora do estado: pausar e retomar não redesenham nada.
  const relogio = useRef({
    timer: undefined as number | undefined,
    restante: 0,
    inicio: 0,
  })
  const pausa = useRef({ mouse: false, foco: false })

  const parar = useCallback(() => {
    window.clearTimeout(relogio.current.timer)
    relogio.current.timer = undefined
  }, [])

  const contar = useCallback(
    (ms: number) => {
      parar()
      relogio.current.restante = ms
      relogio.current.inicio = Date.now()
      relogio.current.timer = window.setTimeout(() => setAtual(null), ms)
    },
    [parar],
  )

  const pausar = useCallback(() => {
    if (relogio.current.timer === undefined) return
    relogio.current.restante -= Date.now() - relogio.current.inicio
    parar()
  }, [parar])

  const retomar = useCallback(() => {
    if (pausa.current.mouse || pausa.current.foco) return
    if (relogio.current.timer === undefined) contar(relogio.current.restante)
  }, [contar])

  const avisar = useCallback(
    (aviso: Aviso) => {
      setAtual({ ...aviso, numero: ++contador.current })
      contar(DURACAO_DO_AVISO)
      if (pausa.current.mouse || pausa.current.foco) pausar()
    },
    [contar, pausar],
  )

  useEffect(() => parar, [parar])

  async function desfazer() {
    const operacao = atual?.desfazer
    if (!operacao) return
    try {
      await operacao()
      avisar({ texto: 'Desfeito.' })
    } catch {
      avisar({
        texto: 'Não deu para desfazer. Tente de novo.',
        desfazer: operacao,
      })
    }
  }

  return (
    <ContextoAvisos value={avisar}>
      {children}
      <div
        role="status"
        className="fixed bottom-6 left-6 z-60 max-[760px]:inset-x-4 max-[760px]:bottom-4"
      >
        {atual && (
          <div
            key={atual.numero}
            onMouseEnter={() => {
              pausa.current.mouse = true
              pausar()
            }}
            onMouseLeave={() => {
              pausa.current.mouse = false
              retomar()
            }}
            onFocus={() => {
              pausa.current.foco = true
              pausar()
            }}
            onBlur={(evento) => {
              if (evento.currentTarget.contains(evento.relatedTarget)) return
              pausa.current.foco = false
              retomar()
            }}
            className="flex max-w-[min(640px,calc(100vw-48px))] items-center gap-4 rounded-md bg-tinta py-2.5 pr-2.5 pl-4 font-medium text-fundo shadow-aviso motion-safe:animate-aviso max-[760px]:max-w-none"
          >
            <p className="min-w-0 py-2">{atual.texto}</p>
            {atual.desfazer && (
              <button
                type="button"
                onClick={() => void desfazer()}
                className="ml-auto rounded-sm px-2.5 py-2 font-bold whitespace-nowrap text-desfazer underline underline-offset-3 hover:bg-desfazer-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desfazer"
              >
                Desfazer
              </button>
            )}
          </div>
        )}
      </div>
    </ContextoAvisos>
  )
}
