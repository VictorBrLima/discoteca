// O Diário (histórias 81 a 83, decisão 0030): toda escuta, da mais recente à
// mais antiga, por mês, com o filtro por ano e a distribuição das notas.

import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import { LINK } from '../../componentes/estilos'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { useFocoAoEncurtar } from '../../componentes/useFocoAoEncurtar'
import { Vazio } from '../../componentes/Vazio'
import type { Escuta } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { formatarData } from '../../dominio/datas'
import {
  anosDoDiario,
  distribuicaoDasNotas,
  mesesDoDiario,
  type EscutaDoDiario,
} from '../../dominio/diario'
import { comData, textoDaMedia, textoDaNota } from '../../dominio/registro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { SemData } from '../SemData'
import { BuscarUmArtista } from '../BuscarUmArtista'

export function Diario() {
  useTituloDaPagina('Diário')
  const banco = useBanco()
  const escutas = useLiveQuery(() => banco.escutas.toArray(), [banco])
  const titulo = useRef<HTMLHeadingElement>(null)
  const [aberta, setAberta] = useState<EscutaAberta>()
  useFocoAoEncurtar(titulo, escutas?.length ?? 0, aberta !== undefined)

  return (
    <section aria-labelledby="diario-titulo">
      <h1
        ref={titulo}
        id="diario-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Diário
      </h1>
      <div className="mt-6 max-[760px]:mt-4">
        {escutas &&
          (comData(escutas).length === 0 ? (
            <Vazio
              titulo="Nenhuma escuta ainda"
              texto="Quando você registra um disco ouvido, a escuta entra aqui, com o dia, a nota e a resenha."
            >
              <BuscarUmArtista />
              <SemData escutas={escutas} />
            </Vazio>
          ) : (
            <Escutas
              escutas={escutas}
              aoEditar={(escuta) =>
                setAberta({ modo: 'editar', retrato: escuta.retrato, escuta })
              }
            />
          ))}
      </div>
      {aberta && (
        <RegistrarEscuta
          aberto={aberta}
          aoFechar={() => setAberta(undefined)}
        />
      )}
    </section>
  )
}

function Escutas({
  escutas,
  aoEditar,
}: {
  escutas: readonly Escuta[]
  aoEditar: (escuta: Escuta) => void
}) {
  const [parametros, mudarParametros] = useSearchParams()
  const anos = anosDoDiario(escutas)
  // Um ano sem escuta (ou que ficou sem) vale por todos.
  const ano = anos.find((a) => a.ano === parametros.get('ano'))?.ano
  const comDia = comData(escutas)
  const visiveis = ano ? comDia.filter((e) => e.data.startsWith(ano)) : comDia
  // Troca o endereço sem criar um passo: o Voltar sai do Diário.
  const mudar = (novo?: string) =>
    mudarParametros(novo ? { ano: novo } : {}, { replace: true })

  return (
    <>
      <div
        role="group"
        aria-label="Ano"
        className={`${LINHA_DE_CHIPS} border-t border-linha pt-3.5 max-[760px]:pt-3.5`}
      >
        <Chip
          nome="Todos"
          quantos={comDia.length}
          marcado={!ano}
          aoTocar={() => mudar()}
        />
        {anos.map((a) => (
          <Chip
            key={a.ano}
            nome={a.ano}
            quantos={a.quantas}
            marcado={a.ano === ano}
            aoTocar={() => mudar(a.ano === ano ? undefined : a.ano)}
          />
        ))}
      </div>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 tipo-rotulo">
        {ano && (
          <Link to={`/retrospectiva/${ano}`} className={LINK}>
            Ver a retrospectiva de {ano}
          </Link>
        )}
        <Link
          to={ano ? `/numeros?ano=${ano}` : '/numeros?ano=todos'}
          className={LINK}
        >
          Ver seus números
        </Link>
      </p>
      <SemData escutas={escutas} />
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-x-16 gap-y-10 max-[1000px]:grid-cols-[minmax(0,1fr)]">
        <SuasNotas escutas={visiveis} ano={ano} />
        <div className="col-start-1 row-start-1 grid max-w-[46rem] gap-10 max-[1000px]:row-start-2">
          {mesesDoDiario(escutas, ano).map((mes) => (
            <section key={mes.mes} aria-labelledby={`mes-${mes.mes}`}>
              <h2
                id={`mes-${mes.mes}`}
                className="border-b border-linha pb-2 tipo-titulo first-letter:uppercase"
              >
                {mes.nome}
              </h2>
              <ol>
                {mes.escutas.map((item) => (
                  <LinhaDoDiario
                    key={item.escuta.id}
                    item={item}
                    aoEditar={() => aoEditar(item.escuta)}
                  />
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

function LinhaDoDiario({
  item: { escuta, primeira },
  aoEditar,
}: {
  item: EscutaDoDiario
  aoEditar: () => void
}) {
  const { retrato, data, nota, resenha } = escuta
  return (
    <li className="grid grid-cols-[2.75rem_64px_minmax(0,1fr)_auto] items-start gap-x-4 border-linha/60 py-4 not-first:border-t max-[480px]:grid-cols-[2.625rem_48px_minmax(0,1fr)] max-[480px]:gap-x-3">
      <time dateTime={data} className="tipo-numeral text-[36px]">
        <span className="sr-only">{formatarData(data)}</span>
        <span aria-hidden="true">{Number(data.slice(8))}</span>
      </time>
      <Capa
        titulo={retrato.titulo}
        releaseGroup={retrato.albumId}
        className="w-full"
      />
      <div className="min-w-0">
        <Link
          to={`/album/${escuta.albumId}`}
          className="relative block leading-snug font-semibold break-words no-underline after:absolute after:-inset-y-1.5 after:inset-x-0 hover:underline"
        >
          <span className="line-clamp-2">{retrato.titulo}</span>
        </Link>
        <p className="line-clamp-2 text-sm break-words text-tinta-suave">
          {retrato.artista}
          {retrato.ano !== null && ` · ${retrato.ano}`}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {nota === undefined ? (
            <span className="text-tinta-suave">Sem nota</span>
          ) : (
            <span className="flex items-center gap-2 font-semibold">
              <EstrelasDeLeitura nota={nota} />
              <span aria-hidden="true">{textoDaNota(nota)}</span>
            </span>
          )}
          {!primeira && <span className="text-tinta-suave">Reescuta</span>}
        </p>
        {resenha && (
          <p className="mt-1.5 line-clamp-3 max-w-[62ch] break-words whitespace-pre-line">
            {resenha}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-label={`Editar a escuta de ${retrato.titulo}, ${formatarData(data)}`}
        onClick={aoEditar}
        className="relative inline-flex min-h-9 items-center px-1 text-sm font-semibold underline decoration-contorno decoration-1 underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-1 hover:decoration-destaque max-[480px]:col-start-3 max-[480px]:justify-self-start max-[480px]:px-0"
      >
        Editar
      </button>
    </li>
  )
}

/** A distribuição das notas: uma coluna para cada, de 0,5 a 5. */
function SuasNotas({
  escutas,
  ano,
}: {
  escutas: readonly Escuta[]
  ano: string | undefined
}) {
  const { notas, media, semNota } = distribuicaoDasNotas(escutas)
  const maior = Math.max(...notas.map((n) => n.quantas))
  return (
    <section
      aria-labelledby="suas-notas"
      className="col-start-2 max-w-[24rem] max-[1000px]:col-start-1"
    >
      <h2 id="suas-notas" className="tipo-titulo">
        Suas notas{ano && ` em ${ano}`}
      </h2>
      <p className="mt-1 text-sm text-tinta-suave">
        {[
          media === null
            ? 'Nenhuma escuta com nota'
            : `Média ${textoDaMedia(media)}`,
          media !== null && semNota > 0 && `${semNota} sem nota`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {media !== null && (
        <ul className="mt-4 grid auto-cols-fr grid-flow-col gap-x-1">
          {notas.map(({ nota, quantas }) => (
            <li key={nota} className="text-center text-xs tabular-nums">
              <span className="sr-only">
                {`${textoDaNota(nota)} de 5 estrelas: ${quantas === 1 ? '1 escuta' : `${quantas} escutas`}`}
              </span>
              <span
                aria-hidden="true"
                className="flex h-28 flex-col justify-end border-b border-contorno"
              >
                {quantas > 0 && (
                  <>
                    <span className="mb-1 text-tinta-suave">{quantas}</span>
                    <span
                      className="min-h-1 rounded-t-[2px] bg-estrela"
                      style={{ height: `${(quantas / maior) * 80}%` }}
                    />
                  </>
                )}
              </span>
              <span aria-hidden="true" className="mt-1.5 block">
                {Number.isInteger(nota) ? nota : ' '}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
