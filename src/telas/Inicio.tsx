import { useLiveQuery } from 'dexie-react-hooks'
import { Suspense, useCallback, useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BotaoRegistrarUmaEscuta } from '../componentes/RegistrarUmDisco'
import { useCelular } from '../componentes/useCelular'
import { IconeCadeado } from '../componentes/icones'
import { Sulcos } from '../componentes/Sulcos'
import { useVisitante } from '../conta/useVisitante'
import { useBanco } from '../dados/contextoBanco'
import { useLembreteDeBackup } from '../dados/useLembreteDeBackup'
import { useQueroOuvir } from '../dados/consultasDaBiblioteca'
import { useJornadas } from '../dados/consultasDaJornada'
import { useJornadasProprias } from '../dados/consultasDasJornadasProprias'
import { useSeguidos } from '../dados/consultasDosSeguidos'
import type { EstadoNaJornada } from '../dominio/jornada'
import { useTituloDaPagina } from '../tituloDaPagina'
import { PARA_COMECAR_O_DIARIO } from './apresentacao/irPara'
import { Apresentacao } from './apresentacao/porDemanda'
import { BuscarUmArtista } from './BuscarUmArtista'
import { ContinueSuaJornada } from './ContinueSuaJornada'
import { ConviteParaInstalar } from './ConviteParaInstalar'
import { DiscoDaVezNoInicio } from './DiscoDaVezNoInicio'
import { JornadasCompletas } from './JornadasCompletas'
import { jornadasDoInicio } from './jornadasDoInicio'
import { LembreteDeBackup } from './LembreteDeBackup'
import { QueroOuvir } from './QueroOuvir'
import { ColunaDoInicio } from './ColunaDoInicio'
import { Recomendados } from './Recomendados'
import { LinkDasNovidades } from './novidades/LinkDasNovidades'
import { TrilhasNoInicio } from './TrilhasNoInicio'
import { UltimasResenhas } from './UltimasResenhas'

// Início: com jornada em andamento, "Continue sua jornada" (história 80), a
// fileiras Quero ouvir e Quero conhecer (história 79) e as completas, em duas colunas com as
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
    texto: 'Um toque abre a edição certa no streaming que você usa.',
  },
  {
    titulo: 'Registre sua escuta',
    texto: 'Sua nota, uma resenha e as faixas que marcaram.',
  },
]

export function Inicio() {
  useTituloDaPagina()
  const jornadas = useJornadas()
  const proprias = useJornadasProprias()
  const queroOuvir = useQueroOuvir()
  const seguidos = useSeguidos()
  const lembrar = useLembreteDeBackup()
  const banco = useBanco()
  const visitante = useVisitante()
  const celular = useCelular()
  const escutas = useLiveQuery(() => banco.escutas.toArray(), [banco])
  const focoNoProvisorio = useRef(false)
  // Tudo junto: nada pode entrar depois e empurrar a tela.
  const lendo =
    jornadas === undefined ||
    proprias === undefined ||
    queroOuvir === undefined ||
    lembrar === undefined ||
    seguidos === undefined ||
    escutas === undefined

  // O Layout leva o foco ao título quando a tela abre. Se o banco, ou a página
  // de quem não tem conta, ainda não chegou, o foco passa do título provisório
  // para o definitivo.
  const passarOFoco = useCallback(() => {
    if (!focoNoProvisorio.current) return
    focoNoProvisorio.current = false
    document.getElementById('inicio-titulo')?.focus()
  }, [])
  useEffect(() => {
    if (!lendo && !visitante) passarOFoco()
  }, [lendo, visitante, passarOFoco])
  const provisorio = (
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

  // Sem conta, a página que conta o que é a Discoteca (decisão 0069).
  if (visitante)
    return (
      <Suspense fallback={provisorio}>
        <Apresentacao
          aoCriarConta={() => visitante.pedirConta(PARA_COMECAR_O_DIARIO)}
        />
        <AoChegar acao={passarOFoco} />
      </Suspense>
    )
  if (lendo) return provisorio
  const { emAndamento, completas } = jornadasDoInicio(jornadas, proprias)
  const fileiras = (className: string) => (
    <QueroOuvir itens={queroOuvir} className={className} />
  )
  const lembrete = lembrar && <LembreteDeBackup />
  // Sem nada registrado, o ritual explicado; na Fase 8, a última página das
  // boas-vindas depois do cadastro (decisão 0032).
  if (escutas.length + jornadas.length + proprias.length === 0)
    return (
      <>
        {lembrete}
        <DiscoPorDisco>
          {fileiras('mt-12')}
          <div className="mt-12">
            <TrilhasNoInicio />
          </div>
          <p className="mt-10 text-tinta-suave">
            O que está em alta e o que acabou de sair: <LinkDasNovidades />
          </p>
        </DiscoPorDisco>
      </>
    )
  const conhecidos = new Set([
    ...escutas.map((e) => e.retrato.artistaId),
    ...jornadas.map((j) => j.artistaId),
    ...proprias.flatMap((p) => p.jornada.discos.map((d) => d.artistaId)),
    ...seguidos.map((s) => s.artistaId),
    ...queroOuvir.map((item) =>
      item.tipo === 'disco' ? item.retrato.artistaId : item.artistaId,
    ),
  ])
  // No celular, a capa do disco da vez encosta no topo (decisão 0095).
  const naCapa = celular && emAndamento.length > 0
  return (
    <>
      {!naCapa && lembrete}
      {/* Duas colunas (F1-16): o que é seu à esquerda, a começar pelas
          jornadas, e as novidades à direita, alinhadas com o título. */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,320px)] items-start gap-x-14 gap-y-14 max-[1000px]:grid-cols-[minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-14">
          {naCapa ? (
            <DiscoDaVezNoInicio jornadas={emAndamento} />
          ) : emAndamento.length > 0 ? (
            <ContinueSuaJornada jornadas={emAndamento} />
          ) : completas.length > 0 ? (
            <JornadasCompletas jornadas={completas} telaToda />
          ) : (
            <SuaDiscoteca />
          )}
          {/* No celular, o Registrar fica na barra (decisão 0093). */}
          <div className="max-[760px]:hidden min-[1000px]:hidden">
            <BotaoRegistrarUmaEscuta primario={emAndamento.length === 0} />
          </div>
          {naCapa && lembrete}
          {/* Abaixo do primeiro bloco: o navegador pode oferecer a instalação
              com a tela já aberta. Uma faixa por vez. */}
          {!lembrar && <ConviteParaInstalar escutas={escutas.length} />}
          {fileiras('')}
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
          registrarPrimario={emAndamento.length === 0}
        />
      </div>
    </>
  )
}

/** Dentro de um Suspense: avisa quando o que ele esperava entrou na tela. */
function AoChegar({ acao }: { acao: () => void }) {
  useEffect(acao, [acao])
  return null
}

/**
 * Sem jornada: o que é a Discoteca e por onde começar. O que a pessoa já
 * guardou (children) vem antes dos passos.
 */
export function DiscoPorDisco({ children }: { children: ReactNode }) {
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
          <p className="mt-6">Qual artista você quer conhecer melhor?</p>
          <BuscarUmArtista className="mt-3" />
          <ComecePorAqui />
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

/** Um primeiro passo sem precisar pensar num nome (decisão 0058). */
const PARA_COMECAR = [
  { id: 'a74b1b7f-71a5-4011-9441-d0b5e4122711', nome: 'Radiohead' },
  { id: '1bfa27e3-0376-4206-a772-4586e25a64f5', nome: 'Milton Nascimento' },
  { id: '7b543eba-995a-4c30-a37e-f8cac424f167', nome: 'Novos Baianos' },
  { id: '5b11f4ce-a62d-471e-81fc-a69a8278c7da', nome: 'Nirvana' },
  { id: 'fc63a914-272d-4b95-9221-61adcce6f793', nome: 'Gal Costa' },
  { id: '63aa26c3-d59b-4da4-84ac-716b54f1ef4d', nome: 'Tame Impala' },
]

function ComecePorAqui() {
  return (
    <div className="mt-5">
      <h2 id="comece-por-aqui" className="text-tinta-suave">
        Ou comece por um destes:
      </h2>
      <ul
        aria-labelledby="comece-por-aqui"
        className="mt-2 flex flex-wrap gap-2"
      >
        {PARA_COMECAR.map(({ id, nome }) => (
          <li key={id}>
            <Link
              to={`/artista/${id}/jornada`}
              className="inline-flex min-h-11 items-center rounded-md border border-contorno px-3.5 font-semibold no-underline transition-colors hover:border-tinta hover:bg-superficie"
            >
              {nome}
            </Link>
          </li>
        ))}
      </ul>
    </div>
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
