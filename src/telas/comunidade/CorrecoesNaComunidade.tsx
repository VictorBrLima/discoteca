import { useId } from 'react'
import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { useAvisosDasCorrecoes } from '../correcoes/useAvisosDasCorrecoes'

/** Na Comunidade, a entrada das Correções e o que há de novo nelas. */
export function CorrecoesNaComunidade() {
  const id = useId()
  const avisos = useAvisosDasCorrecoes()
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="border-b border-linha pb-2 tipo-titulo">
        Correções
      </h2>
      {avisos.length > 0 ? (
        <ul className="mt-2">
          {avisos.map((a) => (
            <li key={a.para}>
              <Link
                to={a.para}
                className={`inline-flex min-h-11 items-center font-semibold ${LINK}`}
              >
                {a.texto}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-tinta-suave">
          Achou um dado errado num disco? Sugira a correção no fim da página
          dele.
        </p>
      )}
      <p className="mt-1 flex flex-wrap gap-x-6 text-sm">
        <Link
          to="/correcoes"
          className="inline-flex min-h-11 items-center font-semibold text-tinta-suave hover:text-tinta hover:underline"
        >
          Ver as suas correções
        </Link>
        <Link
          to="/regras"
          className="inline-flex min-h-11 items-center font-semibold text-tinta-suave hover:text-tinta hover:underline"
        >
          Regras da comunidade
        </Link>
      </p>
    </section>
  )
}
