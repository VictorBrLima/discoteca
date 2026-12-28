// Explorar (decisões 0058 e 0067): a porta única para descobrir música, com as
// Novidades, a Comunidade, o que saiu neste dia, as trilhas, os gêneros e as
// décadas.

import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { IconeSeta } from '../../componentes/icones'
import { useCelular } from '../../componentes/useCelular'
import { useVisitante } from '../../conta/useVisitante'
import { useTrilhasLidas } from '../../dados/consultasDasTrilhas'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { AvisosNovos } from '../comunidade/AvisosNovos'
import { useServicoDaComunidade } from '../comunidade/useComunidade'
import { SuasJornadas } from '../jornadas/SuasJornadas'
import { CartaoDaTrilha } from '../trilhas/CartaoDaTrilha'
import { Buscar } from './Buscar'
import { NesteDia } from './NesteDia'
import { Decadas, Generos } from './Secoes'

/** Quantas trilhas a tela mostra; o resto fica na página delas. */
const TRILHAS_A_VISTA = 6
/** No celular, uma embaixo da outra, elas esconderiam o resto. */
const TRILHAS_NO_CELULAR = 3

/** No celular, o Explorar faz parte da página Buscar (decisão 0093). */
export function Explorar() {
  return useCelular() ? <Buscar /> : <Portas />
}

function Portas() {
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

      <Decadas />
    </div>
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
