import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { ComPontos } from '../../componentes/ComPontos'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { Escutar } from '../../componentes/Escutar'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { anoDe } from '../../dominio/datas'
import { enderecoDaAba } from '../artista/abas'
import { textoDaPosicao, textoDoFim } from '../artista/textosDaJornada'

/**
 * Logo depois de salvar a primeira escuta (decisão 0051): o que vem agora na
 * jornada, com a crítica deste disco ao lado.
 */
export function ProximoDaJornada({
  jornada,
  titulo,
  aoVerCritica,
}: {
  jornada: JornadaLida
  /** O disco que acabou de ser ouvido. */
  titulo: string
  aoVerCritica: () => void
}) {
  const { proximo, seguinte } = jornada
  const bloco = useRef<HTMLElement>(null)
  const tituloDoBloco = useRef<HTMLHeadingElement>(null)

  // Montado quando o diálogo fecha: recebe o foco e vai ao alto da tela, porque
  // embaixo o aviso o cobriria.
  useEffect(() => {
    tituloDoBloco.current?.focus({ preventScroll: true })
    bloco.current?.scrollIntoView?.({ block: 'start' })
  }, [])

  const verCritica = (
    <button type="button" onClick={aoVerCritica} className={BOTAO_SECUNDARIO}>
      Ver a crítica
    </button>
  )
  // Três linhas, e não duas: “Agora vem” toma parte da primeira.
  const cabecalho =
    'line-clamp-3 break-words leading-[1.15]! outline-none tipo-headline'
  return (
    <section
      ref={bloco}
      aria-labelledby="proximo-titulo"
      // A margem é o topo fixo e um respiro.
      className="mb-8 max-w-[40rem] scroll-mt-28 max-[760px]:scroll-mt-36 max-[340px]:scroll-mt-48 rounded-md border-2 border-sulco-atual bg-superficie p-5 max-[760px]:p-4"
    >
      <p className="text-tinta-suave">{titulo} ouvido.</p>
      {proximo ? (
        <>
          <div className="mt-3 grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4">
            <Capa
              key={proximo.id}
              titulo={proximo.titulo}
              releaseGroup={proximo.id}
              className="w-full"
            />
            <div className="min-w-0">
              <h2
                ref={tituloDoBloco}
                id="proximo-titulo"
                tabIndex={-1}
                className={cabecalho}
              >
                Agora vem {proximo.titulo}
              </h2>
              <p className="mt-2 text-tinta-suave tabular-nums">
                <ComPontos
                  texto={[anoDe(proximo.data), textoDaPosicao(jornada)]
                    .filter((parte) => parte !== null)
                    .join(' · ')}
                />
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Escutar disco={proximo} seguinte={seguinte} />
            <Link
              to={`/album/${proximo.id}`}
              className={`${BOTAO_SECUNDARIO} no-underline`}
            >
              Abrir disco
            </Link>
            {verCritica}
          </div>
        </>
      ) : (
        <>
          <h2
            ref={tituloDoBloco}
            id="proximo-titulo"
            tabIndex={-1}
            className={`mt-1 ${cabecalho}`}
          >
            Jornada completa
          </h2>
          <p className="mt-2 text-tinta-suave">{textoDoFim(jornada)}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={enderecoDaAba(jornada.artistaId, 'jornada')}
              className="inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta no-underline transition-colors hover:bg-primario-hover"
            >
              Ver a jornada completa
            </Link>
            {verCritica}
          </div>
        </>
      )}
    </section>
  )
}
