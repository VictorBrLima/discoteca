// As trilhas de gênero (Fase 5): a história de um gênero em discos-chave,
// década a década. As começadas vêm primeiro.

import { useTrilhasLidas } from '../../dados/consultasDasTrilhas'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { CartaoDaTrilha } from './CartaoDaTrilha'

export function Trilhas() {
  useTituloDaPagina('Trilhas de gênero')
  const lidas = useTrilhasLidas(TRILHAS)
  return (
    <div className="conteudo pt-12 max-[760px]:pt-8">
      <div className="max-w-[64rem]">
        <h1
          id="trilhas-titulo"
          tabIndex={-1}
          className="tipo-display outline-none"
        >
          Trilhas de gênero
        </h1>
        <p className="mt-3 max-w-[60ch] text-tinta-suave">
          A história de um gênero em discos-chave, década a década, na ordem de
          lançamento. Cada disco diz por que importa e de onde veio a escolha.
        </p>
        {lidas && (
          <ul className="mt-10 grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
            {lidas.map((lida) => (
              <li key={lida.trilha.id}>
                <CartaoDaTrilha lida={lida} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
