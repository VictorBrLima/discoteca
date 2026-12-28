import { Link } from 'react-router'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeMais } from '../../componentes/icones'
import {
  useJornadasProprias,
  type JornadaPropriaLida,
} from '../../dados/consultasDasJornadasProprias'
import { contarOsDiscos } from '../../dominio/colecoes'
import { textoDaOrdem } from '../../dominio/jornadasProprias'
import { CartaoDeJornada, GRADE_DE_JORNADAS } from './CartaoDeJornada'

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
        <ul className={`mt-5 ${GRADE_DE_JORNADAS}`}>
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
    <CartaoDeJornada
      para={`/jornadas/${jornada.id}`}
      nome={jornada.nome}
      discos={discos}
      meta={`${contarOsDiscos(total)} · ${textoDaOrdem(jornada)}`}
      pe={
        ouvidos === total
          ? 'Jornada completa'
          : `${ouvidos} de ${total} ouvidos`
      }
    />
  )
}
