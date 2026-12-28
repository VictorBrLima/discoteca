import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { EsqueletoDeLinhas } from '../componentes/Esqueleto'
import { FotoDoArtista } from '../componentes/FotoDoArtista'
import { useFotosDosArtistas } from '../componentes/useFotosDosArtistas'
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
import { BotaoRegistrarUmaEscuta } from './RegistrarUmDisco'

/** Quantos lançamentos a coluna mostra. */
const LANCAMENTOS = 5
/** Quantas escutas de outros anos ela lembra. */
const NESTE_DIA = 3
/** A distância do topo fixo, em px, quando a coluna cabe na tela. */
const DO_TOPO = 96
/** A folga no fim da tela, em px, quando a coluna é mais alta que ela. */
const DO_FIM = 24

/**
 * A coluna da direita do Início (F1-16, decisão 0032): o registro de uma
 * escuta, a Comunidade (Fase 9), Em alta na semana e os lançamentos dos seus artistas. Rola com a
 * página até o fim dela aparecer e então para, até o fim do Início.
 */
export function ColunaDoInicio({
  escutas,
  jornadas,
  aoRegistrar,
  registrarPrimario,
}: {
  escutas: readonly Escuta[]
  jornadas: readonly { artistaId: string }[]
  aoRegistrar: () => void
  registrarPrimario: boolean
}) {
  const coluna = useColunaFixa()
  const seguidos = useSeguidos()
  return (
    <aside
      ref={coluna}
      aria-label="Novidades"
      className="grid content-start gap-10 self-start min-[1000px]:sticky"
    >
      {/* Abaixo de 1000px a coluna desce para o fim: o botão vai para o topo. */}
      <div className="max-[1000px]:hidden">
        <BotaoRegistrarUmaEscuta
          aoTocar={aoRegistrar}
          primario={registrarPrimario}
        />
      </div>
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
  children,
}: {
  titulo: string
  nota?: string
  children: ReactNode
}) {
  const id = `coluna-${titulo.toLowerCase().replaceAll(' ', '-')}`
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="border-b border-linha pb-2 tipo-titulo">
        {titulo}
      </h2>
      {children}
      {nota && <p className="mt-3 text-sm text-tinta-suave">{nota}</p>}
    </section>
  )
}

function Carregando() {
  return (
    <div className="mt-4">
      <p className="sr-only">Carregando…</p>
      <EsqueletoDeLinhas quantas={5} />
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

function EmAlta() {
  const { listenbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['em-alta'],
    queryFn: ({ signal }) => listenbrainz.emAltaNaSemana({ signal }),
    staleTime: Infinity,
  })
  const dado = consulta.data?.dado
  const { fotos } = useFotosDosArtistas(dado?.artistas.map((a) => a.id) ?? [])
  return (
    <Bloco titulo="Em alta na semana" nota="Os mais ouvidos no mundo.">
      {consulta.isError ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Não deu para ver o que está em alta agora.
        </p>
      ) : !dado ? (
        <Carregando />
      ) : dado.albuns.length + dado.artistas.length === 0 ? (
        <p className="mt-3 text-sm text-tinta-suave">
          A lista da semana ainda não saiu.
        </p>
      ) : (
        <>
          <h3 className="mt-4 text-sm font-semibold text-tinta-suave">
            Álbuns
          </h3>
          <ol className="mt-1">
            {dado.albuns.map((album, i) => (
              <Linha
                key={album.id}
                posicao={i + 1}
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
          <h3 className="mt-5 text-sm font-semibold text-tinta-suave">
            Artistas
          </h3>
          <ol className="mt-1">
            {dado.artistas.map((artista, i) => (
              <Linha
                key={artista.id}
                posicao={i + 1}
                para={`/artista/${artista.id}`}
                titulo={artista.nome}
                imagem={
                  <FotoDoArtista
                    nome={artista.nome}
                    foto={fotos?.get(artista.id)}
                    className="size-11 flex-none text-sm"
                  />
                }
              />
            ))}
          </ol>
        </>
      )}
    </Bloco>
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
          className="block leading-snug font-semibold break-words no-underline after:absolute after:inset-0 hover:underline"
        >
          {titulo}
        </Link>
        {meta && (
          <span className="block text-sm break-words text-tinta-suave">
            {meta}
          </span>
        )}
      </span>
    </li>
  )
}
