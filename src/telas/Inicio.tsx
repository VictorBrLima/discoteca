import { useEffect, useRef, type ReactNode } from 'react'
import { Sulcos } from '../componentes/Sulcos'
import { useQueroOuvir } from '../dados/consultasDaBiblioteca'
import { useJornadas } from '../dados/consultasDaJornada'
import type { EstadoNaJornada } from '../dominio/jornada'
import { useTituloDaPagina } from '../tituloDaPagina'
import { BuscarUmArtista } from './BuscarUmArtista'
import {
  ContinueSuaJornada,
  type JornadaEmAndamento,
} from './ContinueSuaJornada'
import { JornadasCompletas } from './JornadasCompletas'
import { QueroOuvir } from './QueroOuvir'

// Início: com jornada em andamento, "Continue sua jornada" (história 80), a
// fileira Quero ouvir (história 79) e as completas. Sem jornada nenhuma,
// explica o ritual. A busca fica no topo.
const SEM_JORNADA = Array<EstadoNaJornada>(12).fill('falta')

const PASSOS = [
  {
    titulo: 'Escolha um artista',
    texto:
      'A discografia aparece na ordem em que aconteceu, só com os discos originais.',
  },
  {
    titulo: 'Ouça o próximo disco',
    texto: 'Um toque abre a edição certa no Spotify.',
  },
  {
    titulo: 'Registre sua escuta',
    texto: 'Sua nota, uma resenha curta e as faixas que marcaram.',
  },
]

export function Inicio() {
  useTituloDaPagina()
  const jornadas = useJornadas()
  const queroOuvir = useQueroOuvir()
  const focoNoProvisorio = useRef(false)
  // Os dois juntos: a fileira não pode entrar depois e empurrar a tela.
  const lendo = jornadas === undefined || queroOuvir === undefined

  // O Layout leva o foco ao título quando a tela abre. Se o banco ainda estava
  // lendo, o foco passa do título provisório para o definitivo.
  useEffect(() => {
    if (lendo || !focoNoProvisorio.current) return
    focoNoProvisorio.current = false
    document.getElementById('inicio-titulo')?.focus()
  }, [lendo])

  if (lendo)
    return (
      <h1
        tabIndex={-1}
        className="sr-only"
        onFocus={() => {
          focoNoProvisorio.current = true
        }}
        onBlur={() => {
          focoNoProvisorio.current = false
        }}
      >
        Início
      </h1>
    )
  const emAndamento = jornadas.filter(
    (j): j is JornadaEmAndamento => j.proximo !== null,
  )
  const completas = jornadas.filter((j) => j.proximo === null)
  const fileira = (className: string) =>
    queroOuvir.length > 0 && (
      <QueroOuvir itens={queroOuvir} className={className} />
    )
  if (emAndamento.length > 0)
    return (
      <>
        <ContinueSuaJornada jornadas={emAndamento} />
        {fileira('mt-14')}
        {completas.length > 0 && <JornadasCompletas jornadas={completas} />}
      </>
    )
  return completas.length > 0 ? (
    <>
      <JornadasCompletas jornadas={completas} telaToda />
      {fileira('mt-14')}
    </>
  ) : (
    <DiscoPorDisco>{fileira('mt-12')}</DiscoPorDisco>
  )
}

/**
 * Sem jornada: o que é a Discoteca e por onde começar. O que a pessoa já
 * guardou (children) vem antes dos passos.
 */
function DiscoPorDisco({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="inicio-titulo">
      <div className="grid items-center gap-x-12 md:grid-cols-[auto_minmax(0,40rem)] md:justify-start">
        {/* No computador, o disco fica à esquerda do texto, junto dele. */}
        <Sulcos
          discos={SEM_JORNADA}
          tamanho={260}
          className="hidden md:block"
        />
        <div>
          <Sulcos
            discos={SEM_JORNADA}
            tamanho={96}
            className="mb-6 md:hidden"
          />
          <h1
            id="inicio-titulo"
            tabIndex={-1}
            className="tipo-display outline-none"
          >
            Disco por disco
          </h1>
          <p className="mt-5 tipo-rotulo">
            Percorra a obra de um artista na ordem em que os discos saíram.
          </p>
          <BuscarUmArtista className="mt-6" />
          <p className="mt-6 flex items-start gap-3 text-tinta-suave">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
              className="mt-0.5 size-5 flex-none fill-none stroke-destaque"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
              <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
            </svg>
            Sua opinião vem primeiro: a crítica e os prêmios de cada disco só
            abrem depois que você o ouve.
          </p>
        </div>
      </div>
      {children}
      <ol className="mt-12 grid gap-x-10 gap-y-8 border-t border-linha pt-8 md:grid-cols-3">
        {PASSOS.map((passo, i) => (
          <li key={passo.titulo} className="flex gap-4">
            <span
              aria-hidden="true"
              className="min-w-7 flex-none tipo-numeral text-tinta-suave max-[760px]:text-[36px]"
            >
              {i + 1}
            </span>
            <div className="pt-1">
              <h2 className="tipo-titulo">{passo.titulo}</h2>
              <p className="mt-1.5 text-tinta-suave">{passo.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
