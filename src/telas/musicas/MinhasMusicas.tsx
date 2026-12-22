// Minhas Músicas (fase-1.md, Telas; decisão 0025): as abas Favoritas e
// Listas, cada uma com o seu endereço.

import { useLocation } from 'react-router'
import { Abas } from '../../componentes/Abas'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Favoritas } from './Favoritas'
import { Listas } from './Listas'

const aba = (id: string, nome: string, endereco: string) => ({
  id,
  nome,
  endereco,
  idDaAba: `musicas-aba-${id}`,
  idDoPainel: `musicas-painel-${id}`,
})
const FAVORITAS = aba('favoritas', 'Favoritas', '/minhas-musicas')
const LISTAS = aba('listas', 'Listas', '/listas')

export function MinhasMusicas() {
  const { pathname } = useLocation()
  const atual = pathname === LISTAS.endereco ? LISTAS : FAVORITAS
  useTituloDaPagina(atual === LISTAS ? 'Listas' : 'Minhas Músicas')

  return (
    <section aria-labelledby="musicas-titulo" className="max-w-[72rem]">
      <h1
        id="musicas-titulo"
        tabIndex={-1}
        // Em duas linhas, o acento do Ú encostaria na de cima.
        className="tipo-display leading-none! outline-none"
      >
        Minhas Músicas
      </h1>
      <div className="mt-6 border-b border-linha max-[760px]:mt-4">
        <Abas
          rotulo="Minhas Músicas"
          abas={[FAVORITAS, LISTAS]}
          atual={atual.id}
        />
      </div>
      {[FAVORITAS, LISTAS].map((a) => (
        <div
          key={a.id}
          role="tabpanel"
          id={a.idDoPainel}
          aria-labelledby={a.idDaAba}
          hidden={a !== atual}
          className="pt-8 max-[760px]:pt-6"
        >
          {a === atual && (a === LISTAS ? <Listas /> : <Favoritas />)}
        </div>
      ))}
    </section>
  )
}
