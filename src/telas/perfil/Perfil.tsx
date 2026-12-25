import { useQuery } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { Iniciais } from '../../componentes/Iniciais'
import { Vazio } from '../../componentes/Vazio'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { useConta } from '../../conta/useConta'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import type { Escuta, RetratoDeAlbum } from '../../dados/banco'
import { useBiblioteca, useQueroOuvir } from '../../dados/consultasDaBiblioteca'
import { useJornadas, type JornadaLida } from '../../dados/consultasDaJornada'
import { useBanco } from '../../dados/contextoBanco'
import { formatarData } from '../../dominio/datas'
import { nomeDoGenero } from '../../dominio/generos'
import { contar } from '../../dominio/numeros'
import {
  artistasFavoritos,
  artistasMaisOuvidos,
  discosOuvidos,
  generosFavoritos,
  numerosDoPerfil,
  vitrine,
  vitrineValida,
  TAMANHO_DA_VITRINE,
  type ArtistaFavorito,
  type ArtistaOuvido,
} from '../../dominio/perfil'
import { comData, textoDaMedia } from '../../dominio/registro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BuscarUmArtista } from '../BuscarUmArtista'
import { useGenerosDosArtistas } from '../useGenerosDosArtistas'
import { EditarVitrine } from './EditarVitrine'

/** O que o Perfil lê do banco de uma vez. */
interface DadosDoPerfil {
  escutas: Escuta[]
  favoritas: number
  /** Os ids guardados da vitrine, na ordem. */
  vitrine: string[]
}

/** Quantos discos o resumo do que ouviu e do que quer ouvir mostra. */
const NO_RESUMO = 6

/**
 * O Perfil (Fase 2, docs/fase-2.md): os números, a vitrine de cinco discos,
 * os artistas e gêneros favoritos e o resumo do que ouviu e do que quer ouvir.
 */
export function Perfil() {
  useTituloDaPagina('Seu perfil')
  const banco = useBanco()
  const titulo = useRef<HTMLHeadingElement>(null)
  const dados = useLiveQuery(async () => {
    const [escutas, favoritas, guardada] = await Promise.all([
      banco.escutas.toArray(),
      banco.favoritas.count(),
      banco.configuracoes.get('vitrine'),
    ])
    const ids = vitrineValida(guardada?.valor) ? guardada.valor : []
    return { escutas, favoritas, vitrine: ids }
  }, [banco])
  const biblioteca = useBiblioteca()
  const jornadas = useJornadas()
  const queroOuvir = useQueroOuvir()

  return (
    <section aria-labelledby="perfil-titulo">
      <h1
        ref={titulo}
        id="perfil-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Seu perfil
      </h1>
      <QuemE />
      {dados &&
        biblioteca &&
        jornadas &&
        queroOuvir &&
        (dados.escutas.length === 0 ? (
          <div className="mt-6 max-[760px]:mt-4">
            <Vazio
              titulo="Seu perfil começa na primeira escuta"
              texto="Aqui ficam seus números, os cinco discos que você escolher, os artistas e gêneros que mais ouve e o que ainda quer ouvir."
            >
              <BuscarUmArtista />
            </Vazio>
          </div>
        ) : (
          <Conteudo
            dados={dados}
            discos={biblioteca.discos}
            jornadas={jornadas}
            queroOuvir={queroOuvir}
          />
        ))}
    </section>
  )
}

function Conteudo({
  dados,
  discos,
  jornadas,
  queroOuvir,
}: {
  dados: DadosDoPerfil
  discos: NonNullable<ReturnType<typeof useBiblioteca>>['discos']
  jornadas: JornadaLida[]
  queroOuvir: NonNullable<ReturnType<typeof useQueroOuvir>>
}) {
  // O ano de hoje, lido uma vez: o render fica puro.
  const [anoAtual] = useState(() => new Date().getFullYear())
  const completas = jornadas.filter((j) => j.proximo === null)
  const emAndamento = jornadas.filter((j) => j.proximo !== null)
  const numeros = numerosDoPerfil(
    dados.escutas,
    completas.length,
    dados.favoritas,
  )
  const ouvidos = discosOuvidos(dados.escutas)
  const naVitrine = vitrine(dados.vitrine, ouvidos)

  return (
    <>
      <dl className="mt-6 grid grid-cols-5 gap-x-6 gap-y-4 border-y border-linha py-5 max-[760px]:mt-4 max-[760px]:grid-cols-3 max-[480px]:grid-cols-2">
        <Numero rotulo="Discos ouvidos" valor={numeros.discosOuvidos} />
        <Numero rotulo="Escutas" valor={numeros.escutas} />
        <Numero rotulo="Resenhas" valor={numeros.resenhas} />
        <Numero rotulo="Artistas completos" valor={numeros.artistasCompletos} />
        <Numero rotulo="Faixas favoritas" valor={numeros.faixasFavoritas} />
      </dl>
      <p className="mt-4">
        <Link to={`/numeros?ano=${anoAtual}`} className={`tipo-rotulo ${LINK}`}>
          Ver seus números
        </Link>
      </p>
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)_minmax(0,360px)] gap-x-16 gap-y-14 max-[1000px]:grid-cols-[minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-14">
          <Vitrine discos={naVitrine} ouvidos={ouvidos} ids={dados.vitrine} />
          <ArtistasFavoritos favoritos={artistasFavoritos(discos, jornadas)} />
          <GenerosFavoritos artistas={artistasMaisOuvidos(dados.escutas)} />
        </div>
        <div className="flex min-w-0 flex-col gap-14">
          <OQueOuviu
            ultimos={ouvidos.slice(0, NO_RESUMO)}
            datas={ultimasDatas(dados.escutas)}
            emAndamento={emAndamento}
            completas={completas}
          />
          <OQueQuerOuvir itens={queroOuvir} />
        </div>
      </div>
    </>
  )
}

function ultimasDatas(escutas: readonly Escuta[]): ReadonlyMap<string, string> {
  const datas = new Map<string, string>()
  for (const { albumId, data } of comData(escutas))
    if ((datas.get(albumId) ?? '') < data) datas.set(albumId, data)
  return datas
}

function Numero({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-tinta-suave">{rotulo}</dt>
      <dd className="font-cartaz text-4xl leading-none font-extrabold tabular-nums">
        {valor.toLocaleString('pt-BR')}
      </dd>
    </div>
  )
}

function Secao({
  id,
  titulo,
  acao,
  children,
}: {
  id: string
  titulo: string
  acao?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-linha pb-3">
        <h2 id={id} className="tipo-titulo">
          {titulo}
        </h2>
        {acao}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Vitrine({
  discos,
  ouvidos,
  ids,
}: {
  discos: RetratoDeAlbum[]
  ouvidos: RetratoDeAlbum[]
  ids: string[]
}) {
  const [editando, setEditando] = useState(false)
  const vagas = TAMANHO_DA_VITRINE - discos.length
  return (
    <Secao
      id="vitrine-titulo"
      titulo="Seus cinco discos"
      acao={
        <button
          type="button"
          onClick={() => setEditando(true)}
          className={BOTAO_SECUNDARIO}
        >
          {discos.length === 0 ? 'Escolher' : 'Editar'}
        </button>
      }
    >
      <ol className="grid grid-cols-5 gap-4 max-[480px]:grid-cols-3">
        {discos.map((d) => (
          <li key={d.albumId} className="relative min-w-0">
            <Capa
              titulo={d.titulo}
              releaseGroup={d.albumId}
              className="w-full"
            />
            <Link
              to={`/album/${d.albumId}`}
              className="mt-2 block font-semibold break-words no-underline after:absolute after:inset-0 hover:text-destaque"
            >
              {d.titulo}
            </Link>
            <span className="block text-sm break-words text-tinta-suave">
              {d.artista}
            </span>
          </li>
        ))}
        {Array.from({ length: vagas }, (_, i) => (
          <li
            key={`vaga-${i}`}
            aria-hidden="true"
            className="aspect-square rounded-[2px] border border-dashed border-contorno"
          />
        ))}
      </ol>
      {discos.length === 0 && (
        <p className="mt-4 text-tinta-suave">
          Escolha até cinco discos que você já ouviu para dizer quem você é.
        </p>
      )}
      {editando && (
        <EditarVitrine
          ids={ids}
          ouvidos={ouvidos}
          aoFechar={() => setEditando(false)}
        />
      )}
    </Secao>
  )
}

function ArtistasFavoritos({ favoritos }: { favoritos: ArtistaFavorito[] }) {
  const { wikidata } = useFontesDaBusca()
  const ids = favoritos.map((f) => f.artistaId)
  const fotos = useQuery({
    queryKey: ['fotos', ids],
    // A mesma chave e a mesma forma (o Map) da busca.
    queryFn: async ({ signal }) =>
      (await wikidata.fotosDosArtistas(ids, { signal })).dado,
    enabled: ids.length > 0,
    staleTime: Infinity,
    retry: false,
  }).data
  return (
    <Secao id="artistas-favoritos-titulo" titulo="Artistas favoritos">
      {favoritos.length === 0 ? (
        <p className="text-tinta-suave">
          Aparecem aqui os artistas de quem você ouviu pelo menos dois discos e
          deu nota a algum deles.
        </p>
      ) : (
        <ol className="flex flex-col">
          {favoritos.map((f, i) => (
            <li
              key={f.artistaId}
              className="relative flex items-center gap-4 border-b border-linha py-3 last:border-b-0"
            >
              <span className="w-6 flex-none text-right font-cartaz text-xl font-extrabold text-tinta-suave tabular-nums">
                {i + 1}
              </span>
              <FotoDoArtista nome={f.nome} foto={fotos?.get(f.artistaId)} />
              <span className="min-w-0">
                <Link
                  to={`/artista/${f.artistaId}`}
                  className="block font-semibold break-words no-underline after:absolute after:inset-0 hover:text-destaque"
                >
                  {f.nome}
                </Link>
                <span className="block text-sm text-tinta-suave">
                  Média {textoDaMedia(f.media)} · {f.discosOuvidos} discos
                  ouvidos
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Secao>
  )
}

/** A foto do Wikidata ou, sem ela ou quando não carrega, as iniciais. */
function FotoDoArtista({ nome, foto }: { nome: string; foto?: string }) {
  const [falhou, setFalhou] = useState(false)
  return foto && !falhou ? (
    <img
      src={foto}
      alt=""
      loading="lazy"
      onError={() => setFalhou(true)}
      className="size-14 flex-none rounded-full object-cover"
    />
  ) : (
    <Iniciais texto={nome} redondo className="size-14 flex-none" />
  )
}

function GenerosFavoritos({ artistas }: { artistas: ArtistaOuvido[] }) {
  // A mesma consulta da página do artista: o que já foi aberto vem do cache.
  const { generos, lidos } = useGenerosDosArtistas(artistas)
  const favoritos = generosFavoritos(artistas, generos)
  const faltam = lidos < artistas.length

  return (
    <Secao id="generos-titulo" titulo="Gêneros favoritos">
      <p
        role="status"
        aria-live={faltam ? 'off' : 'polite'}
        className="mb-4 min-h-6 text-sm text-tinta-suave"
      >
        {faltam
          ? `Lendo os gêneros no MusicBrainz: ${lidos} de ${artistas.length} artistas.`
          : favoritos.length === 0
            ? 'O MusicBrainz ainda não tem gêneros para os artistas que você ouve.'
            : 'Pelos gêneros que o MusicBrainz dá aos artistas que você mais ouve.'}
      </p>
      {favoritos.length > 0 && (
        <ol className="flex flex-col gap-3">
          {favoritos.map((g) => (
            <li
              key={g.nome}
              className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] items-center gap-4 max-[480px]:grid-cols-[minmax(0,1fr)] max-[480px]:gap-1.5"
            >
              <span className="font-semibold break-words first-letter:uppercase">
                {nomeDoGenero(g.nome)}
                <span className="sr-only">
                  : {Math.round(g.relativo * 100)}% do primeiro
                </span>
              </span>
              <span
                aria-hidden="true"
                className="block h-3 rounded-[2px] bg-destaque"
                style={{ width: `${Math.max(4, g.relativo * 100)}%` }}
              />
            </li>
          ))}
        </ol>
      )}
    </Secao>
  )
}

function OQueOuviu({
  ultimos,
  datas,
  emAndamento,
  completas,
}: {
  ultimos: RetratoDeAlbum[]
  datas: ReadonlyMap<string, string>
  emAndamento: JornadaLida[]
  completas: JornadaLida[]
}) {
  return (
    <Secao
      id="ouviu-titulo"
      titulo="O que você ouviu"
      acao={
        <Link to="/diario" className={`tipo-rotulo ${LINK}`}>
          Ver o Diário
        </Link>
      }
    >
      <ul className="flex flex-col gap-3">
        {ultimos.map((d) => (
          <li key={d.albumId} className="relative flex items-center gap-3">
            <Capa
              titulo={d.titulo}
              releaseGroup={d.albumId}
              className="size-11 flex-none"
            />
            <span className="min-w-0">
              <Link
                to={`/album/${d.albumId}`}
                className="block font-semibold break-words no-underline after:absolute after:inset-0 hover:text-destaque"
              >
                {d.titulo}
              </Link>
              <span className="block text-sm break-words text-tinta-suave">
                {d.artista} ·{' '}
                {datas.has(d.albumId)
                  ? formatarData(datas.get(d.albumId))
                  : 'já conhecia'}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {(emAndamento.length > 0 || completas.length > 0) && (
        <>
          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="font-semibold">Jornadas</h3>
            <Link to="/" className={`tipo-rotulo ${LINK}`}>
              Ver no Início
            </Link>
          </div>
          <ul className="mt-2 flex flex-col">
            {[...emAndamento, ...completas].map((j) => (
              <li
                key={j.artistaId}
                className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-linha py-2.5 last:border-b-0"
              >
                <Link
                  to={`/artista/${j.artistaId}/jornada`}
                  className={`font-semibold ${LINK}`}
                >
                  {j.nome}
                </Link>
                <span className="text-sm text-tinta-suave tabular-nums">
                  {j.proximo === null
                    ? `Completa · ${j.ouvidos} de ${j.total}`
                    : `${j.ouvidos} de ${j.total} ouvidos`}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Secao>
  )
}

function OQueQuerOuvir({
  itens,
}: {
  itens: NonNullable<ReturnType<typeof useQueroOuvir>>
}) {
  const discos = itens.flatMap((i) => (i.tipo === 'disco' ? [i.retrato] : []))
  const artistas = itens.length - discos.length
  // Cada um com o nome do botão que o marcou (decisão 0043).
  const resumo = [
    discos.length > 0 &&
      `${contar(discos.length, 'disco', 'discos')} no Quero ouvir`,
    artistas > 0 &&
      `${contar(artistas, 'artista', 'artistas')} no Quero conhecer`,
  ]
    .filter(Boolean)
    .join(' e ')
  return (
    <Secao
      id="quer-ouvir-titulo"
      titulo="O que você quer ouvir"
      acao={
        discos.length > 0 ? (
          <Link
            to="/biblioteca?situacao=quero-ouvir"
            className={`tipo-rotulo ${LINK}`}
          >
            Ver na Biblioteca
          </Link>
        ) : undefined
      }
    >
      {itens.length === 0 ? (
        <p className="text-tinta-suave">
          Marque um disco como Quero ouvir ou um artista como Quero conhecer, e
          ele aparece aqui.
        </p>
      ) : (
        <>
          <p className="text-tinta-suave">{resumo}.</p>
          {discos.length > 0 && (
            <ul className="mt-4 grid grid-cols-3 gap-3">
              {discos.slice(0, NO_RESUMO).map((d) => (
                <li key={d.albumId}>
                  <Link to={`/album/${d.albumId}`} className="block">
                    <Capa
                      titulo={d.titulo}
                      releaseGroup={d.albumId}
                      rotulo={`${d.titulo}, de ${d.artista}`}
                      className="w-full"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Secao>
  )
}

/** O nome e a foto da conta (Fase 8); sem conta, nada. */
function QuemE() {
  const conta = useConta()
  if (!conta) return null
  const { nome, email, foto } = conta.usuario
  return (
    <p className="mt-4 flex items-center gap-3 tipo-rotulo">
      {foto ? (
        <img
          src={foto}
          alt=""
          referrerPolicy="no-referrer"
          className="size-10 flex-none rounded-full bg-superficie object-cover"
        />
      ) : (
        <Iniciais
          texto={nome ?? email ?? '?'}
          redondo
          className="size-10 flex-none"
        />
      )}
      <span className="min-w-0 break-words">{nome ?? email}</span>
      {/* A porta da comunidade (Fase 9): o topo já não tem espaço. */}
      <Link
        to="/comunidade"
        className="ml-auto inline-flex min-h-11 items-center text-tinta-suave hover:text-tinta hover:underline"
      >
        Comunidade
      </Link>
    </p>
  )
}
