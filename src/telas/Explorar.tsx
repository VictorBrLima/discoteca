// Explorar (decisão 0058): a porta única para descobrir música, com as
// trilhas de gênero, as Novidades e a Comunidade, que antes só se achavam por
// dentro do Início.

import { Link } from 'react-router'
import { LINK } from '../componentes/estilos'
import { IconeSeta } from '../componentes/icones'
import { useVisitante } from '../conta/useVisitante'
import { useTrilhasLidas } from '../dados/consultasDasTrilhas'
import { TRILHAS } from '../dados/trilhas/catalogo'
import { useTituloDaPagina } from '../tituloDaPagina'
import { useServicoDaComunidade } from './comunidade/useComunidade'
import { CartaoDaTrilha } from './trilhas/CartaoDaTrilha'

/** Quantas trilhas a tela mostra; o resto fica na página delas. */
const TRILHAS_A_VISTA = 6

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
        O que ouvir agora: a história de um gênero, o que acabou de sair e o que
        outras pessoas estão ouvindo.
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
          />
        )}
      </ul>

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
            {lidas.slice(0, TRILHAS_A_VISTA).map((lida) => (
              <li key={lida.trilha.id}>
                <CartaoDaTrilha lida={lida} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Porta({
  para,
  nome,
  texto,
}: {
  para: string
  nome: string
  texto: string
}) {
  return (
    <li className="relative flex items-center gap-4 border-b border-linha py-5 transition-colors hover:bg-superficie">
      <div className="min-w-0 flex-1">
        <h2 className="tipo-headline">
          <Link
            to={para}
            className="no-underline after:absolute after:inset-0 hover:underline"
          >
            {nome}
          </Link>
        </h2>
        <p className="mt-1 max-w-[60ch] text-tinta-suave">{texto}</p>
      </div>
      <IconeSeta className="size-5 flex-none rotate-180 text-tinta-suave" />
    </li>
  )
}
