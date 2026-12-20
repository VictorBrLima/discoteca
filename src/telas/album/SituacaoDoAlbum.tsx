import { useId, type RefObject } from 'react'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import type { SituacaoGuardada } from '../../dados/banco'
import { NOMES_DAS_SITUACOES, type Situacao } from '../../dominio/registro'

const ORDEM: readonly Situacao[] = [
  'quero-ouvir',
  'ouvindo',
  'ouvido',
  'abandonado',
]

/**
 * A situação em botões (DESIGN.md, Situação). Três ficam guardadas; Ouvido
 * abre o registro da escuta. Num disco Ouvido nada muda por aqui: só apagar a
 * escuta devolve a situação guardada, e a frase diz isso.
 */
export function SituacaoDoAlbum({
  situacao,
  aoGuardar,
  aoRegistrar,
  titulo,
}: {
  situacao: Situacao | undefined
  aoGuardar: (situacao: SituacaoGuardada | undefined) => void
  aoRegistrar: () => void
  /** Recebe o foco de "Pular a jornada". */
  titulo: RefObject<HTMLHeadingElement | null>
}) {
  const id = useId()
  const ouvido = situacao === 'ouvido'

  function tocar(escolhida: Situacao) {
    if (ouvido) return
    if (escolhida === 'ouvido') aoRegistrar()
    else aoGuardar(escolhida === situacao ? undefined : escolhida)
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-titulo`}
      className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-linha pb-6"
    >
      <h2
        ref={titulo}
        id={`${id}-titulo`}
        tabIndex={-1}
        className="scroll-mt-28 font-semibold outline-none max-[760px]:w-full"
      >
        Situação
      </h2>
      <div className="flex flex-wrap gap-2 max-[760px]:grid max-[760px]:w-full max-[760px]:grid-cols-2">
        {ORDEM.map((opcao) => {
          const marcada = opcao === situacao
          return (
            <button
              key={opcao}
              type="button"
              aria-pressed={marcada}
              // Continua no Tab: o foco volta para cá depois do diálogo.
              aria-disabled={ouvido || undefined}
              aria-describedby={ouvido ? `${id}-nota` : undefined}
              onClick={() => tocar(opcao)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 font-medium whitespace-nowrap transition-colors max-[760px]:px-3 max-[340px]:gap-1.5 max-[340px]:px-2 max-[340px]:text-[15px] ${
                marcada
                  ? 'border-destaque bg-superficie-elevada text-tinta'
                  : ouvido
                    ? 'border-linha text-tinta-suave'
                    : 'border-contorno text-tinta-suave hover:border-tinta hover:bg-superficie hover:text-tinta'
              } ${ouvido ? 'cursor-default' : ''}`}
            >
              <span className={marcada ? 'text-destaque' : ''}>
                <MarcaDaSituacao situacao={opcao} />
              </span>
              <span>
                {NOMES_DAS_SITUACOES[opcao]}
                {/* As reticências avisam que o botão abre um diálogo. */}
                {opcao === 'ouvido' && !ouvido && (
                  <span aria-hidden="true">…</span>
                )}
              </span>
            </button>
          )
        })}
      </div>
      <p id={`${id}-nota`} className="w-full text-sm text-tinta-suave">
        {ouvido
          ? 'Ouvido vem das suas escutas. Para mudar, apague a escuta.'
          : 'Toque de novo na marcada para tirar a situação. Ouvido abre o registro da escuta.'}
      </p>
    </div>
  )
}
