import { Link } from 'react-router'
import { BOTAO_PRIMARIO, LINK } from '../../componentes/estilos'
import { FotoDoArtista } from '../../componentes/FotoDoArtista'
import { SANGRA } from '../../componentes/pontaAPonta'
import type { ResultadoDeArtista } from '../../componentes/busca/resultados'
import type { Visitante } from '../../conta/useVisitante'
import { PARA_COMECAR_O_DIARIO } from '../apresentacao/irPara'
import { ARTISTAS_PARA_COMECAR } from '../artistasParaComecar'
import { TrilhasNoInicio } from '../TrilhasNoInicio'

const ARTISTAS = ARTISTAS_PARA_COMECAR as readonly ResultadoDeArtista[]

/**
 * O Início de quem está no app instalado sem conta (decisão 0105): a página
 * longa do site já virou a abertura; aqui, a conta e por onde começar.
 */
export function InicioDoApp({ visitante }: { visitante: Visitante }) {
  return (
    <>
      <section
        aria-labelledby="inicio-titulo"
        className={`${SANGRA} -mt-8 bg-cobalto px-[clamp(16px,3.4vw,48px)] pt-7 pb-6 text-papel`}
      >
        <h1
          id="inicio-titulo"
          tabIndex={-1}
          className="tipo-display leading-none! outline-none"
        >
          Comece a sua história
        </h1>
        <p className="mt-4">
          Com uma conta, você guarda notas, resenhas e jornadas.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() =>
              visitante.pedirConta(PARA_COMECAR_O_DIARIO, {
                tipo: 'escolher-artistas',
              })
            }
            className={`flex-1 whitespace-nowrap ${BOTAO_PRIMARIO} bg-mostarda! text-vinil!`}
          >
            Criar conta grátis
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() =>
              visitante.pedirConta(undefined, { tipo: 'escolher-artistas' })
            }
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-cobalto-claro px-[18px] tipo-rotulo transition-colors hover:bg-cobalto-fundo"
          >
            Entrar
          </button>
        </div>
      </section>
      <section aria-labelledby="comece-por-um-artista" className="mt-10">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
          <h2 id="comece-por-um-artista" className="tipo-headline">
            Comece por um artista
          </h2>
          <Link to="/explorar" className={LINK}>
            Buscar outro
          </Link>
        </div>
        <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
          {ARTISTAS.map(({ mbid, nome, foto }) => (
            <li key={mbid} className="min-w-0">
              <Link
                to={`/artista/${mbid}/jornada`}
                className="group block tipo-rotulo no-underline"
              >
                <FotoDoArtista
                  nome={nome}
                  foto={foto}
                  largura={220}
                  redondo={false}
                  className="mb-2 aspect-square w-full"
                />
                <span className="group-hover:underline">{nome}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-10">
        <TrilhasNoInicio />
      </div>
    </>
  )
}
