// O que é da pessoa (decisões 0093 e 0098): a Biblioteca junta Discos,
// Músicas, Listas e Trilhas em abas, cada uma no seu endereço.

import { useLocation } from 'react-router'
import { Abas, type AbaDaTela } from '../../componentes/Abas'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Favoritas } from '../musicas/Favoritas'
import { Listas } from '../musicas/Listas'
import { DiscosGuardados } from './Biblioteca'
import { AbaDasTrilhas } from './SuasTrilhas'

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
  aba('musicas', 'Músicas', '/minhas-musicas', 'Músicas', Favoritas),
  aba('listas', 'Listas', '/listas', 'Listas', Listas),
  aba('trilhas', 'Trilhas', '/biblioteca/trilhas', 'Biblioteca', AbaDasTrilhas),
]

export function DaBiblioteca() {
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
      <div className="mt-6 border-b border-linha max-[760px]:mt-3">
        <Abas rotulo="Biblioteca" abas={ABAS} atual={atual.id} />
      </div>
      {ABAS.map((a) => (
        <div
          key={a.id}
          role="tabpanel"
          id={a.idDoPainel}
          aria-labelledby={a.idDaAba}
          hidden={a !== atual}
          className="pt-8 max-[760px]:pt-5"
        >
          {a === atual && <a.Conteudo />}
        </div>
      ))}
    </section>
  )
}
