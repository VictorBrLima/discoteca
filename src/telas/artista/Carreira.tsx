// Aba Carreira (Fase 4, docs/fase-4.md): prêmios da carreira (Wikidata),
// participações em discos de outros artistas (MusicBrainz) e o estudo do
// artista, trancado até a jornada completa ou a revelação.

import { useQuery } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { EsqueletoDeLinhas } from '../../componentes/Esqueleto'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { Confirmar } from '../../componentes/Confirmar'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { IconeCadeado } from '../../componentes/icones'
import { useJornada, type JornadaLida } from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useBanco } from '../../dados/contextoBanco'
import {
  revelarEstudo,
  useDiscosLiberados,
  useEstudoRevelado,
} from '../../dados/opiniao'
import {
  estudoDoArtista,
  participacoesDoArtista,
  premiosOrdenados,
  separarPremios,
  viradas,
  type Virada,
} from '../../dominio/carreira'
import {
  contarPorTipo,
  filtrarPorTipos,
  TIPOS_PADRAO,
} from '../../dominio/discografia'
import { textoDaNota } from '../../dominio/registro'
import type { TipoDeLancamento } from '../../dominio/tipos'
import { enderecoDaAba } from './abas'
import { nomeDoTipo, TIPOS_NOS_CHIPS } from './nomesDosTipos'
import { useBiografia } from './useBiografia'
import { useDiscografia } from './useDiscografia'

interface Props {
  mbid: string
  artista?: ArtistaMB
}

const LINHA =
  'flex items-baseline justify-between gap-4 border-b border-linha py-2.5'

/** Quantos prêmios aparecem antes de "Ver todos". */
const PREMIOS_DE_INICIO = 10

export function Carreira({ mbid, artista }: Props) {
  return (
    <div className="flex max-w-[64rem] flex-col gap-14 max-[760px]:gap-10">
      <PremiosDaCarreira mbid={mbid} />
      <Participacoes mbid={mbid} />
      <EstudoDoArtista mbid={mbid} artista={artista} />
    </div>
  )
}

function Secao({
  id,
  titulo,
  children,
}: {
  id: string
  titulo: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 tipo-headline">
        {titulo}
      </h2>
      {children}
    </section>
  )
}

/** São três na aba: linhas, e não três discos girando ao mesmo tempo. */
function Carregando({ texto }: { texto: string }) {
  return (
    <>
      <p role="status" className="sr-only">
        {texto}
      </p>
      <EsqueletoDeLinhas quantas={3} />
    </>
  )
}

// ---------------------------------------------------------------- Prêmios

function PremiosDaCarreira({ mbid }: { mbid: string }) {
  const { wikidata } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['premios-artista', mbid],
    queryFn: ({ signal }) => wikidata.premiosDoArtista(mbid, { signal }),
  })
  // Para saber de que disco é cada prêmio, e se ele já foi ouvido.
  const discografia = useDiscografia(mbid)
  const discos = discografia.data?.discos ?? []
  const liberados = useDiscosLiberados(discos.map((d) => d.id))
  const [todos, setTodos] = useState(false)

  let conteudo
  if (consulta.error instanceof ErroApi)
    conteudo = (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  else if (discografia.error instanceof ErroApi)
    conteudo = (
      <AvisoErro
        erro={discografia.error}
        temDado={false}
        aoTentarDeNovo={() => void discografia.refetch()}
      />
    )
  else if (!consulta.data || !discografia.data || !liberados)
    conteudo = <Carregando texto="Carregando os prêmios…" />
  else {
    const todosOsPremios = premiosOrdenados(consulta.data.dado)
    const { abertos: premios, trancados } = separarPremios(
      todosOsPremios,
      discos,
      liberados,
    )
    const vistos = todos ? premios : premios.slice(0, PREMIOS_DE_INICIO)
    conteudo =
      todosOsPremios.length === 0 ? (
        <p className="text-tinta-suave">
          O Wikidata não tem prêmios registrados para este artista.
        </p>
      ) : (
        <>
          {trancados > 0 && <PremiosTrancados quantos={trancados} />}
          <ul className="border-linha not-empty:border-t">
            {vistos.map((p, i) => (
              <li key={i} className={LINHA}>
                <span className="min-w-0 break-words">
                  {p.nome}
                  {p.obra && (
                    <span className="block text-sm text-tinta-suave">
                      Por {p.obra}
                    </span>
                  )}
                </span>
                <span className="flex-none text-tinta-suave tabular-nums">
                  {[p.tipo === 'premio' ? 'Ganhou' : 'Indicado', p.ano]
                    .filter((parte) => parte !== null)
                    .join(' · ')}
                </span>
              </li>
            ))}
          </ul>
          {premios.length > PREMIOS_DE_INICIO && (
            <button
              type="button"
              aria-expanded={todos}
              onClick={() => setTodos((t) => !t)}
              className={`mt-4 ${BOTAO_SECUNDARIO}`}
            >
              {todos ? 'Ver menos' : `Ver todos os ${premios.length}`}
            </button>
          )}
          <p className="mt-3 text-sm text-tinta-suave">Fonte: Wikidata.</p>
        </>
      )
  }
  return (
    <Secao id="carreira-premios" titulo="Prêmios da carreira">
      {conteudo}
    </Secao>
  )
}

/** Os de discos que o usuário ainda não ouviu (DESIGN.md, Bloco trancado). */
function PremiosTrancados({ quantos }: { quantos: number }) {
  return (
    <p className="mb-5 flex items-start gap-3 rounded-md border border-dashed border-contorno px-4 py-3">
      <IconeCadeado className="mt-0.5 size-5 flex-none text-destaque" />
      <span className="min-w-0">
        <span className="font-semibold">
          {quantos === 1
            ? '1 prêmio ou indicação de um disco que você ainda não ouviu.'
            : `${quantos} prêmios e indicações de discos que você ainda não ouviu.`}
        </span>{' '}
        <span className="text-tinta-suave">
          Sua opinião vem primeiro: cada um aparece depois da sua escuta.
        </span>
      </span>
    </p>
  )
}

// ---------------------------------------------------------- Participações

function Participacoes({ mbid }: { mbid: string }) {
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['participacoes', mbid],
    queryFn: ({ signal }) => musicbrainz.participacoes(mbid, { signal }),
  })
  const [tipos, setTipos] =
    useState<ReadonlySet<TipoDeLancamento>>(TIPOS_PADRAO)
  const idDoFiltro = useId()

  let conteudo
  if (consulta.error instanceof ErroApi)
    conteudo = (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  else if (!consulta.data)
    conteudo = <Carregando texto="Carregando as participações…" />
  else {
    const todas = participacoesDoArtista(consulta.data.dado, mbid)
    const contagem = contarPorTipo(todas.map((p) => p.disco))
    const visiveis = new Set(
      filtrarPorTipos(
        todas.map((p) => p.disco),
        tipos,
      ).map((d) => d.id),
    )
    const lista = todas.filter((p) => visiveis.has(p.disco.id))
    const alternar = (tipo: TipoDeLancamento) =>
      setTipos((atuais) => {
        const novos = new Set(atuais)
        if (novos.has(tipo)) novos.delete(tipo)
        else novos.add(tipo)
        return novos
      })
    conteudo =
      todas.length === 0 ? (
        <p className="text-tinta-suave">
          O MusicBrainz não lista discos de outros artistas com este nos
          créditos.
        </p>
      ) : (
        <>
          <p aria-live="polite" className="sr-only">
            {lista.length === 1 ? '1 disco' : `${lista.length} discos`}
          </p>
          <div
            role="group"
            aria-labelledby={idDoFiltro}
            className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-linha pt-3.5 pb-4"
          >
            <span
              id={idDoFiltro}
              className="text-sm font-semibold text-tinta-suave"
            >
              Mostrar
            </span>
            <div className={LINHA_DE_CHIPS}>
              {TIPOS_NOS_CHIPS.filter(({ tipo }) => contagem.has(tipo)).map(
                ({ tipo, plural }) => (
                  <Chip
                    key={tipo}
                    nome={plural}
                    quantos={contagem.get(tipo) ?? 0}
                    marcado={tipos.has(tipo)}
                    aoTocar={() => alternar(tipo)}
                  />
                ),
              )}
            </div>
          </div>
          {lista.length === 0 ? (
            <p aria-live="polite" className="py-2 text-tinta-suave">
              {tipos.size === 0
                ? 'Nenhum tipo marcado. Marque um tipo para ver os discos.'
                : contagem.has('estudio')
                  ? 'Nenhum disco destes tipos. Marque outro tipo acima.'
                  : 'Nenhuma participação em álbum de estúdio. Marque um tipo acima para ver as outras.'}
            </p>
          ) : (
            <ul>
              {lista.map(({ disco, credito }) => (
                <li
                  key={disco.id}
                  className="grid grid-cols-[3.5rem_44px_minmax(0,1fr)] items-center gap-x-4 border-b border-linha py-2.5 max-[480px]:grid-cols-[44px_minmax(0,1fr)] max-[480px]:gap-x-3"
                >
                  <span className="text-tinta-suave tabular-nums max-[480px]:hidden">
                    {disco.ano ?? '—'}
                  </span>
                  <Capa
                    titulo={disco.titulo}
                    releaseGroup={disco.id}
                    className="w-11"
                  />
                  <span className="flex min-w-0 flex-col">
                    <Link
                      to={`/album/${disco.id}`}
                      className="inline-flex min-h-6 items-center self-start break-words underline decoration-tinta-suave decoration-1 underline-offset-4 hover:text-destaque hover:decoration-destaque"
                    >
                      {disco.titulo}
                    </Link>
                    <span className="text-sm break-words text-tinta-suave">
                      {credito}
                      {disco.tipo !== 'estudio' &&
                        ` · ${nomeDoTipo(disco.tipo)}`}
                      <span className="min-[481px]:hidden">
                        {disco.ano !== null && ` · ${disco.ano}`}
                      </span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )
  }
  return (
    <Secao id="carreira-participacoes" titulo="Participações">
      {conteudo}
    </Secao>
  )
}

// ------------------------------------------------------------------ Estudo

function EstudoDoArtista({ mbid, artista }: Props) {
  const jornada = useJornada(mbid)
  const revelado = useEstudoRevelado(mbid)
  if (jornada === undefined || revelado === undefined) return null
  const completa = jornada !== null && !jornada.proximo && jornada.ouvidos > 0
  return (
    <Secao id="carreira-estudo" titulo="Estudo do artista">
      {completa || revelado ? (
        <EstudoAberto mbid={mbid} artista={artista} jornada={jornada} />
      ) : (
        <EstudoTrancado mbid={mbid} nome={artista?.name} />
      )}
    </Secao>
  )
}

function EstudoTrancado({ mbid, nome }: { mbid: string; nome?: string }) {
  const [confirmando, setConfirmando] = useState(false)
  const banco = useBanco()
  const avisar = useAvisar()
  const botao = useRef<HTMLButtonElement>(null)
  return (
    <div className="flex items-start gap-3.5 rounded-md border border-dashed border-contorno px-5 py-5">
      <IconeCadeado className="mt-0.5 size-5 flex-none text-destaque" />
      <div className="min-w-0">
        <h3 className="tipo-titulo">O estudo abre ao completar a jornada</h3>
        <p className="mt-1.5 text-tinta-suave">
          Sua opinião vem primeiro. Ouça a obra na ordem para ler as fases da
          carreira, as influências, o legado e os momentos de virada da sua
          jornada.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to={enderecoDaAba(mbid, 'jornada')}
            className={`${BOTAO_SECUNDARIO} no-underline`}
          >
            Ir para a Jornada
          </Link>
          <button
            ref={botao}
            type="button"
            onClick={() => setConfirmando(true)}
            className={BOTAO_SECUNDARIO}
          >
            Revelar o estudo
          </button>
        </div>
      </div>
      {confirmando && (
        <Confirmar
          titulo={`Revelar o estudo de ${nome ?? 'este artista'}?`}
          confirmar="Revelar"
          cancelar="Ouvir antes"
          aoConfirmar={async () => {
            try {
              const desfazer = await revelarEstudo(banco, mbid)
              avisar({
                texto: `Estudo de ${nome ?? 'este artista'} revelado.`,
                desfazer,
                muda: [`estudo:${mbid}`],
              })
            } catch {
              avisar({
                texto: 'Não deu para guardar a revelação. Tente de novo.',
              })
            }
          }}
          aoFechar={() => setConfirmando(false)}
        >
          As fases, as influências e o legado vão aparecer antes de você ouvir a
          obra.
        </Confirmar>
      )}
    </div>
  )
}

const SEM_PARTE = 'O artigo não tem esta parte.'

function EstudoAberto({
  mbid,
  artista,
  jornada,
}: Props & { jornada: JornadaLida | null }) {
  const consulta = useBiografia(mbid, artista)
  let artigo
  if (consulta.error instanceof ErroApi)
    artigo = (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  else if (consulta.data === undefined)
    artigo = <Carregando texto="Carregando o estudo…" />
  else if (consulta.data === null)
    artigo = (
      <p className="text-tinta-suave">
        A Wikipedia não tem um artigo sobre {artista?.name ?? 'este artista'}.
      </p>
    )
  const estudo = consulta.data && estudoDoArtista(consulta.data.biografia)

  return (
    <div className="flex flex-col gap-8">
      {artigo}
      {estudo && (
        <>
          <ParteDoEstudo titulo="Fases da carreira">
            {estudo.fases.length === 0 ? (
              <p className="text-tinta-suave">{SEM_PARTE}</p>
            ) : (
              <ol className="flex flex-col gap-5">
                {estudo.fases.map((f, i) => (
                  <li key={i}>
                    <h4 className="font-semibold">{f.titulo}</h4>
                    <p className="mt-1 max-w-[68ch]">{f.texto}</p>
                  </li>
                ))}
              </ol>
            )}
          </ParteDoEstudo>
          <ParteDoEstudo titulo="Influências">
            <Paragrafos lista={estudo.influencias} />
          </ParteDoEstudo>
        </>
      )}
      <ParteDoEstudo titulo="Momentos de virada">
        <MomentosDeVirada jornada={jornada} />
      </ParteDoEstudo>
      {estudo && consulta.data && (
        <>
          <ParteDoEstudo titulo="Legado">
            <Paragrafos lista={estudo.legado} />
          </ParteDoEstudo>
          <p className="text-sm text-tinta-suave">
            Do artigo “{consulta.data.titulo}” na Wikipedia.{' '}
            <Link to={enderecoDaAba(mbid, 'biografia')} className={LINK}>
              Ler a biografia completa
            </Link>
          </p>
        </>
      )}
    </div>
  )
}

function ParteDoEstudo({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <div>
      <h3 className="mb-2 tipo-titulo">{titulo}</h3>
      {children}
    </div>
  )
}

function Paragrafos({ lista }: { lista: readonly string[] }) {
  if (lista.length === 0) return <p className="text-tinta-suave">{SEM_PARTE}</p>
  return (
    <div className="flex max-w-[68ch] flex-col gap-3">
      {lista.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )
}

function MomentosDeVirada({ jornada }: { jornada: JornadaLida | null }) {
  const ouvidos =
    jornada?.contados.filter((_, i) => jornada.estados[i] === 'ouvido') ?? []
  const registros = useRegistroDosDiscos(ouvidos.map((d) => d.id))
  if (!registros) return null
  const { subida, queda } = viradas(
    ouvidos.map((d) => ({
      id: d.id,
      titulo: d.titulo,
      nota: registros.get(d.id)?.nota,
    })),
  )
  if (!subida && !queda)
    return (
      <p className="text-tinta-suave">
        Aparecem quando Sua nota sobe ou cai de um disco da jornada para o
        seguinte.
      </p>
    )
  return (
    <ul className="flex flex-col gap-3">
      {subida && <LinhaDaVirada virada={subida} verbo="subiu" />}
      {queda && <LinhaDaVirada virada={queda} verbo="caiu" />}
    </ul>
  )
}

function LinhaDaVirada({
  virada: { disco, anterior },
  verbo,
}: {
  virada: Virada
  verbo: string
}) {
  return (
    <li className="max-w-[68ch]">
      Em{' '}
      <Link to={`/album/${disco.id}`} className={LINK}>
        {disco.titulo}
      </Link>
      , Sua nota {verbo}: {textoDaNota(anterior.nota!)} em {anterior.titulo},{' '}
      {textoDaNota(disco.nota!)} neste.
    </li>
  )
}
