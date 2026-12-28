// As trilhas de gênero (Fase 5): a história de um gênero em discos-chave,
// década a década. As começadas vêm primeiro; as outras, por origem.

import { useId } from 'react'
import { Voltar } from '../../componentes/Voltar'
import {
  useTrilhasLidas,
  type TrilhaLida,
} from '../../dados/consultasDasTrilhas'
import { GRUPOS_DAS_TRILHAS, TRILHAS } from '../../dados/trilhas/catalogo'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { useExplorarAcima } from '../acima'
import { CartaoDaTrilha } from './CartaoDaTrilha'

export function Trilhas() {
  useTituloDaPagina('Trilhas de gênero')
  const lidas = useTrilhasLidas(TRILHAS)
  return (
    <div className="max-w-[64rem]">
      <Voltar acima={useExplorarAcima()} />
      <h1
        id="trilhas-titulo"
        tabIndex={-1}
        className="mt-6 tipo-display outline-none"
      >
        Trilhas de gênero
      </h1>
      <p className="mt-3 max-w-[60ch] text-tinta-suave">
        A história de um gênero em discos-chave, década a década, na ordem de
        lançamento. Cada disco diz por que importa e de onde veio a escolha.
      </p>
      {lidas && (
        <>
          <Grupo
            nome="Suas trilhas"
            lidas={lidas.filter((l) => l.guardada !== null)}
          />
          {GRUPOS_DAS_TRILHAS.map(({ nome, trilhas }) => (
            <Grupo
              key={nome}
              nome={nome}
              lidas={lidas.filter(
                (l) =>
                  l.guardada === null &&
                  trilhas.some((t) => t.id === l.trilha.id),
              )}
            />
          ))}
        </>
      )}
    </div>
  )
}

function Grupo({
  nome,
  lidas,
}: {
  nome: string
  lidas: readonly TrilhaLida[]
}) {
  const id = useId()
  if (lidas.length === 0) return null
  return (
    <section aria-labelledby={id} className="mt-12 max-[760px]:mt-10">
      <h2 id={id} className="mb-4 tipo-headline">
        {nome}
      </h2>
      <ul className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
        {lidas.map((lida) => (
          <li key={lida.trilha.id}>
            <CartaoDaTrilha lida={lida} />
          </li>
        ))}
      </ul>
    </section>
  )
}
