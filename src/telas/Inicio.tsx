import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { LINK } from '../componentes/estilos'
import { IconeCadeado } from '../componentes/icones'
import { Sulcos } from '../componentes/Sulcos'
import { useBanco } from '../dados/contextoBanco'
import { useLembreteDeBackup } from '../dados/useLembreteDeBackup'
import { useQueroOuvir } from '../dados/consultasDaBiblioteca'
import { useJornadas } from '../dados/consultasDaJornada'
import { useSeguidos } from '../dados/consultasDosSeguidos'
import type { EstadoNaJornada } from '../dominio/jornada'
import { useTituloDaPagina } from '../tituloDaPagina'
import { BuscarUmArtista } from './BuscarUmArtista'
import {
  ContinueSuaJornada,
  type JornadaEmAndamento,
} from './ContinueSuaJornada'
import { JornadasCompletas } from './JornadasCompletas'
import { LembreteDeBackup } from './LembreteDeBackup'
import { QueroOuvir } from './QueroOuvir'
import { ColunaDoInicio } from './ColunaDoInicio'
import { Recomendados } from './Recomendados'
import { BotaoRegistrarUmaEscuta, RegistrarUmDisco } from './RegistrarUmDisco'
import { TrilhasNoInicio } from './TrilhasNoInicio'
import { UltimasResenhas } from './UltimasResenhas'

// Início: com jornada em andamento, "Continue sua jornada" (história 80), a
// fileira Quero ouvir (história 79) e as completas, em duas colunas com as
// resenhas, as recomendações e as novidades (F1-16, decisão 0032). Sem nada
// registrado, explica o ritual.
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
  const seguidos = useSeguidos()
  const lembrar = useLembreteDeBackup()
  const banco = useBanco()
  const escutas = useLiveQuery(() => banco.escutas.toArray(), [banco])
  const focoNoProvisorio = useRef(false)
  const [buscando, setBuscando] = useState(false)
  // Tudo junto: nada pode entrar depois e empurrar a tela.
  const lendo =
    jornadas === undefined ||
    queroOuvir === undefined ||
    lembrar === undefined ||
    seguidos === undefined ||
    escutas === undefined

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
  const lembrete = lembrar && <LembreteDeBackup />
  // Sem nada registrado, o ritual explicado; na Fase 8, a última página das
  // boas-vindas depois do cadastro (decisão 0032).
  if (escutas.length === 0 && jornadas.length === 0)
    return (
      <>
        {lembrete}
        <DiscoPorDisco>
          {fileira('mt-12')}
          <div className="mt-12">
            <TrilhasNoInicio />
          </div>
          <p className="mt-10 text-tinta-suave">
            O que está em alta e o que acabou de sair:{' '}
            <Link to="/novidades" className={LINK}>
              Ver as novidades
            </Link>
          </p>
        </DiscoPorDisco>
      </>
    )
  const conhecidos = new Set([
    ...escutas.map((e) => e.retrato.artistaId),
    ...jornadas.map((j) => j.artistaId),
    ...seguidos.map((s) => s.artistaId),
    ...queroOuvir.map((item) =>
      item.tipo === 'disco' ? item.retrato.artistaId : item.artistaId,
    ),
  ])
  return (
    <>
      {lembrete}
      {/* Duas colunas (F1-16): o que é seu à esquerda, a começar pelas
          jornadas, e as novidades à direita, alinhadas com o título. */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,320px)] items-start gap-x-14 gap-y-14 max-[1000px]:grid-cols-[minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-14">
          {emAndamento.length > 0 ? (
            <ContinueSuaJornada jornadas={emAndamento} />
          ) : completas.length > 0 ? (
            <JornadasCompletas jornadas={completas} telaToda />
          ) : (
            <SuaDiscoteca />
          )}
          <div className="min-[1000px]:hidden">
            <BotaoRegistrarUmaEscuta aoTocar={() => setBuscando(true)} />
          </div>
          {fileira('')}
          <UltimasResenhas escutas={escutas} />
          <Recomendados escutas={escutas} conhecidos={conhecidos} />
          <TrilhasNoInicio />
          {emAndamento.length > 0 && completas.length > 0 && (
            <JornadasCompletas jornadas={completas} />
          )}
        </div>
        <ColunaDoInicio
          escutas={escutas}
          jornadas={jornadas}
          aoRegistrar={() => setBuscando(true)}
        />
      </div>
      <RegistrarUmDisco
        escutas={escutas}
        buscando={buscando}
        aoFecharABusca={() => setBuscando(false)}
      />
    </>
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
            <IconeCadeado className="mt-0.5 size-5 text-destaque" />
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

/** Com escutas e sem jornada: o convite para a próxima, acima do resumo. */
function SuaDiscoteca() {
  return (
    <section aria-labelledby="inicio-titulo">
      <h1
        id="inicio-titulo"
        tabIndex={-1}
        className="tipo-display-compacto outline-none"
      >
        Sua discoteca
      </h1>
      <p className="mt-4 max-w-[40rem] text-tinta-suave">
        Escolha um artista e ouça a obra dele disco por disco, na ordem em que
        saíram.
      </p>
      <BuscarUmArtista className="mt-6" />
    </section>
  )
}
