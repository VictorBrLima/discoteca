// As telas do que é da pessoa (decisão 0093). No celular, a Biblioteca junta
// Discos, Músicas, Listas e Trilhas em abas, nos endereços que já existiam; no
// computador, a Biblioteca e Minhas Músicas continuam separadas.

import { useLocation } from 'react-router'
import { Abas, type AbaDaTela } from '../../componentes/Abas'
import { useCelular } from '../../componentes/useCelular'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Favoritas } from '../musicas/Favoritas'
import { Listas } from '../musicas/Listas'
import { MinhasMusicas } from '../musicas/MinhasMusicas'
import { Biblioteca, DiscosGuardados } from './Biblioteca'
import { AbaDasTrilhas, SuasTrilhas } from './SuasTrilhas'

interface Aba extends AbaDaTela {
  /** O título da página; o Voltar da tela seguinte o mostra. */
  titulo: string
  Conteudo: () => React.ReactNode
}

const aba = (
  id: string,
  nome: string,
  endereco: string,
  titulo: string,
  Conteudo: Aba['Conteudo'],
): Aba => ({
  id,
  nome,
  endereco,
  titulo,
  Conteudo,
  idDaAba: `biblioteca-aba-${id}`,
  idDoPainel: `biblioteca-painel-${id}`,
})

const ABAS = [
  aba('discos', 'Discos', '/biblioteca', 'Biblioteca', DiscosGuardados),
  aba('musicas', 'Músicas', '/minhas-musicas', 'Minhas Músicas', Favoritas),
  aba('listas', 'Listas', '/listas', 'Listas', Listas),
  aba('trilhas', 'Trilhas', '/biblioteca/trilhas', 'Biblioteca', AbaDasTrilhas),
]

export function DaBiblioteca() {
  const celular = useCelular()
  const { pathname } = useLocation()
  if (celular) return <EmAbas />
  if (pathname === '/biblioteca') return <Biblioteca />
  // No computador, as trilhas da pessoa são uma página só.
  if (pathname === '/biblioteca/trilhas') return <SuasTrilhas />
  return <MinhasMusicas />
}

function EmAbas() {
  const { pathname } = useLocation()
  const atual = ABAS.find((a) => a.endereco === pathname) ?? ABAS[0]
  useTituloDaPagina(atual.titulo)
  return (
    <section aria-labelledby="biblioteca-titulo">
      <h1
        id="biblioteca-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Biblioteca
      </h1>
      <div className="mt-3 border-b border-linha">
        <Abas rotulo="Biblioteca" abas={ABAS} atual={atual.id} />
      </div>
      {ABAS.map((a) => (
        <div
          key={a.id}
          role="tabpanel"
          id={a.idDoPainel}
          aria-labelledby={a.idDaAba}
          hidden={a !== atual}
          className="pt-5"
        >
          {a === atual && <a.Conteudo />}
        </div>
      ))}
    </section>
  )
}
