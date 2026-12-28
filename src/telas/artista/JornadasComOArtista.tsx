// No fim da aba Jornada, as jornadas de outras pessoas que passam pelo artista
// (decisão 0110): da mais nova, sem ranking nem contagem.

import { useState } from 'react'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { contarOsDiscos } from '../../dominio/colecoes'
import {
  discosNaOrdem,
  rotaDoLink,
  textoDaOrdem,
} from '../../dominio/jornadasProprias'
import { CartaoDeJornada, GRADE_DE_JORNADAS } from '../jornadas/CartaoDeJornada'
import { useJornadasDoArtista } from '../jornadas/useJornadasPublicas'

const A_VISTA = 4

export function JornadasComOArtista({
  mbid,
  nome,
}: {
  mbid: string
  nome?: string
}) {
  const consulta = useJornadasDoArtista(mbid)
  const [todas, setTodas] = useState(false)
  const { data } = consulta
  if (nome === undefined || (!consulta.isError && !data?.length)) return null
  return (
    <section aria-labelledby="jornadas-com-o-artista">
      <h2
        id="jornadas-com-o-artista"
        tabIndex={-1}
        className="tipo-headline break-words outline-none"
      >
        Jornadas com {nome}
      </h2>
      {data ? (
        <>
          <p className="mt-2 max-w-[60ch] text-tinta-suave">
            Criadas por outras pessoas, com discos deste artista no caminho.
          </p>
          <ul className={`mt-5 ${GRADE_DE_JORNADAS}`}>
            {(todas ? data : data.slice(0, A_VISTA)).map(
              ({ codigo, autor, jornada }) => (
                <li key={codigo}>
                  <CartaoDeJornada
                    para={rotaDoLink(jornada.nome, codigo)}
                    nome={jornada.nome}
                    discos={discosNaOrdem(jornada)}
                    meta={`${contarOsDiscos(jornada.discos.length)} · Jornada de ${autor}`}
                    pe={textoDaOrdem(jornada, false)}
                  />
                </li>
              ),
            )}
          </ul>
          {!todas && data.length > A_VISTA && (
            <button
              type="button"
              onClick={() => {
                setTodas(true)
                // O botão some: o foco vai ao título.
                document
                  .getElementById('jornadas-com-o-artista')
                  ?.focus({ preventScroll: true })
              }}
              className={`mt-5 ${BOTAO_SECUNDARIO}`}
            >
              Ver todas ({data.length})
            </button>
          )}
        </>
      ) : (
        <NaoCarregou oQue="as jornadas" consultas={[consulta]} />
      )}
    </section>
  )
}
