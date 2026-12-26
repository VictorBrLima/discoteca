// As peças que se repetem nas cenas da página inicial sem conta.

import { Capa } from '../../componentes/Capa'
import type { DiscoDeExemplo } from './exemplos'
import { irParaAParte, type Parte } from './irPara'

/** Decorativa: o título está escrito ao lado, ou a cena o descreve. */
export function CapaDoExemplo({
  disco,
  grande,
}: {
  disco: DiscoDeExemplo
  grande?: boolean
}) {
  return (
    <Capa
      titulo={disco.titulo}
      releaseGroup={disco.id}
      grande={grande}
      className="capa"
    />
  )
}

/** O pé de um trecho preso: em que passo está e como pular. */
export function PeDoTrecho({
  passos = 0,
  vez = 0,
  para,
}: {
  passos?: number
  vez?: number
  para: Parte
}) {
  return (
    <div className="pe">
      {passos > 0 && (
        <span className="passos" aria-hidden="true">
          {Array.from({ length: passos }, (_, i) => (
            <i key={i} className={i === vez ? 'vez' : undefined} />
          ))}
        </span>
      )}
      <button
        type="button"
        onClick={() => irParaAParte(para)}
        className="min-h-11 px-1 tipo-rotulo text-tinta-suave underline underline-offset-4 hover:text-tinta"
      >
        Pular esta parte
      </button>
    </div>
  )
}
