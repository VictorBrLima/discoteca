import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { EstrelasDeLeitura } from '../componentes/Estrelas'
import type { Escuta } from '../dados/banco'
import { formatarData } from '../dominio/datas'
import { ultimasResenhas } from '../dominio/inicio'
import { textoDaNota } from '../dominio/registro'

/** As resenhas mais novas (F1-16, decisão 0013: "as suas resenhas"). */
export function UltimasResenhas({
  escutas,
  className = '',
}: {
  escutas: readonly Escuta[]
  className?: string
}) {
  const resenhas = ultimasResenhas(escutas)
  if (resenhas.length === 0) return null
  return (
    <section aria-labelledby="resenhas-titulo" className={className}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="resenhas-titulo" className="tipo-headline">
          Suas últimas resenhas
        </h2>
        <Link
          to="/diario"
          className="tipo-rotulo underline decoration-contorno decoration-1 underline-offset-4 hover:decoration-destaque"
        >
          Ver o Diário
        </Link>
      </div>
      <ol>
        {resenhas.map(({ id, albumId, retrato, data, nota, resenha }) => (
          <li
            key={id}
            className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 border-linha py-5 not-first:border-t max-[480px]:grid-cols-[56px_minmax(0,1fr)]"
          >
            <Capa
              titulo={retrato.titulo}
              releaseGroup={retrato.albumId}
              className="w-full"
            />
            <div className="min-w-0">
              <Link
                to={`/album/${albumId}`}
                className="line-clamp-2 leading-snug font-semibold break-words no-underline after:absolute after:inset-0 hover:underline"
              >
                {retrato.titulo}
              </Link>
              <p className="line-clamp-2 text-sm break-words text-tinta-suave">
                {retrato.artista}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                {nota !== undefined && (
                  <span className="flex items-center gap-2 font-semibold">
                    <EstrelasDeLeitura nota={nota} />
                    <span aria-hidden="true">{textoDaNota(nota)}</span>
                  </span>
                )}
                <span className="text-tinta-suave">
                  {data ? formatarData(data) : 'Já conhecia'}
                </span>
              </p>
              <p className="mt-2 line-clamp-4 max-w-[62ch] break-words whitespace-pre-line">
                {resenha}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
