import { BOTAO_SECUNDARIO } from './estilos'
import { IconeAlerta } from './icones'

/** O que se usa de uma consulta do TanStack Query que falhou. */
export interface ConsultaQueFalhou {
  isError: boolean
  refetch: () => Promise<unknown>
}

/**
 * No lugar do que veio da conta ou da comunidade e falhou. Não culpa a
 * conexão, que pode estar boa, e tenta de novo ali mesmo.
 */
export function NaoCarregou({
  oQue = 'esta página',
  consultas,
  className = 'mt-4',
}: {
  /** Completa "A Discoteca não conseguiu abrir…". */
  oQue?: string
  consultas: readonly ConsultaQueFalhou[]
  className?: string
}) {
  return (
    <div
      role="alert"
      className={`flex max-w-[60ch] items-start gap-3 ${className}`}
    >
      <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
      <div>
        <p>A Discoteca não conseguiu abrir {oQue} agora.</p>
        <button
          type="button"
          onClick={() => {
            // O "Carregando…" entra no lugar do botão: o foco vai ao título.
            document
              .querySelector<HTMLElement>('main h1')
              ?.focus({ preventScroll: true })
            for (const c of consultas) if (c.isError) void c.refetch()
          }}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          Tentar de novo
        </button>
      </div>
    </div>
  )
}
