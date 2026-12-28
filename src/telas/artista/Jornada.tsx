// A jornada do artista (F1-8, decisão 0021): começar, o disco da vez, o fim,
// a troca de modo e parar. A Visão geral mostra o resumo; a aba, o resto.

import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { ErroApi } from '../../api'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { Capa } from '../../componentes/Capa'
import { BOTAO_REGISTRAR } from '../../componentes/estilos'
import { IconeRegistrar } from '../../componentes/icones'
import { Escutar } from '../../componentes/Escutar'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { useCelular } from '../../componentes/useCelular'
import { useJornada, type JornadaLida } from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useExigirConta } from '../../conta/useVisitante'
import { useRegistro } from '../../dados/contextoBanco'
import { anoDe } from '../../dominio/datas'
import type { DiscoDoArtista } from '../../dominio/discografia'
import {
  discosDoModo,
  totaisDosModos,
  type DiscoDaDiscografia,
} from '../../dominio/jornada'
import { hojeLocal, retratoDoDisco } from '../../dominio/registro'
import type { Modo } from '../../dominio/tipos'
import { DialogoDosConhecidos } from './DialogoDosConhecidos'
import { DiscoEntreOsVizinhos } from './DiscoEntreOsVizinhos'
import { EscolhaDoModo } from './EscolhaDoModo'
import { JornadasComOArtista } from './JornadasComOArtista'
import { LinhaDoTempo } from './LinhaDoTempo'
import { PrimeirasImpressoes } from './PrimeirasImpressoes'
import {
  contarDiscos,
  MODOS,
  nomeDoModo,
  textoDoFim,
  textoDoProgresso,
} from './textosDaJornada'
import { useDiscografia } from './useDiscografia'
import { VoceCompletou } from './VoceCompletou'

const PRIMARIO =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-primario px-4 font-semibold text-primario-tinta no-underline transition-colors hover:bg-primario-hover'
const SECUNDARIO =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-contorno px-4 font-semibold no-underline transition-colors hover:border-tinta hover:bg-superficie'
const LINK_DE_ACAO =
  'min-h-11 font-semibold underline decoration-contorno decoration-1 underline-offset-4 hover:decoration-destaque'

type RefDoTitulo = RefObject<HTMLHeadingElement | null>

interface Props {
  mbid: string
  nome?: string
}

type Fase = 'sem' | 'andamento' | 'completa'

const faseDe = (j: JornadaLida | null): Fase =>
  j === null ? 'sem' : j.proximo ? 'andamento' : 'completa'

/**
 * O botão que o usuário tocou some quando a jornada começa, para ou se
 * completa: o foco vai ao título do que entrou no lugar. Na primeira leitura,
 * o foco fica onde está.
 */
function useFocoNaTroca(jornada: JornadaLida | null | undefined): RefDoTitulo {
  const titulo = useRef<HTMLHeadingElement>(null)
  const anterior = useRef<Fase>(undefined)
  const fase = jornada === undefined ? undefined : faseDe(jornada)
  useEffect(() => {
    if (fase === undefined) return
    if (anterior.current !== undefined && anterior.current !== fase)
      titulo.current?.focus()
    anterior.current = fase
  }, [fase])
  return titulo
}

/** "1997 · Disco 3 de 9 · 2 ouvidos" */
function metaDoDisco(disco: DiscoDaDiscografia, jornada: JornadaLida): string {
  const ano = anoDe(disco.data)
  return [ano, textoDoProgresso(jornada)].filter((p) => p !== null).join(' · ')
}

/**
 * Na Visão geral, só o convite (história 18): começada, a jornada está na
 * faixa, logo acima, e o disco da vez, marcado na grade (decisão 0053).
 */
export function JornadaNaVisaoGeral({ mbid, nome }: Props) {
  const jornada = useJornada(mbid)
  const titulo = useRef<HTMLHeadingElement>(null)
  const { data } = useDiscografia(mbid)
  const convidou = useRef(false)

  // O convite some com o botão tocado: o foco vai ao nome do artista, no alto,
  // onde a jornada acabou de aparecer.
  useEffect(() => {
    if (jornada === undefined) return
    if (jornada && convidou.current)
      document.getElementById('artista-titulo')?.focus()
    convidou.current = jornada === null
  }, [jornada])

  if (jornada !== null) return jornada && <JaComecada />
  // Sem a discografia, a grade logo abaixo já diz que está carregando, que
  // falhou ou que não há discos.
  return data && data.discos.length > 0 && nome !== undefined ? (
    <ComecarJornada
      mbid={mbid}
      nome={nome}
      discos={data.discos}
      titulo={titulo}
    />
  ) : null
}

/**
 * Quem entrou para começar a jornada e já a tinha na conta: não há o que
 * concluir. Sem isto, parar a jornada a começaria de novo (decisão 0070).
 */
function JaComecada() {
  useAoEntrar('jornada', () => {})
  useAoEntrar('conhecidos', () => {})
  return null
}

/** A aba Jornada. */
export function Jornada({ mbid, nome }: Props) {
  const jornada = useJornada(mbid)
  const titulo = useFocoNaTroca(jornada)

  if (jornada === undefined) return null
  if (jornada !== null)
    return (
      // O disco da vez, a linha do tempo e, antes da primeira escuta, as
      // Primeiras impressões; o modo em uma linha (decisão 0052).
      <div className="flex min-w-0 flex-col gap-12">
        <JaComecada />
        <div className="flex flex-col gap-3">
          {jornada.proximo ? (
            <DiscoDaVez
              jornada={jornada}
              disco={jornada.proximo}
              titulo={titulo}
            />
          ) : (
            <JornadaCompleta jornada={jornada} titulo={titulo} />
          )}
          <ModoDaJornada jornada={jornada} />
        </div>
        {/* Completa, abre com o que ela rendeu; o próximo modo vem no fim. */}
        {!jornada.proximo && jornada.ouvidos > 0 && (
          <VoceCompletou jornada={jornada} />
        )}
        <LinhaDoTempo
          jornada={jornada}
          acao={jornada.proximo && <JaConheco jornada={jornada} />}
        />
        {!jornada.proximo && <ProximoModo jornada={jornada} />}
        {/* Servem para provar o estilo: ouvido um disco, já foi provado. */}
        {jornada.proximo && jornada.ouvidos === 0 && (
          <PrimeirasImpressoes mbid={mbid} />
        )}
        <JornadasComOArtista mbid={mbid} nome={nome} />
      </div>
    )
  return (
    <div className="flex max-w-[64rem] flex-col gap-12">
      <SemJornada mbid={mbid} nome={nome} titulo={titulo} />
      <PrimeirasImpressoes mbid={mbid} />
      <JornadasComOArtista mbid={mbid} nome={nome} />
    </div>
  )
}

/** O convite para começar, ou o estado da discografia de que ele depende. */
function SemJornada({ mbid, nome, titulo }: Props & { titulo: RefDoTitulo }) {
  const consulta = useDiscografia(mbid)
  if (consulta.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  if (!consulta.data || nome === undefined)
    return (
      <section aria-labelledby="jornada-titulo">
        <TituloDaJornada titulo={titulo}>Comece a jornada</TituloDaJornada>
        <EscolhendoODisco
          texto="Carregando os discos…"
          pedido={{ tipo: 'artista', id: mbid }}
          className="py-10"
        />
      </section>
    )
  if (consulta.data.discos.length === 0)
    return (
      <p className="text-tinta-suave">
        A Discoteca não tem discos oficiais de {nome}.
      </p>
    )
  return (
    <ComecarJornada
      mbid={mbid}
      nome={nome}
      discos={consulta.data.discos}
      titulo={titulo}
    />
  )
}

function TituloDaJornada({
  titulo,
  children,
}: {
  titulo: RefDoTitulo
  children: string
}) {
  return (
    <h2
      ref={titulo}
      id="jornada-titulo"
      tabIndex={-1}
      className="cartaz-em-duas-linhas tipo-headline break-words outline-none"
    >
      {children}
    </h2>
  )
}

function ComecarJornada({
  mbid,
  nome,
  discos,
  titulo,
}: {
  mbid: string
  nome: string
  discos: readonly DiscoDoArtista[]
  titulo: RefDoTitulo
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const [hoje] = useState(() => hojeLocal(new Date()))
  const totais = totaisDosModos(discos, hoje)
  // Um artista só de singles não tem Essencial: vale o primeiro com discos.
  const padrao = MODOS.find((m) => totais[m.modo] > 0)?.modo
  const [escolhido, setEscolhido] = useState<Modo>()
  const modo = escolhido ?? padrao
  const doModo = modo ? discosDoModo(discos, modo, hoje) : []
  const doUsuario = useRegistroDosDiscos(doModo.map((d) => d.id))
  const [marcando, setMarcando] = useState(false)
  const exigirConta = useExigirConta()
  useAoEntrar('jornada', (intencao) => {
    setEscolhido(intencao.modo)
    void comecar(intencao.modo)
  })
  useAoEntrar('conhecidos', (intencao) => {
    setEscolhido(intencao.modo)
    setMarcando(true)
  })
  if (!modo) return null
  const naoOuvidos = doModo.filter(
    (d) => doUsuario?.get(d.id)?.situacao !== 'ouvido',
  )

  function comecar(noModo: Modo) {
    return registro
      .comecarJornada({
        artistaId: mbid,
        nome,
        modo: noModo,
        discos: [...discos],
      })
      .catch(() =>
        avisar({ texto: 'Não deu para começar a jornada. Tente de novo.' }),
      )
  }

  return (
    <section aria-labelledby="jornada-titulo" className="max-w-[40rem]">
      <TituloDaJornada titulo={titulo}>Comece a jornada</TituloDaJornada>
      <p className="mt-2 mb-5 text-tinta-suave">
        Ouça {nome} na ordem de lançamento, um disco por vez.
      </p>
      <EscolhaDoModo
        legenda="Quais discos entram"
        modo={modo}
        totais={totais}
        aoEscolher={setEscolhido}
      />
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            if (!exigirConta('começar a jornada', { tipo: 'jornada', modo }))
              void comecar(modo)
          }}
          className={PRIMARIO}
        >
          Começar jornada
        </button>
        {doUsuario && naoOuvidos.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const intencao = { tipo: 'conhecidos', modo } as const
              if (!exigirConta('marcar o que você já ouviu', intencao))
                setMarcando(true)
            }}
            className={SECUNDARIO}
          >
            Já conheço alguns
          </button>
        )}
      </div>
      {marcando && doUsuario && (
        <DialogoDosConhecidos
          artistaId={mbid}
          nome={nome}
          discos={naoOuvidos}
          confirmar="Marcar e começar"
          aoMarcar={() => comecar(modo)}
          aoFechar={() => setMarcando(false)}
        />
      )}
    </section>
  )
}

/** Com a jornada em curso, os discos que o usuário já conhecia. */
function JaConheco({ jornada }: { jornada: JornadaLida }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className={SECUNDARIO}
      >
        Já conheço alguns
      </button>
      {aberto && (
        <DialogoDosConhecidos
          artistaId={jornada.artistaId}
          nome={jornada.nome}
          discos={jornada.contados.filter(
            (_, i) => jornada.estados[i] !== 'ouvido',
          )}
          aoFechar={() => setAberto(false)}
        />
      )}
    </>
  )
}

function DiscoDaVez({
  jornada,
  disco,
  titulo,
}: {
  jornada: JornadaLida
  disco: DiscoDaDiscografia
  titulo: RefDoTitulo
}) {
  const [aberta, setAberta] = useState<EscutaAberta>()
  const celular = useCelular()
  const registrar = () =>
    setAberta({
      modo: 'registrar',
      retrato: retratoDoDisco(disco, jornada.nome, jornada.artistaId),
    })
  return (
    <>
      {celular ? (
        <DiscoEntreOsVizinhos
          jornada={jornada}
          disco={disco}
          meta={metaDoDisco(disco, jornada)}
          titulo={titulo}
          aoRegistrar={registrar}
        />
      ) : (
        <section
          aria-labelledby="jornada-titulo"
          className="grid grid-cols-[240px_minmax(0,1fr)] gap-x-7 gap-y-5 rounded-md border-2 border-sulco-atual bg-superficie p-6"
        >
          <Capa
            key={disco.id}
            titulo={disco.titulo}
            releaseGroup={disco.id}
            className="row-span-2 w-full"
          />
          {/* Ao marcar como ouvido, o leitor de tela diz qual é o próximo. */}
          <div aria-live="polite" className="min-w-0 self-end">
            <TituloDaJornada titulo={titulo}>{disco.titulo}</TituloDaJornada>
            <p className="mt-3 text-tinta-suave tabular-nums">
              {metaDoDisco(disco, jornada)}
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <Escutar disco={disco} seguinte={jornada.seguinte} />
            <button
              type="button"
              onClick={registrar}
              className={BOTAO_REGISTRAR}
            >
              <IconeRegistrar />
              Registrar escuta
            </button>
            <Link
              to={`/album/${disco.id}`}
              className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold no-underline transition-colors hover:bg-superficie-elevada"
            >
              Abrir disco
            </Link>
          </div>
        </section>
      )}
      {/* Fora dos dois: virar o celular não perde o que se escreve. */}
      {aberta && (
        <RegistrarEscuta
          aberto={aberta}
          aoFechar={() => setAberta(undefined)}
        />
      )}
    </>
  )
}

function useTrocaDeModo(jornada: JornadaLida) {
  const registro = useRegistro()
  const avisar = useAvisar()
  return async (modo: Modo) => {
    try {
      const desfazer = await registro.trocarModo(jornada.artistaId, modo)
      avisar({
        texto: `Modo ${nomeDoModo(modo)}: a jornada tem ${contarDiscos(jornada.totais[modo])}.`,
        desfazer,
        muda: [`modo:${jornada.artistaId}`],
      })
    } catch {
      avisar({ texto: 'Não deu para trocar o modo. Tente de novo.' })
    }
  }
}

function JornadaCompleta({
  jornada,
  titulo,
}: {
  jornada: JornadaLida
  titulo: RefDoTitulo
}) {
  return (
    <section aria-labelledby="jornada-titulo">
      <TituloDaJornada titulo={titulo}>Jornada completa</TituloDaJornada>
      <p className="mt-2 text-tinta-suave">{textoDoFim(jornada)}</p>
    </section>
  )
}

function ProximoModo({ jornada }: { jornada: JornadaLida }) {
  const trocar = useTrocaDeModo(jornada)
  // O próximo modo maior com disco a mais; os modos crescem nesta ordem.
  const atual = MODOS.findIndex((m) => m.modo === jornada.modo)
  const maior = MODOS.slice(atual + 1).find(
    (m) => jornada.totais[m.modo] > jornada.total,
  )
  if (!maior) return null
  return (
    <section
      aria-labelledby="proximo-modo-titulo"
      className="border-t border-linha pt-10"
    >
      <h2 id="proximo-modo-titulo" className="tipo-headline">
        A jornada pode continuar
      </h2>
      <p className="mt-2 text-tinta-suave">
        O modo {nomeDoModo(maior.modo)} tem mais{' '}
        {contarDiscos(jornada.totais[maior.modo] - jornada.total)}. O que você
        já ouviu continua contando.
      </p>
      <button
        type="button"
        onClick={() => void trocar(maior.modo)}
        className={`mt-5 ${PRIMARIO}`}
      >
        Continuar no modo {nomeDoModo(maior.modo)}
      </button>
    </section>
  )
}

/** Trocar de modo (história 27) e parar, com Desfazer (decisão 0021). */
function ModoDaJornada({ jornada }: { jornada: JornadaLida }) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const registro = useRegistro()
  const avisar = useAvisar()
  const trocar = useTrocaDeModo(jornada)

  async function parar() {
    try {
      const desfazer = await registro.pararJornada(jornada.artistaId)
      avisar({
        texto: `Jornada de ${jornada.nome} parada. Suas escutas continuam guardadas.`,
        desfazer,
        // O Desfazer da troca de modo já não valeria sem a jornada.
        muda: [`jornada:${jornada.artistaId}`, `modo:${jornada.artistaId}`],
      })
    } catch {
      avisar({ texto: 'Não deu para parar a jornada. Tente de novo.' })
    }
  }

  return (
    <section aria-label="Modo da jornada">
      <div className="flex flex-wrap items-center gap-x-5">
        <p className="text-tinta-suave">
          {nomeDoModo(jornada.modo)}, {contarDiscos(jornada.total)}
        </p>
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={id}
          aria-label={aberto ? 'Fechar os modos' : 'Trocar o modo'}
          onClick={() => setAberto((a) => !a)}
          className={LINK_DE_ACAO}
        >
          {aberto ? 'Fechar' : 'Trocar'}
        </button>
        <button
          type="button"
          onClick={() => void parar()}
          className={LINK_DE_ACAO}
        >
          Parar jornada
        </button>
      </div>
      <div id={id} hidden={!aberto} className="mt-3 max-w-[40rem]">
        {aberto && (
          <EscolhaDoModo
            legenda="Trocar de modo não apaga o que você já ouviu"
            modo={jornada.modo}
            totais={jornada.totais}
            // Fica aberto: com as setas do teclado, cada opção já troca.
            aoEscolher={(modo) => void trocar(modo)}
          />
        )}
      </div>
    </section>
  )
}
