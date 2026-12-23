// O que a jornada completa devolve (Fase 4, F4-3): o Ranking da
// discografia, pelas notas do usuário e editável; a lista Melhores de, com as
// faixas ♥; e as Ramificações, por onde seguir.

import { useQueries, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { ArtistaMB } from '../../api/musicbrainz'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeCoracao } from '../../componentes/icones'
import type { Favorita } from '../../dados/banco'
import { useFimDaJornada } from '../../dados/consultasDaCarreira'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { useRegistro } from '../../dados/contextoBanco'
import {
  aplicarOrdem,
  integrantes,
  nomeDosMelhores,
  ramificacoes,
  type DiscoDoRanking,
} from '../../dominio/carreira'
import { moverNaLista } from '../../dominio/perfil'
import { textoDaNota } from '../../dominio/registro'

const PRIMARIO =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-primario px-4 font-semibold text-primario-tinta no-underline transition-colors hover:bg-primario-hover'

/** Quantos integrantes são consultados para achar os outros grupos. */
const INTEGRANTES_CONSULTADOS = 6

export function VoceCompletou({ jornada }: { jornada: JornadaLida }) {
  const ouvidos = jornada.contados.filter(
    (_, i) => jornada.estados[i] === 'ouvido',
  )
  const nomeDaLista = nomeDosMelhores(jornada.nome)
  const fim = useFimDaJornada(jornada.artistaId, ouvidos, nomeDaLista)
  if (!fim) return null
  return (
    <section
      aria-labelledby="completou-titulo"
      className="flex flex-col gap-10 border-t border-linha pt-10"
    >
      <h2 id="completou-titulo" className="tipo-headline">
        Você completou {jornada.nome}
      </h2>
      <Ranking
        artistaId={jornada.artistaId}
        discos={aplicarOrdem(fim.discos, fim.salva)}
        salva={fim.salva !== undefined}
      />
      <MelhoresDe
        nome={jornada.nome}
        nomeDaLista={nomeDaLista}
        favoritas={fim.favoritas}
        listaId={fim.lista?.id}
      />
      <Ramificacoes mbid={jornada.artistaId} />
    </section>
  )
}

// ----------------------------------------------------------------- Ranking

function Ranking({
  artistaId,
  discos,
  salva,
}: {
  artistaId: string
  discos: DiscoDoRanking[]
  salva: boolean
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const [anuncio, setAnuncio] = useState('')
  const botoes = useRef(new Map<string, HTMLButtonElement>())
  const titulo = useRef<HTMLHeadingElement>(null)
  // O botão tocado, para voltar a ele: mover o item no DOM tira o foco.
  const focar = useRef<string | null>(null)
  const ordem = discos.map((d) => d.id).join(',')

  useEffect(() => {
    if (!focar.current) return
    botoes.current.get(focar.current)?.focus()
    focar.current = null
  }, [ordem])

  function guardar(ordem: string[] | undefined) {
    registro
      .ordenarRanking(artistaId, ordem)
      .catch(() =>
        avisar({ texto: 'Não deu para guardar o ranking. Tente de novo.' }),
      )
  }

  function mover(indice: number, sentido: -1 | 1) {
    const destino = indice + sentido
    // Na ponta, o botão fica como está: sem sumir, o foco não se perde.
    if (destino < 0 || destino >= discos.length) return
    focar.current = `${discos[indice].id}:${sentido}`
    guardar(moverNaLista(discos, indice, sentido).map((d) => d.id))
    setAnuncio(`${discos[indice].titulo}, agora em ${destino + 1}º lugar.`)
  }

  const guardarBotao = (chave: string) => (botao: HTMLButtonElement | null) => {
    if (botao) botoes.current.set(chave, botao)
    else botoes.current.delete(chave)
  }

  return (
    <div>
      <h3 ref={titulo} tabIndex={-1} className="tipo-titulo outline-none">
        Ranking da discografia
      </h3>
      <p className="mt-1 text-tinta-suave">
        {salva
          ? 'Na sua ordem.'
          : 'Pela Sua nota, depois pelas escutas. Mude a ordem com as setas.'}
      </p>
      <ol className="mt-4 border-t border-linha">
        {discos.map((disco, i) => (
          <li
            key={disco.id}
            className="grid grid-cols-[2rem_44px_minmax(0,1fr)_auto] items-center gap-x-4 border-b border-linha py-2 max-[480px]:gap-x-3"
          >
            <span className="tipo-titulo text-tinta-suave tabular-nums">
              {i + 1}
            </span>
            <Capa
              titulo={disco.titulo}
              releaseGroup={disco.id}
              className="w-11"
            />
            <span className="flex min-w-0 flex-col">
              <Link
                to={`/album/${disco.id}`}
                className="self-start break-words underline decoration-tinta-suave decoration-1 underline-offset-4 hover:text-destaque hover:decoration-destaque"
              >
                {disco.titulo}
              </Link>
              <span className="text-sm text-tinta-suave">
                {disco.nota === undefined
                  ? 'Sem nota'
                  : `Sua nota ${textoDaNota(disco.nota)}`}
              </span>
            </span>
            <span className="flex gap-1">
              <BotaoDeMover
                ref={guardarBotao(`${disco.id}:-1`)}
                rotulo={`Subir ${disco.titulo}`}
                ponta={i === 0}
                sentido={-1}
                aoTocar={() => mover(i, -1)}
              />
              <BotaoDeMover
                ref={guardarBotao(`${disco.id}:1`)}
                rotulo={`Descer ${disco.titulo}`}
                ponta={i === discos.length - 1}
                sentido={1}
                aoTocar={() => mover(i, 1)}
              />
            </span>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {anuncio}
      </p>
      {salva && (
        <button
          type="button"
          onClick={() => {
            guardar(undefined)
            // O botão some: o foco vai ao título do ranking.
            titulo.current?.focus()
            setAnuncio((a) =>
              a === 'Ranking de volta à ordem das notas.'
                ? 'Ranking de volta à ordem das notas, de novo.'
                : 'Ranking de volta à ordem das notas.',
            )
          }}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          Restaurar pelas notas
        </button>
      )}
    </div>
  )
}

function BotaoDeMover({
  ref,
  rotulo,
  ponta,
  sentido,
  aoTocar,
}: {
  ref: (botao: HTMLButtonElement | null) => void
  rotulo: string
  ponta: boolean
  sentido: -1 | 1
  aoTocar: () => void
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={rotulo}
      aria-disabled={ponta}
      onClick={aoTocar}
      className={`inline-flex size-11 items-center justify-center rounded-md border border-contorno transition-colors ${ponta ? 'opacity-40' : 'hover:border-tinta hover:bg-superficie'}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`size-5 ${sentido === 1 ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  )
}

// ------------------------------------------------------------- Melhores de

function MelhoresDe({
  nome,
  nomeDaLista,
  favoritas,
  listaId,
}: {
  nome: string
  nomeDaLista: string
  favoritas: readonly Favorita[]
  listaId: string | undefined
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const [ocupado, setOcupado] = useState(false)
  const abrir = useRef<HTMLAnchorElement>(null)
  const criou = useRef(false)

  // O botão vira o link: o foco vai junto.
  useEffect(() => {
    if (listaId && criou.current) {
      criou.current = false
      abrir.current?.focus()
    }
  }, [listaId])

  async function criar() {
    setOcupado(true)
    // Antes da gravação: a leitura ao vivo pode trazer a lista antes do await.
    criou.current = true
    try {
      const { desfazer } = await registro.criarListaComFaixas(
        nomeDaLista,
        favoritas.map(({ gravacaoId, albumId, edicaoId, retrato }) => ({
          gravacaoId,
          albumId,
          edicaoId,
          retrato,
        })),
      )
      avisar({ texto: `Lista ${nomeDaLista} criada.`, desfazer })
    } catch {
      criou.current = false
      avisar({ texto: 'Não deu para criar a lista. Tente de novo.' })
    } finally {
      setOcupado(false)
    }
  }

  const quantas =
    favoritas.length === 1 ? '1 faixa' : `${favoritas.length} faixas`
  return (
    <div>
      <h3 className="tipo-titulo">{nomeDaLista}</h3>
      {listaId ? (
        <>
          <p className="mt-1 text-tinta-suave">
            A lista está em Minhas Músicas.
          </p>
          <Link
            ref={abrir}
            to={`/listas/${listaId}`}
            className={`mt-4 ${BOTAO_SECUNDARIO} no-underline`}
          >
            Abrir a lista
          </Link>
        </>
      ) : favoritas.length === 0 ? (
        <>
          <p id="melhores-sem-faixas" className="mt-1 text-tinta-suave">
            Marque faixas com{' '}
            <IconeCoracao marcado className="-mt-0.5 inline size-4" />
            <span className="sr-only">o coração</span> nas páginas dos discos
            para criar a lista.
          </p>
          <button
            type="button"
            disabled
            aria-describedby="melhores-sem-faixas"
            className={`mt-4 ${PRIMARIO} cursor-not-allowed opacity-50`}
          >
            Criar a lista
          </button>
        </>
      ) : (
        <>
          <p className="mt-1 text-tinta-suave">
            Suas {quantas} favoritas de {nome}, em ordem de lançamento.
          </p>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => void criar()}
            className={`mt-4 ${PRIMARIO}`}
          >
            Criar a lista
          </button>
        </>
      )}
    </div>
  )
}

// ----------------------------------------------------------- Ramificações

function Ramificacoes({ mbid }: { mbid: string }) {
  const { musicbrainz } = useFontesDaBusca()
  // A mesma consulta do cabeçalho: já está em cache.
  const artista = useQuery({
    queryKey: ['artista', mbid],
    queryFn: ({ signal }) => musicbrainz.artista(mbid, { signal }),
  }).data?.dado
  const doGrupo = artista
    ? integrantes(artista).slice(0, INTEGRANTES_CONSULTADOS)
    : []
  const deles = useQueries({
    queries: doGrupo.map(({ id }) => ({
      queryKey: ['artista', id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        musicbrainz.artista(id, { signal }),
      retry: false,
    })),
  })
  if (!artista) return null
  const lidos = new Map<string, ArtistaMB>()
  deles.forEach((q, i) => {
    if (q.data) lidos.set(doGrupo[i].id, q.data.dado)
  })
  const lista = ramificacoes(artista, lidos)
  if (lista.length === 0) return null
  return (
    <div>
      <h3 className="tipo-titulo">Ramificações</h3>
      <p className="mt-1 text-tinta-suave">
        Por onde seguir:{' '}
        {integrantes(artista).length > 0
          ? 'os integrantes e os outros grupos deles'
          : 'os grupos de que fez parte'}
        .
      </p>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
        {lista.map((r) => (
          <li key={r.artistaId}>
            <Link
              to={`/artista/${r.artistaId}`}
              className="flex min-h-11 flex-col rounded-md border border-contorno px-4 py-3 no-underline transition-colors hover:border-tinta hover:bg-superficie"
            >
              <span className="font-semibold break-words">{r.nome}</span>
              <span className="text-sm text-tinta-suave">{r.ligacao}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
