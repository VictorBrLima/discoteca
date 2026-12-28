import { Link } from 'react-router'
import { LINK } from '../componentes/estilos'
import { useCelular } from '../componentes/useCelular'
import { suasTrilhas, useTrilhasLidas } from '../dados/consultasDasTrilhas'
import { TRILHAS } from '../dados/trilhas/catalogo'
import { CartaoDaTrilha, TrilhaEmPe } from './trilhas/CartaoDaTrilha'

/**
 * As trilhas de gênero no Início (Fase 5): as começadas primeiro. No celular,
 * em duas colunas e, com alguma começada, só as da pessoa (decisão 0095).
 */
export function TrilhasNoInicio() {
  const lidas = useTrilhasLidas(TRILHAS)
  const celular = useCelular()
  if (!lidas) return null
  const suas = celular ? suasTrilhas(lidas) : []
  const comSuas = suas.length > 0
  return (
    <section aria-labelledby="inicio-trilhas">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <h2 id="inicio-trilhas" className="tipo-headline">
          {comSuas ? 'Suas trilhas' : 'Trilhas de gênero'}
        </h2>
        <Link
          to={comSuas ? '/biblioteca/trilhas/todas' : '/trilhas'}
          className={LINK}
        >
          {comSuas ? `Ver todas (${suas.length})` : 'Ver as trilhas'}
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-4 max-[760px]:gap-x-3.5">
        {(comSuas ? suas : lidas).slice(0, 2).map((lida) => (
          <li key={lida.trilha.id} className="min-w-0">
            {celular ? (
              <TrilhaEmPe lida={lida} />
            ) : (
              <CartaoDaTrilha lida={lida} compacto />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
