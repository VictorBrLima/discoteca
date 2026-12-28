import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { EsqueletoDeLinhas } from '../componentes/Esqueleto'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import type { Escuta } from '../dados/banco'
import { useSeguidos } from '../dados/consultasDosSeguidos'
import { formatarData } from '../dominio/datas'
import { haQuantosAnos } from '../dominio/explorar'
import { inicioDosLancamentos, ouvidosNesteDia } from '../dominio/inicio'
import { artistasDasNovidades } from '../dominio/novidades'
import { hojeLocal } from '../dominio/registro'
import { ComunidadeNoInicio } from './comunidade/ComunidadeNoInicio'
import { LinkDasNovidades } from './novidades/LinkDasNovidades'
import { MUNDO, useEmAlta } from './novidades/useEmAlta'

/** Quantos lançamentos a coluna mostra. */
const LANCAMENTOS = 5
/** Quantos discos do Em alta a coluna mostra. */
const EM_ALTA = 10
/** Quantas escutas de outros anos ela lembra. */
const NESTE_DIA = 3
/** A distância do topo fixo, em px, quando a coluna cabe na tela. */
const DO_TOPO = 96
/** A folga no fim da tela, em px, quando a coluna é mais alta que ela. */
const DO_FIM = 24

/**
 * A coluna da direita do Início (F1-16, decisão 0032): a Comunidade (Fase 9), Em alta e os lançamentos dos seus artistas. Rola com a
 * página até o fim dela aparecer e então para, até o fim do Início.
 */
export function ColunaDoInicio({
  escutas,
  jornadas,
}: {
  escutas: readonly Escuta[]
  jornadas: readonly { artistaId: string }[]
}) {
  const coluna = useColunaFixa()
  const seguidos = useSeguidos()
  return (
    <aside
      ref={coluna}
      aria-label="Novidades"
      className="grid content-start gap-10 self-start min-[1000px]:sticky"
    >
      <ComunidadeNoInicio />
      <NesteDia escutas={escutas} />
      <EmAlta />
      <Lancamentos
        artistas={seguidos && artistasDasNovidades(seguidos, escutas, jornadas)}
      />
      <p>
        <LinkDasNovidades />
      </p>
    </aside>
  )
}

/**
 * A coluna para no topo quando cabe na tela; mais alta que ela, para quando o
 * fim dela chega ao fim da tela.
 */
function useColunaFixa() {
  const coluna = useRef<HTMLElement>(null)
  useEffect(() => {
    const elemento = coluna.current
    if (!elemento) return
    const ajustar = () => {
      const sobra = window.innerHeight - elemento.offsetHeight - DO_FIM
      elemento.style.top = `${Math.min(DO_TOPO, sobra)}px`
    }
    ajustar()
    // Sem ResizeObserver (navegador antigo), ajusta só ao mudar a janela.
    const observador =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(ajustar)
    observador?.observe(elemento)
    window.addEventListener('resize', ajustar)
    return () => {
      observador?.disconnect()
      window.removeEventListener('resize', ajustar)
    }
  }, [])
  return coluna
}

function Bloco({
  titulo,
  nota,
  aoLado,
  children,
}: {
  titulo: string
  nota?: string
  /** O que fica na linha do título, à direita. */
  aoLado?: ReactNode
  children: ReactNode
}) {
  const id = `coluna-${titulo.toLowerCase().replaceAll(' ', '-')}`
  return (
    <section aria-labelledby={id}>
      <div className="flex items-center justify-between gap-3 border-b border-linha pb-2">
        <h2 id={id} className="tipo-titulo">
          {titulo}
        </h2>
        {aoLado}
      </div>
      {children}
      {nota && <p className="mt-3 text-sm text-tinta-suave">{nota}</p>}
    </section>
  )
}

function Carregando({ quantas = 5 }: { quantas?: number }) {
  return (
    <div className="mt-4">
      <p className="sr-only">Carregando…</p>
      <EsqueletoDeLinhas quantas={quantas} />
    </div>
  )
}

/** O que a pessoa ouviu neste dia, em outros anos (decisão 0067). */
function NesteDia({ escutas }: { escutas: readonly Escuta[] }) {
  const [hoje] = useState(() => hojeLocal(new Date()))
  const ouvidos = ouvidosNesteDia(escutas, hoje).slice(0, NESTE_DIA)
  if (ouvidos.length === 0) return null
  return (
    <Bloco titulo="Neste dia">
      <ol className="mt-2">
        {ouvidos.map(({ id, albumId, data, retrato }) => (
          <Linha
            key={id}
            para={`/album/${albumId}`}
            titulo={retrato.titulo}
            meta={`Você ouviu ${haQuantosAnos(data, hoje)}`}
            imagem={
              <Capa
                titulo={retrato.titulo}
                releaseGroup={albumId}
                className="size-11 flex-none"
              />
            }
          />
        ))}
      </ol>
    </Bloco>
  )
}

const RECORTES_DO_EM_ALTA = [
  { id: 'br', nome: 'Brasil' },
  { id: MUNDO, nome: 'Mundo' },
] as const
type RecorteDoEmAlta = (typeof RECORTES_DO_EM_ALTA)[number]['id']

const NOTA_DO_EM_ALTA: Record<RecorteDoEmAlta, string> = {
  br: 'Os álbuns mais tocados da semana na Apple Music que a Discoteca tem, um por artista ou grupo.',
  [MUNDO]:
    'Os álbuns mais ouvidos da semana por quem usa o ListenBrainz, um por artista ou grupo.',
}

/** Abre no Brasil, como a página Novidades (decisões 0098 e 0104). */
function EmAlta() {
  const [recorte, setRecorte] = useState<RecorteDoEmAlta>('br')
  const { albuns, falhou } = useEmAlta(recorte)
  return (
    <Bloco
      titulo="Em alta"
      nota={NOTA_DO_EM_ALTA[recorte]}
      aoLado={<BrasilOuMundo atual={recorte} aoEscolher={setRecorte} />}
    >
      {!albuns && !falhou ? (
        <Carregando quantas={EM_ALTA} />
      ) : !albuns?.length ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Não deu para ver o que está em alta agora.
        </p>
      ) : (
        <ol className="mt-2">
          {albuns.slice(0, EM_ALTA).map((album) => (
            <Linha
              key={album.id}
              posicao={album.posicao}
              para={`/album/${album.id}`}
              titulo={album.titulo}
              meta={album.artista}
              imagem={
                <Capa
                  titulo={album.titulo}
                  releaseGroup={album.id}
                  className="size-11 flex-none"
                />
              }
            />
          ))}
        </ol>
      )}
    </Bloco>
  )
}

/** O escolhido fica em mostarda nos dois temas (decisão 0104). */
function BrasilOuMundo({
  atual,
  aoEscolher,
}: {
  atual: RecorteDoEmAlta
  aoEscolher: (recorte: RecorteDoEmAlta) => void
}) {
  return (
    <div
      role="group"
      aria-label="Recorte do Em alta"
      className="flex flex-none rounded-full bg-superficie"
    >
      {RECORTES_DO_EM_ALTA.map(({ id, nome }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === atual}
          onClick={() => aoEscolher(id)}
          className={`min-h-9 rounded-full border px-3 text-sm font-semibold transition-colors max-[760px]:min-h-11 max-[760px]:px-4 ${
            id === atual
              ? 'border-estrela-contorno bg-mostarda text-vinil'
              : 'border-transparent text-tinta-suave hover:text-tinta'
          }`}
        >
          {nome}
        </button>
      ))}
    </div>
  )
}

/** `artistas` fica indefinido enquanto os seguidos são lidos. */
function Lancamentos({ artistas }: { artistas?: readonly string[] }) {
  const { musicbrainz } = useFontesDaBusca()
  // O dia fica fixo enquanto a tela está aberta: a chave da consulta não muda.
  const [hoje] = useState(() => hojeLocal(new Date()))
  const desde = inicioDosLancamentos(hoje)
  const consulta = useQuery({
    queryKey: ['lancamentos', artistas, desde],
    queryFn: ({ signal }) =>
      musicbrainz.lancamentosDosArtistas(artistas ?? [], desde, hoje, {
        signal,
      }),
    enabled: !!artistas?.length,
    staleTime: Infinity,
  })
  const albuns = consulta.data?.dado.slice(0, LANCAMENTOS)
  return (
    <Bloco
      titulo="Lançamentos dos seus artistas"
      nota="Álbuns dos últimos quatro meses de quem você segue, ouviu ou acompanha numa jornada."
    >
      {artistas?.length === 0 ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Siga um artista ou ouça um disco e os álbuns novos aparecem aqui.
        </p>
      ) : consulta.isError ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Não deu para ver os lançamentos agora.
        </p>
      ) : !artistas || !albuns ? (
        <Carregando />
      ) : albuns.length === 0 ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Nenhum álbum novo dos seus artistas por enquanto.
        </p>
      ) : (
        <ol className="mt-2">
          {albuns.map((album) => {
            const artista = (album['artist-credit'] ?? [])
              .map((c) => c.name + (c.joinphrase ?? ''))
              .join('')
            const data = album['first-release-date']
            return (
              <Linha
                key={album.id}
                para={`/album/${album.id}`}
                titulo={album.title}
                meta={[artista, data && formatarData(data)]
                  .filter(Boolean)
                  .join(' · ')}
                imagem={
                  <Capa
                    titulo={album.title}
                    releaseGroup={album.id}
                    className="size-11 flex-none"
                  />
                }
              />
            )
          })}
        </ol>
      )}
    </Bloco>
  )
}

function Linha({
  posicao,
  para,
  titulo,
  meta,
  imagem,
}: {
  posicao?: number
  para: string
  titulo: string
  meta?: string
  imagem: ReactNode
}) {
  return (
    <li className="relative flex min-h-14 items-center gap-3 py-1.5">
      {posicao !== undefined && (
        <span
          aria-hidden="true"
          className="w-4 flex-none text-right text-sm tabular-nums text-tinta-suave"
        >
          {posicao}
        </span>
      )}
      {imagem}
      <span className="min-w-0">
        <Link
          to={para}
          className="line-clamp-2 leading-snug font-semibold break-words no-underline after:absolute after:inset-0 hover:underline"
        >
          {titulo}
        </Link>
        {meta && (
          <span className="line-clamp-2 text-sm break-words text-tinta-suave">
            {meta}
          </span>
        )}
      </span>
    </li>
  )
}
