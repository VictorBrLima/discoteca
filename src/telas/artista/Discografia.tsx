import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ErroApi } from '../../api'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { Capa } from '../../componentes/Capa'
import {
  DialogoDeEscuta,
  type ModoDoDialogo,
} from '../../componentes/DialogoDeEscuta'
import { IconeCoracao } from '../../componentes/icones'
import { MenuDeSituacao } from '../../componentes/MenuDeSituacao'
import { SuaNota } from '../../componentes/SuaNota'
import type {
  Escuta,
  Nota,
  RetratoDeAlbum,
  SituacaoGuardada,
} from '../../dados/banco'
import {
  useRegistroDosDiscos,
  type RegistroDoDisco,
} from '../../dados/consultasDoRegistro'
import { useRegistro } from '../../dados/contextoBanco'
import type { Desfazer, EscutaSalva } from '../../dados/registro'
import {
  contarPorTipo,
  filtrarPorTipos,
  TIPOS_PADRAO,
  type DiscoDoArtista,
} from '../../dominio/discografia'
import { hojeLocal, textoDaNota } from '../../dominio/registro'
import type { TipoDeLancamento } from '../../dominio/tipos'
import { nomeDoTipo, TIPOS_NOS_CHIPS } from './nomesDosTipos'
import { useDiscografia } from './useDiscografia'

interface Props {
  mbid: string
  nome?: string
}

const ehPadrao = (tipos: ReadonlySet<TipoDeLancamento>) =>
  tipos.size === TIPOS_PADRAO.size &&
  [...TIPOS_PADRAO].every((t) => tipos.has(t))

/** "9 álbuns de estúdio originais, …" no padrão; fora dele, "27 discos, …". */
function resumo(quantos: number, padrao: boolean): string {
  if (padrao)
    return quantos === 1
      ? '1 álbum de estúdio original, em ordem de lançamento'
      : `${quantos} álbuns de estúdio originais, em ordem de lançamento`
  return quantos === 1
    ? '1 disco, em ordem de lançamento'
    : `${quantos} discos, em ordem de lançamento`
}

/** O diálogo de escuta aberto: o disco e, na edição, a escuta. */
interface DialogoAberto {
  modo: ModoDoDialogo
  retrato: RetratoDeAlbum
  escuta?: Escuta
}

/**
 * Aba Discografia (histórias 21 a 25, decisão 0017): a tabela dos release
 * groups em ordem de lançamento original. Por padrão, só os álbuns de
 * estúdio; os chips somam outros tipos. Os discos de estúdio levam o número
 * da ordem deles na carreira, que não muda com o filtro. Cada linha registra
 * a situação, Sua nota, o ♥ e as escutas do disco (F1-7, decisão 0019).
 */
export function Discografia({ mbid, nome }: Props) {
  const consulta = useDiscografia(mbid)
  const [tipos, setTipos] =
    useState<ReadonlySet<TipoDeLancamento>>(TIPOS_PADRAO)
  const chipDoPadrao = useRef<HTMLButtonElement>(null)
  const registro = useRegistro()
  const avisar = useAvisar()
  const [dialogo, setDialogo] = useState<DialogoAberto>()
  const discosLidos = consulta.data?.discos
  const doUsuario = useRegistroDosDiscos(discosLidos?.map((d) => d.id) ?? [])

  // O retrato guardado com cada registro segue o MusicBrainz de agora.
  useEffect(() => {
    if (!discosLidos || nome === undefined) return
    registro
      .atualizarRetratos(discosLidos.map((d) => retratoDe(d, nome, mbid)))
      .catch(() => {})
  }, [registro, discosLidos, nome, mbid])

  if (consulta.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )

  if (!consulta.data)
    return (
      <p role="status" className="text-tinta-suave">
        Carregando a discografia…
      </p>
    )

  const { discos, total } = consulta.data
  if (discos.length === 0)
    return (
      <p className="text-tinta-suave">
        O MusicBrainz não lista discos{nome ? ` de ${nome}` : ''}.
      </p>
    )
  const contagem = contarPorTipo(discos)
  const visiveis = filtrarPorTipos(discos, tipos)
  const padrao = ehPadrao(tipos)
  const numeros = new Map(
    discos.filter((d) => d.tipo === 'estudio').map((d, i) => [d.id, i + 1]),
  )

  function alternar(tipo: TipoDeLancamento) {
    setTipos((atuais) => {
      const novos = new Set(atuais)
      if (novos.has(tipo)) novos.delete(tipo)
      else novos.add(tipo)
      return novos
    })
  }

  /** Roda uma gravação da linha; a falha vira aviso, sem Desfazer. */
  function gravar(acao: () => Promise<void>, falha: string) {
    acao().catch(() => avisar({ texto: falha }))
  }

  function acoesDe(disco: DiscoDoArtista, nome: string): AcoesDaLinha {
    const retrato = retratoDe(disco, nome, mbid)
    const titulo = disco.titulo
    return {
      guardar: (situacao) =>
        gravar(
          () => registro.definirSituacao(retrato, situacao).then(() => {}),
          'Não deu para guardar a situação. Tente de novo.',
        ),
      registrar: (ouvido) =>
        setDialogo({ modo: ouvido ? 'reescuta' : 'registrar', retrato }),
      editar: (escuta) => setDialogo({ modo: 'editar', retrato, escuta }),
      darNota: (nota) => registro.darNota(retrato, nota),
      favoritar: () =>
        gravar(async () => {
          const { favorito, desfazer } =
            await registro.alternarFavorito(retrato)
          avisar({
            texto: favorito
              ? `${titulo} está nos seus favoritos.`
              : `${titulo} saiu dos seus favoritos.`,
            desfazer,
            muda: [`favorito:${disco.id}`],
          })
        }, 'Não deu para guardar o ♥. Tente de novo.'),
    }
  }

  function voltarAoPadrao() {
    setTipos(TIPOS_PADRAO)
    // O botão some ao voltar ao padrão: o foco vai para o chip do padrão.
    chipDoPadrao.current?.focus()
  }

  return (
    <section aria-labelledby="discografia-titulo">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <h2 id="discografia-titulo" className="tipo-headline">
          Discografia
        </h2>
        <p aria-live="polite" className="text-tinta-suave">
          {resumo(visiveis.length, padrao)}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="discografia-filtro"
        className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-linha pt-3.5 pb-4"
      >
        <span
          id="discografia-filtro"
          className="text-sm font-semibold text-tinta-suave"
        >
          Mostrar
        </span>
        {/* No celular, uma linha só que rola para o lado, até a borda da
            tela: o chip cortado mostra que há mais. */}
        <div className="flex flex-wrap gap-2 max-[760px]:-mx-4 max-[760px]:w-[calc(100%+2rem)] max-[760px]:scroll-px-4 max-[760px]:flex-nowrap max-[760px]:overflow-x-auto max-[760px]:px-4 max-[760px]:py-1 max-[760px]:[scrollbar-width:none]">
          {TIPOS_NOS_CHIPS.filter(({ tipo }) => contagem.has(tipo)).map(
            ({ tipo, plural }) => {
              const marcado = tipos.has(tipo)
              const n = contagem.get(tipo) ?? 0
              return (
                <button
                  key={tipo}
                  ref={tipo === 'estudio' ? chipDoPadrao : undefined}
                  type="button"
                  aria-pressed={marcado}
                  aria-label={`${plural}, ${n}`}
                  onClick={() => alternar(tipo)}
                  className={`inline-flex min-h-9 flex-none items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
                    marcado
                      ? 'border-tinta bg-tinta text-fundo'
                      : 'border-contorno text-tinta-suave hover:border-tinta-suave hover:text-tinta'
                  }`}
                >
                  {marcado && <Visto />}
                  {plural}
                  <span className="text-xs tabular-nums opacity-75">{n}</span>
                </button>
              )
            },
          )}
        </div>
        {!padrao && (
          <button
            type="button"
            onClick={voltarAoPadrao}
            className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-semibold transition-colors hover:bg-superficie"
          >
            Voltar ao padrão
          </button>
        )}
      </div>

      {discos.length < total && (
        <p className="mb-4 text-sm text-tinta-suave">
          O MusicBrainz lista {total} lançamentos; a Discoteca lê só{' '}
          {discos.length}, e algum disco pode ficar de fora.
        </p>
      )}

      {visiveis.length === 0 ? (
        <p className="py-6 text-tinta-suave">
          {tipos.size === 0
            ? 'Nenhum tipo marcado. Marque um tipo para ver os discos.'
            : 'Nenhum disco destes tipos.'}
        </p>
      ) : (
        // Até a coluna Crítica chegar (F1-11), a tabela não ocupa a largura
        // toda: o ano fica perto do título (F5 da crítica da F1-6).
        <div className="max-w-[64rem] overflow-x-auto">
          {/* No celular, cada linha vira uma grade de duas linhas (o disco
              em cima; ano, situação e nota embaixo), sem rolar para o lado.
              Os roles explícitos guardam a tabela para leitores de tela, que
              alguns navegadores perdem quando o display muda. */}
          <table
            role="table"
            className="w-full border-collapse text-[15px] max-[760px]:block"
          >
            <caption className="sr-only">
              Discografia de {nome ?? 'este artista'} em ordem de lançamento
            </caption>
            <thead role="rowgroup" className="max-[760px]:sr-only">
              <tr className="border-b border-linha text-left text-sm text-tinta-suave">
                <th scope="col" className="w-12 py-2.5 pr-4 font-semibold">
                  Nº
                </th>
                <th scope="col" className="py-2.5 pr-4 font-semibold">
                  Disco
                </th>
                <th scope="col" className="w-20 py-2.5 pr-4 font-semibold">
                  Ano
                </th>
                <th scope="col" className="py-2.5 pr-4 font-semibold">
                  Situação
                </th>
                <th scope="col" className="py-2.5 font-semibold">
                  Sua nota
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="max-[760px]:block">
              {visiveis.map((disco) => (
                <LinhaDoDisco
                  key={disco.id}
                  disco={disco}
                  numero={numeros.get(disco.id)}
                  doUsuario={doUsuario?.get(disco.id)}
                  acoes={nome === undefined ? undefined : acoesDe(disco, nome)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {dialogo && (
        <DialogoDaLinha
          aberto={dialogo}
          aoFechar={() => setDialogo(undefined)}
        />
      )}
    </section>
  )
}

/** O disco como o registro guarda, com o nome do artista da página. */
function retratoDe(
  disco: DiscoDoArtista,
  artista: string,
  artistaId: string,
): RetratoDeAlbum {
  return {
    albumId: disco.id,
    titulo: disco.titulo,
    artista,
    artistaId,
    ano: disco.ano,
  }
}

/** O diálogo de escuta aberto por uma linha, com os avisos e o Desfazer. */
function DialogoDaLinha({
  aberto: { modo, retrato, escuta },
  aoFechar,
}: {
  aberto: DialogoAberto
  aoFechar: () => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  // O dia de hoje fica fixo enquanto o diálogo está aberto.
  const [hoje] = useState(() => hojeLocal(new Date()))
  const { titulo } = retrato
  /** O aviso da escuta salva: diz também se Sua nota mudou junto. */
  function avisarSalva(
    id: string,
    feito: string,
    { desfazer, suaNota }: EscutaSalva,
  ) {
    const mudou = suaNota !== undefined
    avisar({
      texto: mudou
        ? `${feito} Sua nota agora é ${textoDaNota(suaNota)}.`
        : feito,
      desfazer,
      muda: [`escuta:${id}`, ...(mudou ? [`nota:${retrato.albumId}`] : [])],
    })
  }
  return (
    <DialogoDeEscuta
      modo={modo}
      retrato={retrato}
      inicial={escuta}
      hoje={hoje}
      aoSalvar={async (dados) => {
        if (escuta) {
          avisarSalva(
            escuta.id,
            `Escuta de ${titulo} atualizada.`,
            await registro.editarEscuta(escuta.id, dados),
          )
          return
        }
        const salva = await registro.registrarEscuta(retrato, dados)
        avisarSalva(
          salva.escuta.id,
          modo === 'reescuta'
            ? `Reescuta de ${titulo} registrada.`
            : `Escuta de ${titulo} registrada.`,
          salva,
        )
      }}
      aoExcluir={
        escuta &&
        (async () => {
          const desfazer = await registro.apagarEscuta(escuta.id)
          avisar({
            texto: `Escuta de ${titulo} apagada.`,
            desfazer,
            muda: [`escuta:${escuta.id}`],
          })
        })
      }
      aoFechar={aoFechar}
    />
  )
}

/**
 * A linha: no computador, uma linha de tabela; até 760px, uma grade com o
 * disco em cima e o ano (embaixo da capa), a situação e a nota embaixo; até
 * 480px, sem a coluna Nº (DESIGN.md, Pontos de quebra). A coluna da situação
 * tem largura fixa, para as estrelas começarem no mesmo ponto em toda linha.
 */
const LINHA =
  'border-b border-linha/60 max-[760px]:grid max-[760px]:grid-cols-[1.75rem_3rem_9.25rem_minmax(0,1fr)] max-[760px]:items-center max-[760px]:gap-x-3.5 max-[760px]:gap-y-2 max-[760px]:py-3 max-[480px]:grid-cols-[3rem_9.25rem_minmax(0,1fr)] max-[480px]:gap-x-3 max-[380px]:grid-cols-[3rem_7.75rem_minmax(0,1fr)] max-[380px]:gap-x-2 max-[340px]:gap-x-1.5'

/** O que cada linha faz no registro; sem o nome do artista, nada. */
interface AcoesDaLinha {
  guardar: (situacao: SituacaoGuardada | undefined) => void
  /** ouvido: o disco já tem escuta, e a nova é uma reescuta. */
  registrar: (ouvido: boolean) => void
  editar: (escuta: Escuta) => void
  darNota: (nota: Nota | undefined) => Promise<Desfazer>
  favoritar: () => void
}

function LinhaDoDisco({
  disco,
  numero,
  doUsuario,
  acoes,
}: {
  disco: DiscoDoArtista
  numero?: number
  doUsuario?: RegistroDoDisco
  acoes?: AcoesDaLinha
}) {
  const ultima = doUsuario?.ultima
  return (
    <tr role="row" className={LINHA}>
      <td
        role="cell"
        className="py-2 pr-4 text-tinta-suave tabular-nums max-[760px]:col-start-1 max-[760px]:row-start-1 max-[760px]:p-0 max-[480px]:hidden"
      >
        {numero}
      </td>
      <td
        role="cell"
        className="py-2 pr-4 max-[760px]:col-[2/-1] max-[760px]:row-start-1 max-[760px]:p-0 max-[480px]:col-[1/-1]"
      >
        <span className="flex items-center gap-3.5">
          <Capa
            titulo={disco.titulo}
            releaseGroup={disco.id}
            className="w-12"
          />
          <span className="flex min-w-0 flex-col">
            <Link
              to={`/album/${disco.id}`}
              className="inline-flex min-h-6 items-center self-start underline decoration-tinta-suave decoration-1 underline-offset-4 hover:text-destaque hover:decoration-destaque"
            >
              {disco.titulo}
            </Link>
            {disco.tipo !== 'estudio' && (
              <span className="text-sm text-tinta-suave">
                {nomeDoTipo(disco.tipo)}
              </span>
            )}
          </span>
          {acoes && doUsuario && (
            <button
              type="button"
              aria-pressed={doUsuario.favorito}
              aria-label={`Favoritar o álbum ${disco.titulo}`}
              onClick={acoes.favoritar}
              className={`relative ml-auto inline-flex size-9 flex-none items-center justify-center rounded-md transition-colors after:absolute after:-inset-y-1 after:right-0 after:-left-2 hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque ${
                doUsuario.favorito
                  ? 'text-coracao'
                  : 'text-tinta-suave hover:text-tinta'
              }`}
            >
              <IconeCoracao marcado={doUsuario.favorito} />
            </button>
          )}
        </span>
      </td>
      <td
        role="cell"
        className="py-2 pr-4 text-tinta-suave tabular-nums max-[760px]:col-start-2 max-[760px]:row-start-2 max-[760px]:p-0 max-[760px]:text-center max-[760px]:text-sm max-[480px]:col-start-1"
      >
        {disco.ano ?? '–'}
      </td>
      <td
        role="cell"
        className="py-2 pr-4 max-[760px]:col-start-3 max-[760px]:row-start-2 max-[760px]:p-0 max-[480px]:col-start-2"
      >
        {acoes && doUsuario && (
          <MenuDeSituacao
            titulo={disco.titulo}
            situacao={doUsuario.situacao}
            aoGuardar={acoes.guardar}
            aoRegistrar={() => acoes.registrar(doUsuario.situacao === 'ouvido')}
            aoEditarUltima={() => ultima && acoes.editar(ultima)}
          />
        )}
      </td>
      <td
        role="cell"
        className="py-2 max-[760px]:col-start-4 max-[760px]:row-start-2 max-[760px]:p-0 max-[480px]:col-start-3"
      >
        {acoes && doUsuario && (
          <SuaNota
            albumId={disco.id}
            titulo={disco.titulo}
            nota={doUsuario.nota}
            aoSalvar={acoes.darNota}
          />
        )}
      </td>
    </tr>
  )
}

function Visto() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="size-[15px] flex-none fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}
