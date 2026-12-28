// Os gêneros e as décadas, no fim do Buscar.

import { useState } from 'react'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { EXPLORAR } from '../../dados/explorar'
import { nomeDoGenero } from '../../dominio/generos'
import { compararNomes } from '../../dominio/texto'
import { nomeDaDecada } from '../../dominio/trilhas'
import { Etiqueta, EtiquetaDoGenero, Etiquetas } from './Etiquetas'

/** Quantos gêneros aparecem antes de Ver todos, os mais conhecidos primeiro. */
const GENEROS_A_VISTA = 24
const GENEROS_NO_CELULAR = 8

export const ID_DOS_GENEROS = 'explorar-generos'
export const ID_DAS_DECADAS = 'explorar-decadas'
/** O Buscar leva o foco ao título, abaixo do topo e, no celular, do campo. */
const TITULO =
  'mb-5 tipo-headline outline-none scroll-mt-[calc(var(--topo)+1.5rem)] max-[760px]:scroll-mt-[calc(var(--topo)+5.5rem)]'

export function Decadas() {
  return (
    <section aria-labelledby={ID_DAS_DECADAS} className="mt-12">
      <h2 id={ID_DAS_DECADAS} tabIndex={-1} className={TITULO}>
        Décadas
      </h2>
      <Etiquetas rotulo="Décadas">
        {EXPLORAR.decadas.map((d) => (
          <Etiqueta key={d} para={`/decada/${d}`} nome={nomeDaDecada(d)} />
        ))}
      </Etiquetas>
    </section>
  )
}

/** Os mais conhecidos primeiro; com todos à vista, em ordem alfabética. */
export function Generos() {
  const [todos, setTodos] = useState(false)
  const generos = todos
    ? [...EXPLORAR.generos].sort((a, b) =>
        compararNomes(nomeDoGenero(a.nome), nomeDoGenero(b.nome)),
      )
    : EXPLORAR.generos.slice(0, GENEROS_A_VISTA)
  return (
    <section aria-labelledby={ID_DOS_GENEROS} className="mt-12">
      <h2 id={ID_DOS_GENEROS} tabIndex={-1} className={TITULO}>
        Gêneros
      </h2>
      <Etiquetas rotulo="Gêneros">
        {generos.map((g, i) => (
          <EtiquetaDoGenero
            key={g.id}
            id={g.id}
            className={
              todos || i < GENEROS_NO_CELULAR ? '' : 'max-[760px]:hidden'
            }
          />
        ))}
      </Etiquetas>
      {EXPLORAR.generos.length > GENEROS_A_VISTA && (
        <button
          type="button"
          aria-expanded={todos}
          onClick={() => setTodos(!todos)}
          className={`mt-5 ${BOTAO_SECUNDARIO}`}
        >
          {todos
            ? 'Ver só os mais conhecidos'
            : `Ver os ${EXPLORAR.generos.length} gêneros`}
        </button>
      )}
    </section>
  )
}
