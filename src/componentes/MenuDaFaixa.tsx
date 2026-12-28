// No celular, o que se faz com uma faixa além do ♥ (decisão 0097): um "···"
// com a nota e anotação e as listas. No computador, cada um tem o seu botão.

import { useLayoutEffect, useRef, useState } from 'react'
import { useAoEntrar } from '../conta/useAoEntrar'
import { useExigirConta } from '../conta/useVisitante'
import type { AnotacaoDaFaixa, ItemDeLista, Lista } from '../dados/banco'
import type { FaixaParaGuardar } from '../dados/registro'
import { estadoDaAnotacao } from '../dominio/registro'
import {
  IconeEditar,
  IconeMais,
  IconeNaLista,
  IconeReticencias,
} from './icones'
import { ListasDoMenu } from './MenuDeListas'
import { usePainelFlutuante } from './posicaoFlutuante'
import { useListasDaFaixa } from './useListasDaFaixa'

const OPCAO =
  'flex min-h-12 w-full items-center gap-3 px-3 text-left tipo-rotulo hover:bg-superficie-elevada focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-destaque'

export function MenuDaFaixa({
  faixa,
  guardada,
  aoAnotar,
  listas,
  itens,
}: {
  faixa: FaixaParaGuardar
  guardada: AnotacaoDaFaixa | undefined
  aoAnotar: () => void
  /** As de faixas, em ordem alfabética. */
  listas: readonly Lista[]
  /** Os itens desta faixa, em todas as listas. */
  itens: readonly ItemDeLista[]
}) {
  const painel = usePainelFlutuante()
  const exigirConta = useExigirConta()
  const [nasListas, setNasListas] = useState(false)
  const primeira = useRef<HTMLButtonElement>(null)
  const daFaixa = useListasDaFaixa(faixa, listas, itens)
  const { de, titulo, nelas } = daFaixa

  // Quem entrou na conta por aqui continua de onde parou.
  useAoEntrar('listas', (intencao) => {
    if (intencao.de !== de) return false
    setNasListas(true)
    if (!painel.aberto) painel.alternar()
  })

  const { aberto } = painel
  useLayoutEffect(() => {
    if (aberto) primeira.current?.focus()
  }, [aberto])

  return (
    <div ref={painel.embrulho} onBlur={painel.sairDoFoco} className="flex">
      <button
        ref={painel.botao}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-label={`Mais opções de ${titulo}`}
        onClick={() => {
          setNasListas(false)
          painel.alternar()
        }}
        className={`inline-flex size-11 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta ${aberto ? 'bg-superficie-elevada text-tinta' : 'text-tinta-suave'}`}
      >
        <IconeReticencias />
      </button>
      {aberto && (
        <div
          ref={painel.painel}
          role="dialog"
          aria-label={nasListas ? `Listas de ${titulo}` : `Opções de ${titulo}`}
          style={painel.posicao}
          onKeyDown={(evento) => {
            if (evento.key !== 'Escape') return
            evento.preventDefault()
            painel.fechar()
          }}
          className="z-55 w-72 rounded-md border border-linha bg-superficie py-1 shadow-menu"
        >
          {/* O painel cobre as linhas vizinhas. */}
          <p className="mb-1 truncate border-b border-linha px-3 pt-1.5 pb-2 text-sm font-semibold">
            {titulo}
          </p>
          {nasListas ? (
            <ListasDoMenu {...daFaixa} />
          ) : (
            <>
              <button
                ref={primeira}
                type="button"
                aria-label={`Nota e anotação: ${estadoDaAnotacao(guardada)}`}
                onClick={() => {
                  painel.fechar()
                  aoAnotar()
                }}
                className={OPCAO}
              >
                <IconeEditar
                  className={`size-[18px] flex-none ${guardada ? 'text-destaque' : ''}`}
                />
                Nota e anotação
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    !exigirConta('montar suas listas', { tipo: 'listas', de })
                  )
                    return setNasListas(true)
                  painel.fechar()
                }}
                className={OPCAO}
              >
                {nelas.size > 0 ? (
                  <IconeNaLista className="size-[18px] flex-none text-destaque" />
                ) : (
                  <IconeMais className="size-[18px] flex-none" />
                )}
                Pôr numa lista
                {nelas.size > 0 && (
                  <span className="ml-auto text-sm font-normal text-tinta-suave">
                    {nelas.size === 1
                      ? 'Em 1 lista'
                      : `Em ${nelas.size} listas`}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
