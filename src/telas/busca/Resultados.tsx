// A página de resultados (decisão 0103): tudo o que responde ao texto, com o
// mais importante no alto e uma seção para cada tipo. O filtro mostra um tipo
// só, com todos os achados dele.

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AvisoDeFalha, SemInternet } from '../../componentes/busca/AvisoDeFalha'
import {
  chaveDoAchado,
  semRepetir,
  type AchadoDaBusca,
} from '../../componentes/busca/achados'
import { BuscaDaPagina } from '../../componentes/busca/Busca'
import { BotaoDaBusca } from '../../componentes/busca/BotaoDaBusca'
import type { ColecaoDaBusca } from '../../componentes/busca/colecoes'
import { enderecoDosResultados } from '../../componentes/busca/enderecos'
import type {
  Aba,
  ResultadoDeAlbum,
  ResultadoDeArtista,
  ResultadoDeMusica,
} from '../../componentes/busca/resultados'
import { useMistura } from '../../componentes/busca/useMistura'
import { Carrossel } from '../../componentes/Carrossel'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { Esqueleto, EsqueletoDeLinhas } from '../../componentes/Esqueleto'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { useCelular } from '../../componentes/useCelular'
import { Vazio } from '../../componentes/Vazio'
import { useVisitante } from '../../conta/useVisitante'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { useServicoDaComunidade } from '../comunidade/useComunidade'
import { ARTISTAS_PARA_COMECAR } from '../artistasParaComecar'
import { CartaoDoAchado } from './CartaoDoAchado'
import { MelhorResultado } from './MelhorResultado'
import { MusicasDaBusca } from './MusicasDaBusca'
import { useObraDoArtista } from './useObraDoArtista'

const FILTROS = [
  { id: 'artistas', nome: 'Artistas' },
  { id: 'discos', nome: 'Discos' },
  { id: 'musicas', nome: 'Músicas' },
  { id: 'listas', nome: 'Listas' },
  { id: 'jornadas', nome: 'Jornadas' },
  { id: 'pessoas', nome: 'Pessoas' },
] as const
type Filtro = (typeof FILTROS)[number]['id']

/** Quantas músicas ficam ao lado do melhor resultado. */
const MUSICAS_A_VISTA = 4

const GRADE =
  'grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-7 max-[760px]:grid-cols-2 max-[760px]:gap-x-3.5 max-[760px]:gap-y-5'

export function Resultados() {
  const [parametros, setParametros] = useSearchParams()
  const texto = parametros.get('q')?.trim() ?? ''
  const pedido = parametros.get('tipo')
  const comPessoas = useServicoDaComunidade() !== null
  const filtros = FILTROS.filter((f) => f.id !== 'pessoas' || comPessoas)
  const filtro = filtros.find((f) => f.id === pedido)?.id
  const celular = useCelular()
  useTituloDaPagina(texto ? `Resultados para “${texto}”` : 'Buscar')

  // No celular, os chips rolam para o lado: o marcado fica à vista.
  const chips = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const linha = chips.current
    const marcado = linha?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (linha && marcado)
      linha.scrollLeft =
        marcado.offsetLeft - (linha.clientWidth - marcado.offsetWidth) / 2
  }, [filtro, texto])

  function filtrar(id?: Filtro) {
    const novos = new URLSearchParams({ q: texto })
    if (id) novos.set('tipo', id)
    // O filtro não é outra tela: o Voltar sai da busca.
    setParametros(novos, { replace: true, preventScrollReset: true })
  }

  return (
    <div>
      <h1
        tabIndex={-1}
        className={
          celular ? 'sr-only' : 'tipo-headline break-words outline-none'
        }
      >
        {texto ? `Resultados para “${texto}”` : 'Buscar'}
      </h1>
      {celular && (
        <div className="sticky top-(--topo) z-10 -mx-4 min-h-18 bg-fundo px-4 py-3 transition-[top] duration-200 has-[[data-busca-aberta]]:z-60 motion-reduce:transition-none">
          <BuscaDaPagina paraComecar={ARTISTAS_PARA_COMECAR} />
        </div>
      )}
      {texto ? (
        <>
          <div
            ref={chips}
            role="group"
            aria-label="O que mostrar"
            className={`relative ${LINHA_DE_CHIPS} min-[761px]:mt-4`}
          >
            <Chip
              nome="Tudo"
              marcado={filtro === undefined}
              aoTocar={() => filtrar()}
            />
            {filtros.map(({ id, nome }) => (
              <Chip
                key={id}
                nome={nome}
                marcado={filtro === id}
                aoTocar={() => filtrar(id)}
              />
            ))}
          </div>
          {/* Outro texto é outra página: nada do anterior fica na tela. */}
          <Achados key={texto} texto={texto} filtro={filtro} />
        </>
      ) : (
        <div className="mt-6">
          <Vazio
            titulo="O que você quer achar?"
            texto="Escreva no campo o nome de um artista, um disco, uma música, uma trilha ou uma lista."
          >
            <Link to="/explorar" className={`${BOTAO_SECUNDARIO} no-underline`}>
              Ver as trilhas e os gêneros
            </Link>
          </Vazio>
        </div>
      )}
    </div>
  )
}

/** O que cada filtro procura fora da Discoteca: só o tipo dele. */
const DE_FORA: Record<Filtro, readonly Aba[]> = {
  artistas: ['artistas'],
  discos: ['albuns'],
  musicas: ['musicas'],
  listas: [],
  jornadas: [],
  pessoas: [],
}

const DA_COMUNIDADE = [
  { tipo: 'listas', nome: 'as listas' },
  { tipo: 'jornadas', nome: 'as jornadas' },
  { tipo: 'pessoas', nome: 'as pessoas' },
] as const

function Achados({ texto, filtro }: { texto: string; filtro?: Filtro }) {
  const mistura = useMistura(texto, true, {
    // No filtro, o que tem o mesmo nome também conta.
    dispensaAFonte: filtro ? undefined : 'artista',
    fontes: filtro && DE_FORA[filtro],
  })
  const { emOrdem, buscando, demorando, erro } = mistura
  // Só o que não vai mudar de lugar: o certo, ou o melhor de todas as respostas.
  const melhor =
    mistura.certo || !buscando || demorando ? mistura.melhor : undefined
  const artista = melhor?.aba === 'artistas' ? melhor : undefined
  // A obra só serve a quem mostra discos ou músicas.
  const comObra = !filtro || filtro === 'discos' || filtro === 'musicas'
  const obra = useObraDoArtista(
    // Sem internet, ela traria discos que não abrem.
    comObra && !mistura.semInternet ? artista : undefined,
  )

  const doTipo = <T extends AchadoDaBusca>(aba: T['aba']) =>
    emOrdem.filter((a): a is T => a.aba === aba)
  const artistas = doTipo<ResultadoDeArtista>('artistas')
  // Os discos de quem se procura vêm primeiro, na ordem de lançamento.
  const discos = semRepetir(
    [...obra.discos, ...doTipo<ResultadoDeAlbum>('albuns')],
    chaveDoAchado,
  )
  const porNome = doTipo<ResultadoDeMusica>('musicas')
  const doArtista = (m: ResultadoDeMusica) => m.artistaMbid === artista?.mbid
  const musicas = semRepetir(
    [
      ...porNome.filter(doArtista),
      ...obra.musicas,
      ...porNome.filter((m) => !doArtista(m)),
    ],
    (m) => m.chave,
  )
  const trilhas = [...mistura.trilhas, ...mistura.jornadas]
  const { listas, pessoas } = mistura
  const daComunidade = Object.values(mistura.comunidade)
  // Num filtro, só a falha dele; em Tudo, a de cada um.
  const queFalharam = DA_COMUNIDADE.filter(
    ({ tipo }) =>
      mistura.comunidade[tipo].isError && (!filtro || filtro === tipo),
  )
  const chegando =
    buscando || daComunidade.some((c) => c.isLoading) || obra.carregando

  const avisos = (
    <>
      {mistura.semInternet && <SemInternet className="mt-8" />}
      {erro && (
        <AvisoDeFalha
          texto={erro.message}
          aoTentar={mistura.tentarDeNovo}
          className="mt-8 max-w-[60ch]"
        />
      )}
      {obra.falhou && !erro && (
        <NaoCarregou
          oQue="todos os discos deste artista"
          consultas={[obra.discografia]}
          className="mt-8"
        />
      )}
      {queFalharam.length > 0 && !mistura.semInternet && (
        <NaoCarregou
          oQue={new Intl.ListFormat('pt-BR').format(
            queFalharam.map((c) => c.nome),
          )}
          consultas={daComunidade}
          className="mt-8"
        />
      )}
    </>
  )
  const status = (
    <p
      role="status"
      className={demorando ? 'mt-5 tipo-pequeno text-tinta-suave' : 'sr-only'}
    >
      {demorando
        ? 'Está demorando. A busca continua.'
        : chegando
          ? 'Buscando…'
          : emOrdem.length === 0
            ? 'Nada encontrado.'
            : 'Resultados prontos.'}
    </p>
  )

  if (filtro) {
    const achados = {
      artistas,
      discos,
      musicas,
      listas,
      jornadas: trilhas,
      pessoas,
    }[filtro]
    // Cada filtro espera só o que é dele.
    const esperando = {
      artistas: mistura.artistas.buscandoRemotos,
      discos: mistura.albuns.buscandoRemotos || obra.carregando,
      musicas: mistura.musicas.buscandoRemotos || obra.carregandoMusicas,
      listas: mistura.comunidade.listas.isLoading,
      jornadas: mistura.comunidade.jornadas.isLoading,
      pessoas: mistura.comunidade.pessoas.isLoading,
    }[filtro]
    return (
      <div className="mt-7">
        {status}
        {filtro === 'musicas' ? (
          <MusicasDaBusca musicas={musicas} emColunas />
        ) : (
          <ul className={GRADE}>
            {achados.map((achado) => (
              <li key={chaveDoAchado(achado)} className="min-w-0">
                <CartaoDoAchado achado={achado} />
              </li>
            ))}
          </ul>
        )}
        {esperando && (
          <div className={achados.length > 0 ? 'mt-6' : ''}>
            {filtro === 'musicas' ? (
              <EsqueletoDeLinhas quantas={4} />
            ) : (
              <EsqueletoDaEstante />
            )}
          </div>
        )}
        {!esperando && achados.length === 0 && (
          <NadaNoFiltro filtro={filtro} texto={texto} />
        )}
        {filtro === 'artistas' && mistura.artistas.procurarOutros && (
          <BotaoDaBusca
            aoTocar={mistura.artistas.procurarOutros}
            className="mt-8"
          >
            Procurar outros artistas
          </BotaoDaBusca>
        )}
        {avisos}
      </div>
    )
  }

  if (
    !chegando &&
    emOrdem.length === 0 &&
    !erro &&
    queFalharam.length === 0 &&
    !mistura.semInternet
  )
    return (
      <div className="mt-8">
        {status}
        <Vazio
          titulo={`Nada encontrado para “${texto}”`}
          texto="Confira a grafia ou tente com menos palavras."
        >
          <Link to="/explorar" className={`${BOTAO_SECUNDARIO} no-underline`}>
            Ver as trilhas e os gêneros
          </Link>
        </Vazio>
      </div>
    )

  const outro = (a: AchadoDaBusca) =>
    !melhor || chaveDoAchado(a) !== chaveDoAchado(melhor)
  const verTudo = (tipo: Filtro) => enderecoDosResultados(texto, tipo)
  const musicasAVista = musicas.filter(outro)
  const esperandoMusicas =
    mistura.musicas.buscandoRemotos || obra.carregandoMusicas

  return (
    <>
      {status}
      <div className="mt-7 grid grid-cols-[5fr_7fr] items-start gap-x-10 gap-y-10 max-[900px]:grid-cols-1">
        {(melhor || buscando) && (
          <Secao titulo="Melhor resultado">
            {melhor ? (
              <MelhorResultado
                achado={melhor}
                ouvidos={obra.ouvidos}
                total={obra.discos.length}
              />
            ) : (
              <Esqueleto className="h-60 rounded-md" />
            )}
          </Secao>
        )}
        {(musicasAVista.length > 0 || esperandoMusicas) && (
          <Secao
            titulo="Músicas"
            verTudo={
              musicasAVista.length > MUSICAS_A_VISTA
                ? { para: verTudo('musicas'), nome: 'Ver todas' }
                : undefined
            }
          >
            {musicasAVista.length > 0 ? (
              <MusicasDaBusca
                musicas={musicasAVista.slice(0, MUSICAS_A_VISTA)}
              />
            ) : (
              <EsqueletoDeLinhas quantas={MUSICAS_A_VISTA} />
            )}
          </Secao>
        )}
      </div>

      <div className="mt-12 grid gap-12 max-[760px]:mt-10 max-[760px]:gap-10">
        <Estante
          titulo="Discos"
          achados={obra.carregando ? [] : discos.filter(outro)}
          esperando={obra.carregando || mistura.albuns.buscandoRemotos}
          verTudo={{ para: verTudo('discos'), nome: 'Ver todos' }}
          setas={['Discos anteriores', 'Próximos discos']}
        />
        <Estante
          titulo="Artistas"
          achados={artistas.filter(outro)}
          verTudo={{ para: verTudo('artistas'), nome: 'Ver todos' }}
          setas={['Artistas anteriores', 'Próximos artistas']}
        />
        <Estante
          titulo="Trilhas e jornadas"
          achados={trilhas.filter(outro)}
          verTudo={{ para: verTudo('jornadas'), nome: 'Ver todas' }}
          setas={['Trilhas anteriores', 'Próximas trilhas']}
        />
        <Estante
          titulo="Listas"
          achados={listas.filter(outro)}
          verTudo={{ para: verTudo('listas'), nome: 'Ver todas' }}
          setas={['Listas anteriores', 'Próximas listas']}
        />
        <Estante
          titulo="Pessoas"
          achados={pessoas.filter(outro)}
          verTudo={{ para: verTudo('pessoas'), nome: 'Ver todas' }}
          setas={['Pessoas anteriores', 'Próximas pessoas']}
        />
      </div>
      {avisos}
    </>
  )
}

interface LinkDaSecao {
  para: string
  nome: string
}

function Secao({
  titulo,
  verTudo,
  children,
}: {
  titulo: string
  verTudo?: LinkDaSecao
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="@container min-w-0">
      <div className="mb-4 flex items-baseline justify-between gap-5">
        <h2 id={id} className="tipo-headline">
          {titulo}
        </h2>
        {verTudo && (
          <Link
            to={verTudo.para}
            replace
            // O link some com a troca: o foco vai ao título.
            onClick={() =>
              document
                .querySelector<HTMLElement>('main h1')
                ?.focus({ preventScroll: true })
            }
            aria-label={`${verTudo.nome}: ${titulo}`}
            className={`${LINK} flex-none`}
          >
            {verTudo.nome}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

/** Quantos cabem na linha; os outros estão no Ver todos. */
const NA_ESTANTE = 12

function Estante({
  titulo,
  achados,
  esperando = false,
  verTudo,
  setas: [anterior, proximo],
}: {
  titulo: string
  achados: readonly (AchadoDaBusca | ColecaoDaBusca)[]
  esperando?: boolean
  verTudo: LinkDaSecao
  setas: readonly [anterior: string, proximo: string]
}) {
  if (achados.length === 0 && !esperando) return null
  return (
    <Secao titulo={titulo} verTudo={achados.length > 4 ? verTudo : undefined}>
      {achados.length > 0 ? (
        <Carrossel anterior={anterior} proximo={proximo}>
          {achados.slice(0, NA_ESTANTE).map((achado) => (
            <li
              key={chaveDoAchado(achado)}
              className="w-[calc((100%-7.5rem)/6)] flex-none snap-start @max-[60rem]:w-[calc((100%-6rem)/4.5)] @max-[40rem]:w-[calc((100%-3rem)/2.5)]"
            >
              <CartaoDoAchado achado={achado} />
            </li>
          ))}
        </Carrossel>
      ) : (
        <EsqueletoDaEstante />
      )}
    </Secao>
  )
}

function EsqueletoDaEstante() {
  return (
    <div aria-hidden="true" className="flex gap-6 overflow-hidden">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className="w-36 flex-none">
          <Esqueleto className="aspect-square" />
          <Esqueleto className="mt-3 h-4 w-3/4" />
        </span>
      ))}
    </div>
  )
}

const NADA: Record<Filtro, string> = {
  artistas: 'Nenhum artista',
  discos: 'Nenhum disco',
  musicas: 'Nenhuma música',
  listas: 'Nenhuma lista',
  jornadas: 'Nenhuma trilha ou jornada',
  pessoas: 'Nenhuma pessoa',
}

function NadaNoFiltro({ filtro, texto }: { filtro: Filtro; texto: string }) {
  const visitante = useVisitante()
  // Sem conta, as listas dos outros não chegam: não é que não existam.
  if (filtro === 'listas' && visitante)
    return (
      <Vazio
        titulo="As listas aparecem com a sua conta"
        texto="Entre para procurar nas listas que as pessoas publicaram e nas suas."
      >
        <button
          type="button"
          onClick={() => visitante.pedirConta()}
          className={BOTAO_SECUNDARIO}
        >
          Entrar
        </button>
      </Vazio>
    )
  return (
    <Vazio
      titulo={`${NADA[filtro]} para “${texto}”`}
      texto="Confira a grafia ou veja os outros tipos em Tudo."
    />
  )
}
