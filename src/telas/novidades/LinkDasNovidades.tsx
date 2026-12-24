import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { useLancamentosAvisados } from '../../dados/avisos'
import { avisosNaoVistos, textoDosNovos } from '../../dominio/avisos'

/** "Ver as novidades", com os discos novos ainda não vistos (Fase 7). */
export function LinkDasNovidades() {
  const avisados = useLancamentosAvisados()
  const novos = avisosNaoVistos(avisados ?? undefined).length
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <Link
        to="/novidades"
        aria-label={
          novos > 0 ? `Ver as novidades, ${textoDosNovos(novos)}` : undefined
        }
        className={LINK}
      >
        Ver as novidades
      </Link>
      {novos > 0 && (
        <span
          aria-hidden="true"
          className="rounded-full border border-contorno px-2.5 py-0.5 text-sm font-semibold"
        >
          {textoDosNovos(novos)}
        </span>
      )}
    </span>
  )
}
