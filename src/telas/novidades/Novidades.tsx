// Novidades (Fase 6, docs/fase-6.md): o que está em alta no mundo e em cada
// país, os lançamentos e o Por vir dos seus artistas e de cada país, as
// recomendações e os artistas que você segue.

import { useVisitante } from '../../conta/useVisitante'
import { useQuery } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { AlbumDaBuscaMB } from '../../api/musicbrainz'
import { Esqueleto } from '../../componentes/Esqueleto'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { Carrossel } from '../../componentes/Carrossel'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { marcarAvisosVistos, useLancamentosAvisados } from '../../dados/avisos'
import { useTrilhasCorrigidas } from '../../conta/useCorrecoes'
import { useJornadas } from '../../dados/consultasDaJornada'
import { useQueroOuvir } from '../../dados/consultasDaBiblioteca'
import { useSeguidos } from '../../dados/consultasDosSeguidos'
import { useBanco, useRegistro } from '../../dados/contextoBanco'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import {
  avisosNaoVistos,
  textoDosNovos,
  type AvisoDeLancamento,
} from '../../dominio/avisos'
import { formatarData } from '../../dominio/datas'
import { DIAS_DE_LANCAMENTO } from '../../dominio/inicio'
import {
  artistasDasNovidades,
  DIAS_DO_PAIS,
  DIAS_POR_VIR,
  PAISES_DOS_LANCAMENTOS,
  saiaDaCaixa,
  somarDias,
  textoDaAtualizacao,
} from '../../dominio/novidades'
import { contar } from '../../dominio/numeros'
import { hojeLocal } from '../../dominio/registro'
import { nomeDaDecada } from '../../dominio/trilhas'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Recomendados } from '../Recomendados'
import {
  useEmAltaNaDiscoteca,
  useServicoDaComunidade,
} from '../comunidade/useComunidade'

/** Quantos álbuns cada carrossel mostra. */
const POR_LISTA = 12

/** "Seus artistas" ou o código de um país. */
type Recorte = 'seus' | (typeof PAISES_DOS_LANCAMENTOS)[number]['codigo']

interface AlbumDaLista {
  id: string
  titulo: string
  artista: string
  /** "1997", "23 de dezembro", "Da trilha MPB · Anos 70". */
  meta?: string
  posicao?: number
}

export function Novidades() {
  useTituloDaPagina('Novidades')
  const banco = useBanco()
  const visitante = useVisitante()
  const seguidos = useSeguidos()
  const jornadas = useJornadas()
  const queroOuvir = useQueroOuvir()
  const escutas = useLiveQuery(() => banco.escutas.toArray(), [banco])
  // O dia fica fixo enquanto a tela está aberta: as chaves não mudam.
  const [hoje] = useState(() => hojeLocal(new Date()))

  const lendo =
    seguidos === undefined ||
    jornadas === undefined ||
    escutas === undefined ||
    queroOuvir === undefined
  const artistas = lendo
    ? []
    : artistasDasNovidades(seguidos, escutas, jornadas)
  const conhecidos = lendo
    ? new Set<string>()
    : new Set([
        ...escutas.map((e) => e.retrato.artistaId),
        ...jornadas.map((j) => j.artistaId),
        ...seguidos.map((s) => s.artistaId),
        ...queroOuvir.map((item) =>
          item.tipo === 'disco' ? item.retrato.artistaId : item.artistaId,
        ),
      ])

  return (
    <div>
      <h1
        id="novidades-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Novidades
      </h1>
      <p className="mt-3 max-w-[60ch] text-tinta-suave">
        O que está em alta, o que acabou de sair e o que vem por aí
        {visitante ? ' em cada país.' : ', dos seus artistas e de cada país.'}
      </p>
      {!lendo && (
        <div className="mt-12 flex flex-col gap-16 max-[760px]:mt-8 max-[760px]:gap-12">
          <DesdeSuaVisita />
          <EmAlta />
          <EmAltaNaDiscoteca />
          <Lancamentos artistas={artistas} hoje={hoje} />
          <PorVir artistas={artistas} hoje={hoje} />
          <Recomendados
            escutas={escutas}
            conhecidos={conhecidos}
            titulo="Talvez você goste"
            quantas={12}
            referenciasMax={5}
          />
          <SaiaDaCaixa comEscuta={new Set(escutas.map((e) => e.albumId))} />
          {!visitante && (
            <QuemVoceSegue
              seguidos={seguidos}
              sugeridos={jornadas
                .filter(
                  (j) => !seguidos.some((s) => s.artistaId === j.artistaId),
                )
                .slice(0, 6)}
            />
          )}
        </div>
      )}
    </div>
  )
}

function Secao({
  titulo,
  texto,
  idDoTitulo,
  children,
}: {
  titulo: string
  texto: string
  /** Para levar o foco ao título quando o conteúdo some. */
  idDoTitulo?: string
  children: ReactNode
}) {
  const gerado = useId()
  const id = idDoTitulo ?? gerado
  return (
    <section aria-labelledby={id} className="@container">
      <h2 id={id} tabIndex={-1} className="tipo-headline outline-none">
        {titulo}
      </h2>
      <p className="mt-1 mb-5 max-w-[60ch] text-tinta-suave">{texto}</p>
      {children}
    </section>
  )
}

function Recortes<T extends string>({
  rotulo,
  opcoes,
  atual,
  aoEscolher,
}: {
  rotulo: string
  opcoes: readonly { id: T; nome: string }[]
  atual: T
  aoEscolher: (id: T) => void
}) {
  return (
    <div role="group" aria-label={rotulo} className={`mb-5 ${LINHA_DE_CHIPS}`}>
      {opcoes.map((o) => (
        <Chip
          key={o.id}
          nome={o.nome}
          marcado={o.id === atual}
          aoTocar={() => aoEscolher(o.id)}
        />
      ))}
    </div>
  )
}

function Estado({ children }: { children: ReactNode }) {
  return <p className="text-tinta-suave">{children}</p>
}

/** São três na tela: capas, e não três discos girando ao mesmo tempo. */
function EsqueletoDoCarrossel() {
  return (
    <>
      <p role="status" className="sr-only">
        Carregando os discos…
      </p>
      <ul aria-hidden="true" className="flex gap-5 overflow-hidden">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="w-36 flex-none">
            <Esqueleto className="aspect-square" />
            <Esqueleto className="mt-3 h-4 w-3/4" />
            <Esqueleto className="mt-2 h-3.5 w-1/2" />
          </li>
        ))}
      </ul>
    </>
  )
}

function CarrosselDeAlbuns({
  itens,
  anterior,
  proximo,
}: {
  itens: readonly AlbumDaLista[]
  anterior: string
  proximo: string
}) {
  return (
    <Carrossel anterior={anterior} proximo={proximo}>
      {itens.map((a) => (
        // Quatro e meio à vista; dois e meio abaixo de 48rem; um e meio
        // abaixo de 28rem de coluna.
        <li
          key={a.id}
          className="relative w-[calc((100%-6rem)/4.5)] flex-none snap-start @max-[48rem]:w-[calc((100%-3rem)/2.5)] @max-[28rem]:w-[calc((100%-1.5rem)/1.5)]"
        >
          <span data-ancora-da-seta className="relative block">
            <Capa titulo={a.titulo} releaseGroup={a.id} className="w-full" />
            {a.posicao !== undefined && (
              <span className="absolute top-1.5 left-1.5 rounded-sm bg-fundo/90 px-1.5 text-sm font-semibold tabular-nums">
                {a.posicao}
                <span className="sr-only">º</span>
              </span>
            )}
          </span>
          <Link
            to={`/album/${a.id}`}
            className="mt-3 block leading-snug font-semibold break-words no-underline after:absolute after:inset-0 hover:underline"
          >
            {a.titulo}
          </Link>
          <p className="text-sm break-words text-tinta-suave">{a.artista}</p>
          {a.meta && (
            <p className="mt-0.5 text-sm break-words text-tinta-suave">
              {a.meta}
            </p>
          )}
        </li>
      ))}
    </Carrossel>
  )
}

const credito = (album: AlbumDaBuscaMB) =>
  (album['artist-credit'] ?? [])
    .map((c) => c.name + (c.joinphrase ?? ''))
    .join('')

const daBusca = (albuns: readonly AlbumDaBuscaMB[]): AlbumDaLista[] =>
  albuns.slice(0, POR_LISTA).map((a) => ({
    id: a.id,
    titulo: a.title,
    artista: credito(a),
    meta: a['first-release-date']
      ? formatarData(a['first-release-date'])
      : undefined,
  }))

// ------------------------------------------------- Em alta na Discoteca

/**
 * Os discos que mais gente ouviu na Discoteca nos últimos 7 dias (Fase 9),
 * recalculados de hora em hora no servidor. Sem conta ou sem dados, some.
 */
function EmAltaNaDiscoteca() {
  if (useServicoDaComunidade() === null) return null
  return <ListaEmAltaNaDiscoteca />
}

function ListaEmAltaNaDiscoteca() {
  const { data } = useEmAltaNaDiscoteca()
  if (!data || data.length === 0) return null
  return (
    <Secao
      titulo="Em alta na Discoteca"
      texto="Os discos que mais gente registrou aqui nos últimos 7 dias."
    >
      <CarrosselDeAlbuns
        anterior="Discos anteriores em alta na Discoteca"
        proximo="Próximos discos em alta na Discoteca"
        itens={data.slice(0, POR_LISTA).map((d, i) => ({
          id: d.albumId,
          titulo: d.retrato.titulo,
          artista: d.retrato.artista,
          meta: contar(d.pessoas, 'pessoa ouviu', 'pessoas ouviram'),
          posicao: i + 1,
        }))}
      />
    </Secao>
  )
}

// --------------------------------------------- Saiu desde sua última visita

/**
 * Os discos novos dos artistas seguidos que a pessoa ainda não viu (Fase 7).
 * A lista fica fixa enquanto a tela está aberta e é marcada como vista.
 */
function DesdeSuaVisita() {
  const banco = useBanco()
  const avisados = useLancamentosAvisados()
  const [mostrar, setMostrar] = useState<AvisoDeLancamento[]>()
  if (avisados !== undefined && mostrar === undefined)
    setMostrar(avisosNaoVistos(avisados ?? undefined))
  const quantos = mostrar?.length ?? 0
  useEffect(() => {
    if (!mostrar?.length) return
    void marcarAvisosVistos(
      banco,
      mostrar.map((a) => a.albumId),
    ).catch(() => undefined)
  }, [banco, mostrar])
  if (!mostrar || quantos === 0) return null
  return (
    <Secao
      titulo="Saiu desde sua última visita"
      texto={`${textoDosNovos(quantos)} de quem você segue.`}
    >
      <CarrosselDeAlbuns
        anterior="Discos anteriores"
        proximo="Mais discos"
        itens={mostrar.map((a) => ({
          id: a.albumId,
          titulo: a.titulo,
          artista: a.artista,
          meta: formatarData(a.data),
        }))}
      />
    </Secao>
  )
}

// --------------------------------------------------------------- Em alta

const RECORTES_DO_EM_ALTA = [
  { id: 'mundo', nome: 'Mundo' },
  ...PAISES_DOS_LANCAMENTOS.map((p) => ({
    id: p.codigo.toLowerCase(),
    nome: p.nome,
  })),
] as const

function EmAlta() {
  const { listenbrainz, indice } = useFontesDaBusca()
  const [recorte, setRecorte] = useState<string>('mundo')
  const mundo = useQuery({
    queryKey: ['em-alta'],
    queryFn: ({ signal }) => listenbrainz.emAltaNaSemana({ signal }),
    staleTime: Infinity,
    enabled: recorte === 'mundo',
  })
  const paises = useQuery({
    queryKey: ['em-alta-por-pais'],
    queryFn: ({ signal }) => indice.emAltaPorPais({ signal }),
    staleTime: Infinity,
    retry: false,
    enabled: recorte !== 'mundo',
  })
  const pais = paises.data?.paises.find((p) => p.codigo === recorte)
  const no = PAISES_DOS_LANCAMENTOS.find(
    (p) => p.codigo.toLowerCase() === recorte,
  )?.no

  let conteudo: ReactNode
  let fonte: string
  if (recorte === 'mundo') {
    fonte = 'Os álbuns mais ouvidos da semana no ListenBrainz.'
    const albuns = mundo.data?.dado.albuns
    conteudo = mundo.isError ? (
      <Estado>Não deu para ver o que está em alta agora.</Estado>
    ) : !albuns ? (
      <EsqueletoDoCarrossel />
    ) : albuns.length === 0 ? (
      <Estado>A lista da semana ainda não saiu.</Estado>
    ) : (
      <CarrosselDeAlbuns
        key={recorte}
        anterior="Álbuns anteriores"
        proximo="Mais álbuns em alta"
        itens={albuns.map((a, i) => ({
          id: a.id,
          titulo: a.titulo,
          artista: a.artista,
          posicao: i + 1,
        }))}
      />
    )
  } else {
    fonte = `Os álbuns mais tocados na Apple Music ${no ?? 'em cada país'}${
      paises.data ? `. ${textoDaAtualizacao(paises.data.geradoEm)}.` : '.'
    }`
    conteudo = paises.isError ? (
      <Estado>
        O ranking por país de hoje ainda não está disponível. Tente mais tarde.
      </Estado>
    ) : !paises.data ? (
      <EsqueletoDoCarrossel />
    ) : !pais || pais.albuns.length === 0 ? (
      <Estado>O ranking {no} não veio hoje.</Estado>
    ) : (
      <CarrosselDeAlbuns
        key={recorte}
        anterior="Álbuns anteriores"
        proximo="Mais álbuns em alta"
        itens={pais.albuns.slice(0, POR_LISTA).map((a) => ({
          id: a.albumId,
          titulo: a.titulo,
          artista: a.artista,
          posicao: a.posicao,
        }))}
      />
    )
  }
  return (
    <Secao titulo="Em alta" texto={fonte}>
      <Recortes
        rotulo="Recorte do Em alta"
        opcoes={RECORTES_DO_EM_ALTA}
        atual={recorte}
        aoEscolher={setRecorte}
      />
      {conteudo}
    </Secao>
  )
}

// ------------------------------------------------- Lançamentos e Por vir

const RECORTES: readonly { id: Recorte; nome: string }[] = [
  { id: 'seus', nome: 'Seus artistas' },
  ...PAISES_DOS_LANCAMENTOS.map((p) => ({ id: p.codigo, nome: p.nome })),
]

function useAlbunsDoRecorte(
  recorte: Recorte,
  artistas: readonly string[],
  desde: string,
  ate: string,
  porVir: boolean,
) {
  const { musicbrainz } = useFontesDaBusca()
  return useQuery({
    queryKey: [
      'novidades',
      recorte,
      recorte === 'seus' ? artistas : [],
      desde,
      ate,
    ],
    queryFn: async ({ signal }) => {
      if (recorte !== 'seus')
        return (
          await musicbrainz.lancamentosNoPais(recorte, desde, ate, {
            signal,
            porVir,
          })
        ).dado
      const { dado } = await musicbrainz.lancamentosDosArtistas(
        artistas,
        desde,
        ate,
        { signal },
      )
      // Dos artistas, vem o mais novo primeiro; no Por vir, o mais próximo.
      return porVir ? [...dado].reverse() : dado
    },
    enabled: recorte !== 'seus' || artistas.length > 0,
    staleTime: Infinity,
  })
}

function ListaDoRecorte({
  titulo,
  texto,
  artistas,
  desde,
  ate,
  porVir,
}: {
  titulo: string
  texto: (recorte: Recorte, no: string) => string
  artistas: readonly string[]
  desde: (recorte: Recorte) => string
  ate: string
  porVir: boolean
}) {
  const [recorte, setRecorte] = useState<Recorte>('seus')
  const consulta = useAlbunsDoRecorte(
    recorte,
    artistas,
    desde(recorte),
    ate,
    porVir,
  )
  const no = PAISES_DOS_LANCAMENTOS.find((p) => p.codigo === recorte)?.no ?? ''
  const rotulo = porVir ? 'Recorte do Por vir' : 'Recorte dos lançamentos'
  const vazio = porVir
    ? recorte === 'seus'
      ? 'Nenhum álbum anunciado dos seus artistas por enquanto.'
      : `Nenhum álbum anunciado ${no} no MusicBrainz por enquanto.`
    : recorte === 'seus'
      ? 'Nenhum álbum novo dos seus artistas por enquanto.'
      : `Nenhum álbum novo ${no} no MusicBrainz.`
  return (
    <Secao titulo={titulo} texto={texto(recorte, no)}>
      <Recortes
        rotulo={rotulo}
        opcoes={RECORTES}
        atual={recorte}
        aoEscolher={setRecorte}
      />
      {recorte === 'seus' && artistas.length === 0 ? (
        <Estado>
          Siga um artista, ouça um disco ou comece uma jornada para ver os
          álbuns dos seus artistas aqui.
        </Estado>
      ) : consulta.isError ? (
        <Estado>Não deu para buscar no MusicBrainz agora.</Estado>
      ) : !consulta.data ? (
        <EsqueletoDoCarrossel />
      ) : consulta.data.length === 0 ? (
        <Estado>{vazio}</Estado>
      ) : (
        <CarrosselDeAlbuns
          key={recorte}
          anterior="Álbuns anteriores"
          proximo="Mais álbuns"
          itens={daBusca(consulta.data)}
        />
      )}
    </Secao>
  )
}

function Lancamentos({
  artistas,
  hoje,
}: {
  artistas: readonly string[]
  hoje: string
}) {
  return (
    <ListaDoRecorte
      titulo="Lançamentos"
      texto={(recorte, no) =>
        recorte === 'seus'
          ? 'Álbuns dos últimos quatro meses de quem você segue, ouviu ou acompanha numa jornada.'
          : `Álbuns lançados ${no} no último mês, pelo MusicBrainz.`
      }
      artistas={artistas}
      desde={(recorte) =>
        somarDias(
          hoje,
          recorte === 'seus' ? -DIAS_DE_LANCAMENTO : -DIAS_DO_PAIS,
        )
      }
      ate={hoje}
      porVir={false}
    />
  )
}

function PorVir({
  artistas,
  hoje,
}: {
  artistas: readonly string[]
  hoje: string
}) {
  return (
    <ListaDoRecorte
      titulo="Por vir"
      texto={(recorte, no) =>
        recorte === 'seus'
          ? 'Álbuns com data marcada dos seus artistas, o mais próximo primeiro.'
          : `Álbuns com data marcada ${no}, pelo MusicBrainz.`
      }
      artistas={artistas}
      desde={() => somarDias(hoje, 1)}
      ate={somarDias(hoje, DIAS_POR_VIR)}
      porVir
    />
  )
}

// ---------------------------------------------------------- Saia da caixa

function SaiaDaCaixa({ comEscuta }: { comEscuta: ReadonlySet<string> }) {
  const discos = saiaDaCaixa(useTrilhasCorrigidas(TRILHAS), comEscuta)
  if (discos.length === 0) return null
  return (
    <Secao
      titulo="Saia da caixa"
      texto="Discos-chave das trilhas de gênero que você ainda não ouviu, de épocas diferentes."
    >
      <CarrosselDeAlbuns
        anterior="Discos anteriores"
        proximo="Mais discos"
        itens={discos.map(({ trilha, disco }) => ({
          id: disco.albumId,
          titulo: disco.titulo,
          artista: disco.artista,
          meta: `Da trilha ${trilha.nome} · ${nomeDaDecada(disco.decada)}`,
        }))}
      />
      <p className="mt-5">
        <Link to="/trilhas" className={LINK}>
          Ver as trilhas de gênero
        </Link>
      </p>
    </Secao>
  )
}

// ------------------------------------------------------- Quem você segue

const TITULO_DOS_SEGUIDOS = 'novidades-seguidos'

function QuemVoceSegue({
  seguidos,
  sugeridos,
}: {
  seguidos: readonly { artistaId: string; nome: string }[]
  sugeridos: readonly { artistaId: string; nome: string }[]
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  function alternar(artistaId: string, nome: string) {
    registro
      .alternarSeguir(artistaId, nome)
      .then(({ seguindo, desfazer }) => {
        // A linha ou o botão tocado some da lista: o foco vai ao título.
        document.getElementById(TITULO_DOS_SEGUIDOS)?.focus()
        avisar({
          texto: seguindo
            ? `Você segue ${nome}.`
            : `Você deixou de seguir ${nome}.`,
          desfazer,
          muda: [`seguir:${artistaId}`],
        })
      })
      .catch(() => avisar({ texto: 'Não deu para guardar. Tente de novo.' }))
  }
  return (
    <Secao
      titulo="Artistas que você segue"
      idDoTitulo={TITULO_DOS_SEGUIDOS}
      texto="Os lançamentos e o Por vir deles vêm primeiro. Siga um artista pelo botão Seguir na página dele."
    >
      {seguidos.length === 0 ? (
        <Estado>Você ainda não segue nenhum artista.</Estado>
      ) : (
        <ul className="max-w-[48rem] border-t border-linha">
          {seguidos.map((s) => (
            <li
              key={s.artistaId}
              className="flex items-center justify-between gap-4 border-b border-linha py-2"
            >
              <Link
                to={`/artista/${s.artistaId}`}
                className="min-w-0 font-semibold break-words hover:text-destaque"
              >
                {s.nome}
              </Link>
              <button
                type="button"
                aria-label={`Deixar de seguir ${s.nome}`}
                onClick={() => alternar(s.artistaId, s.nome)}
                className={BOTAO_SECUNDARIO}
              >
                Deixar de seguir
              </button>
            </li>
          ))}
        </ul>
      )}
      {sugeridos.length > 0 && (
        <>
          <h3 className="mt-8 tipo-titulo">Das suas jornadas</h3>
          <ul className="mt-3 flex flex-wrap gap-3">
            {sugeridos.map((j) => (
              <li key={j.artistaId}>
                <button
                  type="button"
                  aria-label={`Seguir ${j.nome}`}
                  onClick={() => alternar(j.artistaId, j.nome)}
                  className={BOTAO_SECUNDARIO}
                >
                  Seguir {j.nome}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Secao>
  )
}
