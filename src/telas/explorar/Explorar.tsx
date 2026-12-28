// Explorar (decisões 0058 e 0067): a porta única para descobrir música, com as
// Novidades, a Comunidade, o que saiu neste dia, as trilhas, os gêneros e as
// décadas.

import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { IconeSeta } from '../../componentes/icones'
import { useVisitante } from '../../conta/useVisitante'
import { useTrilhasLidas } from '../../dados/consultasDasTrilhas'
import { EXPLORAR } from '../../dados/explorar'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import { nomeDoGenero } from '../../dominio/generos'
import { compararNomes } from '../../dominio/texto'
import { nomeDaDecada } from '../../dominio/trilhas'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { AvisosNovos } from '../comunidade/AvisosNovos'
import { useServicoDaComunidade } from '../comunidade/useComunidade'
import { SuasJornadas } from '../jornadas/SuasJornadas'
import { CartaoDaTrilha } from '../trilhas/CartaoDaTrilha'
import { Etiqueta, EtiquetaDoGenero, Etiquetas } from './Etiquetas'
import { NesteDia } from './NesteDia'

/** Quantas trilhas a tela mostra; o resto fica na página delas. */
const TRILHAS_A_VISTA = 6
/** No celular, uma embaixo da outra, elas esconderiam o resto. */
const TRILHAS_NO_CELULAR = 3
/** Quantos gêneros aparecem antes de Ver todos, os mais conhecidos primeiro. */
const GENEROS_A_VISTA = 24
const GENEROS_NO_CELULAR = 8

export function Explorar() {
  useTituloDaPagina('Explorar')
  const lidas = useTrilhasLidas(TRILHAS)
  const comunidade = useServicoDaComunidade()
  const visitante = useVisitante()
  return (
    <div>
      <h1
        id="explorar-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Explorar
      </h1>
      <p className="mt-3 max-w-[60ch] text-tinta-suave">
        O que ouvir agora: uma trilha, um gênero, uma década, o que acabou de
        sair e o que outras pessoas estão ouvindo.
      </p>

      <ul className="mt-10 border-t border-linha max-[760px]:mt-8">
        <Porta
          para="/novidades"
          nome="Novidades"
          texto={
            visitante
              ? 'O que está em alta, os lançamentos de cada país e o que vem por aí.'
              : 'O que está em alta, os lançamentos dos seus artistas e o que vem por aí.'
          }
        />
        {comunidade !== null && (
          <Porta
            para="/comunidade"
            nome="Comunidade"
            texto="As resenhas e as listas que as pessoas publicaram."
          >
            {!visitante && <AvisosNovos />}
          </Porta>
        )}
      </ul>

      <SuasJornadas />

      <section aria-labelledby="explorar-trilhas" className="mt-12">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
          <h2 id="explorar-trilhas" className="tipo-headline">
            Trilhas de gênero
          </h2>
          <Link to="/trilhas" className={LINK}>
            Ver todas as trilhas
          </Link>
        </div>
        {lidas && (
          <ul className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
            {lidas.slice(0, TRILHAS_A_VISTA).map((lida, i) => (
              <li
                key={lida.trilha.id}
                className={i < TRILHAS_NO_CELULAR ? '' : 'max-[760px]:hidden'}
              >
                <CartaoDaTrilha lida={lida} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <NesteDia />

      <Generos />

      <section aria-labelledby="explorar-decadas" className="mt-12">
        <h2 id="explorar-decadas" className="mb-5 tipo-headline">
          Décadas
        </h2>
        <Etiquetas rotulo="Décadas">
          {EXPLORAR.decadas.map((d) => (
            <Etiqueta key={d} para={`/decada/${d}`} nome={nomeDaDecada(d)} />
          ))}
        </Etiquetas>
      </section>
    </div>
  )
}

/** Os mais conhecidos primeiro; com todos à vista, em ordem alfabética. */
function Generos() {
  const [todos, setTodos] = useState(false)
  const generos = todos
    ? [...EXPLORAR.generos].sort((a, b) =>
        compararNomes(nomeDoGenero(a.nome), nomeDoGenero(b.nome)),
      )
    : EXPLORAR.generos.slice(0, GENEROS_A_VISTA)
  return (
    <section aria-labelledby="explorar-generos" className="mt-12">
      <h2 id="explorar-generos" className="mb-5 tipo-headline">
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

function Porta({
  para,
  nome,
  texto,
  children,
}: {
  para: string
  nome: string
  texto: string
  /** Ao lado do nome. */
  children?: ReactNode
}) {
  return (
    <li className="relative flex items-center gap-4 border-b border-linha py-5 transition-colors hover:bg-superficie">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className="tipo-headline">
            <Link
              to={para}
              className="no-underline after:absolute after:inset-0 hover:underline"
            >
              {nome}
            </Link>
          </h2>
          {children}
        </div>
        <p className="mt-1 max-w-[60ch] text-tinta-suave">{texto}</p>
      </div>
      <IconeSeta className="size-5 flex-none rotate-180 text-tinta-suave" />
    </li>
  )
}
