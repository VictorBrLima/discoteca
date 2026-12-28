import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeMais } from '../../componentes/icones'
import {
  useJornadasProprias,
  type JornadaPropriaLida,
} from '../../dados/consultasDasJornadasProprias'
import { contarOsDiscos } from '../../dominio/colecoes'
import { textoDaOrdem } from '../../dominio/jornadasProprias'

/** As jornadas criadas pela pessoa e o Nova jornada, na Biblioteca (0089, 0098). */
export function SuasJornadas() {
  const lidas = useJornadasProprias()
  return (
    <section aria-labelledby="explorar-jornadas" className="mt-12">
      <h2 id="explorar-jornadas" className="tipo-headline">
        Suas jornadas
      </h2>
      <p className="mt-2 max-w-[60ch] text-tinta-suave">
        Monte um caminho com discos de quem você quiser, na ordem que preferir.
      </p>
      {lidas && lidas.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
          {lidas.map((lida) => (
            <li key={lida.jornada.id}>
              <CartaoDaJornada lida={lida} />
            </li>
          ))}
        </ul>
      )}
      <Link
        to="/jornadas/nova"
        className={`mt-5 no-underline ${BOTAO_SECUNDARIO}`}
      >
        <IconeMais className="size-[18px]" />
        Nova jornada
      </Link>
    </section>
  )
}

function CartaoDaJornada({
  lida: { jornada, progresso },
}: {
  lida: JornadaPropriaLida
}) {
  const { discos, ouvidos, total } = progresso
  return (
    <Link
      to={`/jornadas/${jornada.id}`}
      className="group grid h-full grid-cols-[112px_minmax(0,1fr)] items-start gap-4 rounded-md border border-contorno/45 p-4 no-underline transition-colors hover:border-tinta hover:bg-superficie max-[480px]:grid-cols-[88px_minmax(0,1fr)]"
    >
      <span aria-hidden="true" className="grid grid-cols-2 gap-0.5">
        {discos.slice(0, 4).map((d) => (
          <Capa
            key={d.albumId}
            titulo={d.titulo}
            releaseGroup={d.albumId}
            className="w-full"
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-2 tipo-titulo break-words group-hover:text-destaque">
          {jornada.nome}
        </span>{' '}
        <span className="mt-1 text-sm text-tinta-suave">
          {contarOsDiscos(total)} · {textoDaOrdem(jornada)}
        </span>{' '}
        <span className="mt-2 text-sm font-semibold tabular-nums">
          {ouvidos === total
            ? 'Jornada completa'
            : `${ouvidos} de ${total} ouvidos`}
        </span>
      </span>
    </Link>
  )
}
