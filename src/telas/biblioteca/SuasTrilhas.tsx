// As trilhas que a pessoa começou (decisão 0093): na aba Trilhas da Biblioteca,
// as mexidas por último, numa fileira só; em "Ver todas", a lista inteira.

import { Link } from 'react-router'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { useCelular } from '../../componentes/useCelular'
import { Vazio } from '../../componentes/Vazio'
import { Voltar } from '../../componentes/Voltar'
import { suasTrilhas, useTrilhasLidas } from '../../dados/consultasDasTrilhas'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BUSCAR_ACIMA } from '../acima'
import { SuasJornadas } from '../jornadas/SuasJornadas'
import { TrilhaEmLinha, TrilhaEmPe } from '../trilhas/CartaoDaTrilha'

/** Quantas cabem numa fileira. */
const NO_CELULAR = 2
const NO_COMPUTADOR = 4

function useSuasTrilhas() {
  const lidas = useTrilhasLidas(TRILHAS)
  return lidas && suasTrilhas(lidas)
}

export function AbaDasTrilhas() {
  const suas = useSuasTrilhas()
  const emDestaque = useCelular() ? NO_CELULAR : NO_COMPUTADOR
  if (!suas) return null
  return (
    <>
      {suas.length === 0 ? (
        <Vazio
          titulo="Nenhuma trilha ainda"
          texto="Uma trilha conta a história de um gênero em discos-chave. As que você começar ficam aqui."
        >
          <Link to="/explorar" className={`no-underline ${BOTAO_SECUNDARIO}`}>
            Achar trilhas em Buscar
          </Link>
        </Vazio>
      ) : (
        <section aria-labelledby="suas-trilhas">
          <div className="mb-3 flex min-h-11 items-center justify-between gap-x-5">
            <h2 id="suas-trilhas" className="tipo-headline">
              Suas trilhas
            </h2>
            {suas.length > emDestaque && (
              <Link
                to="/biblioteca/trilhas/todas"
                className={`${LINK} inline-flex min-h-11 items-center font-semibold`}
              >
                Ver todas ({suas.length})
              </Link>
            )}
          </div>
          <ul className="grid grid-cols-4 gap-x-6 gap-y-5 max-[760px]:grid-cols-2 max-[760px]:gap-x-3.5">
            {suas.slice(0, emDestaque).map((lida) => (
              <li key={lida.trilha.id} className="min-w-0">
                <TrilhaEmPe lida={lida} />
              </li>
            ))}
          </ul>
          <Link
            to="/explorar"
            className={`mt-6 justify-center no-underline max-[760px]:w-full ${BOTAO_SECUNDARIO}`}
          >
            Achar mais trilhas em Buscar
          </Link>
        </section>
      )}
      <SuasJornadas />
    </>
  )
}

/** A lista inteira, uma trilha por linha. */
export function SuasTrilhas() {
  useTituloDaPagina('Suas trilhas')
  const suas = useSuasTrilhas()
  return (
    <div className="max-w-[48rem]">
      <Voltar acima={{ para: '/biblioteca', nome: 'Biblioteca' }} />
      <h1 tabIndex={-1} className="mt-6 tipo-display outline-none">
        Suas trilhas
      </h1>
      {suas &&
        (suas.length === 0 ? (
          <p className="mt-5 text-tinta-suave">
            As trilhas que você começar ficam aqui.{' '}
            <Link to={BUSCAR_ACIMA.para} className={LINK}>
              Achar uma trilha
            </Link>
          </p>
        ) : (
          <ul className="mt-5 border-b border-linha">
            {suas.map((lida) => (
              <li key={lida.trilha.id} className="border-t border-linha">
                <TrilhaEmLinha lida={lida} />
              </li>
            ))}
          </ul>
        ))}
    </div>
  )
}
