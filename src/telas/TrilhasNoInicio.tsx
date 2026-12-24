import { Link } from 'react-router'
import { LINK } from '../componentes/estilos'
import { useTrilhasLidas } from '../dados/consultasDasTrilhas'
import { TRILHAS } from '../dados/trilhas/catalogo'
import { CartaoDaTrilha } from './trilhas/CartaoDaTrilha'

/** As trilhas de gênero no Início (Fase 5): as começadas primeiro. */
export function TrilhasNoInicio() {
  const lidas = useTrilhasLidas(TRILHAS)
  if (!lidas) return null
  return (
    <section aria-labelledby="inicio-trilhas">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <h2 id="inicio-trilhas" className="tipo-headline">
          Trilhas de gênero
        </h2>
        <Link to="/trilhas" className={LINK}>
          Ver as trilhas
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
        {lidas.slice(0, 2).map((lida) => (
          <li key={lida.trilha.id}>
            <CartaoDaTrilha lida={lida} compacto />
          </li>
        ))}
      </ul>
    </section>
  )
}
