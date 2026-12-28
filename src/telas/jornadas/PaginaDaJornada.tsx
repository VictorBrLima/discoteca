// A página de uma jornada, a de quem criou e a de quem recebeu o link (decisões
// 0089 e 0107): a faixa com o nome, o disco da vez e o caminho.

import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeVisto } from '../../componentes/icones'
import { Voltar } from '../../componentes/Voltar'
import type { DiscoDaJornadaPropria } from '../../dados/banco'
import type { EstadoNaJornada } from '../../dominio/jornada'
import { porLancamento } from '../../dominio/jornadasProprias'
import type { TelaDeCima } from '../acima'
import './caminho.css'

export function PaginaDaJornada({
  acima,
  nome,
  descricao,
  meta,
  discos: naOrdem,
  estados: naOrdemOsEstados,
  acoes,
  discoDaVez,
  propria,
  ordem,
  voltarAOrdem,
  children,
}: {
  /** Sem ela, não há Voltar: quem recebe um link não veio de tela nenhuma. */
  acima?: TelaDeCima
  nome: string
  descricao?: string
  meta: string
  /** Na ordem da jornada. */
  discos: readonly DiscoDaJornadaPropria[]
  /** Na mesma ordem; sem eles, é um convite, e o primeiro fica em destaque. */
  estados?: readonly EstadoNaJornada[]
  acoes: ReactNode
  discoDaVez: ReactNode
  /** A ordem é a de quem criou, e não a de lançamento. */
  propria: boolean
  /** "Ordem escolhida por você: …". */
  ordem: string
  /** O botão que desfaz o "Ver na ordem de lançamento". */
  voltarAOrdem: string
  /** Embaixo do caminho. */
  children?: ReactNode
}) {
  const [porData, setPorData] = useState(false)
  // Ver em outra ordem não muda a jornada: o próximo continua o mesmo.
  const discos = porData ? porLancamento(naOrdem) : naOrdem
  const estados = new Map(
    naOrdemOsEstados?.map((estado, i) => [naOrdem[i].albumId, estado]),
  )
  return (
    <>
      <section aria-labelledby="jornada-titulo" className="faixa">
        <div
          className={`conteudo pb-10 max-[760px]:pb-7 ${acima ? 'pt-4' : 'pt-10 max-[760px]:pt-5'}`}
        >
          {acima && <Voltar acima={acima} />}
          <div
            className={`grid grid-cols-2 items-center gap-x-12 max-[1000px]:grid-cols-1 ${acima ? 'mt-6' : ''}`}
          >
            <div className="min-w-0">
              <div
                aria-hidden="true"
                className="mb-5 hidden grid-cols-4 gap-[3px] max-[760px]:grid"
              >
                {naOrdem.slice(0, 4).map((d) => (
                  <Capa
                    key={d.albumId}
                    titulo={d.titulo}
                    releaseGroup={d.albumId}
                    className="w-full"
                  />
                ))}
              </div>
              <h1
                id="jornada-titulo"
                tabIndex={-1}
                className="tipo-display-compacto leading-[0.95]! break-words outline-none"
              >
                {nome}
              </h1>
              {descricao && (
                <p className="mt-4 max-w-[60ch] break-words whitespace-pre-line">
                  {descricao}
                </p>
              )}
              <p className="mt-2 break-words text-tinta-suave">{meta}</p>
              <div className="mt-5 flex flex-wrap gap-2.5 max-[760px]:*:flex-auto max-[760px]:*:justify-center max-[760px]:*:px-3">
                {acoes}
              </div>
            </div>
            <div className="min-w-0 max-[1000px]:mt-8 max-[760px]:hidden">
              {discoDaVez}
            </div>
          </div>
        </div>
      </section>
      <div className="conteudo overflow-x-clip pt-9 max-[760px]:pt-7">
        <div className="mb-8 hidden max-[760px]:block">{discoDaVez}</div>
        <section aria-labelledby="jornada-caminho">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <h2 id="jornada-caminho" className="tipo-headline">
              O caminho
            </h2>
            <p role="status" className="min-w-0 flex-1 basis-60 break-words">
              {porData ? 'Ordem de lançamento' : ordem}
            </p>
            {propria && (
              <button
                type="button"
                onClick={() => setPorData(!porData)}
                className={`${BOTAO_SECUNDARIO} max-[760px]:w-full max-[760px]:justify-center`}
              >
                {porData ? voltarAOrdem : 'Ver na ordem de lançamento'}
              </button>
            )}
          </div>
          <ol aria-labelledby="jornada-caminho" className="caminho mt-8">
            {discos.map((disco, i) => (
              <DiscoNoCaminho
                key={disco.albumId}
                disco={disco}
                lugar={i + 1}
                estado={estados.get(disco.albumId) ?? 'falta'}
                convite={!naOrdemOsEstados && disco === naOrdem[0]}
              />
            ))}
          </ol>
        </section>
        {children}
      </div>
    </>
  )
}

/** O disco em destaque: o próximo ou, para quem recebe, o primeiro. */
export function DiscoEmDestaque({
  disco,
  situacao,
}: {
  disco: DiscoDaJornadaPropria
  situacao: string
}) {
  return (
    <div className="grid grid-cols-[240px_minmax(0,1fr)] items-center gap-6 max-[1180px]:grid-cols-[180px_minmax(0,1fr)] max-[760px]:grid-cols-[140px_minmax(0,1fr)] max-[760px]:gap-4.5">
      <Link
        to={`/album/${disco.albumId}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block"
      >
        <Capa
          titulo={disco.titulo}
          releaseGroup={disco.albumId}
          grande
          className="w-full"
        />
      </Link>
      <div className="min-w-0">
        <h2 className="tipo-headline break-words">
          <Link
            to={`/album/${disco.albumId}`}
            className="cartaz-em-duas-linhas no-underline hover:underline"
          >
            {disco.titulo}
          </Link>
        </h2>
        <p className="mt-2 text-sm text-tinta-suave">{artistaEAno(disco)}</p>
        <p className="mt-2 tipo-rotulo tabular-nums">{situacao}</p>
        {disco.motivo && (
          <p className="mt-2 leading-normal break-words">{disco.motivo}</p>
        )}
      </div>
    </div>
  )
}

const artistaEAno = ({ artista, ano }: DiscoDaJornadaPropria) =>
  ano === null ? artista : `${artista} · ${ano}`

function DiscoNoCaminho({
  disco,
  lugar,
  estado,
  convite,
}: {
  disco: DiscoDaJornadaPropria
  lugar: number
  estado: EstadoNaJornada
  /** Só o número em destaque: quem recebe ainda não tem um próximo. */
  convite: boolean
}) {
  return (
    <li data-estado={convite ? 'atual' : estado}>
      {/* O <ol> já diz o lugar ao leitor de tela. */}
      <span aria-hidden="true" className="caminho-numero">
        {lugar}
      </span>
      <Link
        to={`/album/${disco.albumId}`}
        className="group caminho-disco rounded-sm no-underline"
      >
        <Capa
          titulo={disco.titulo}
          releaseGroup={disco.albumId}
          grande
          className="w-full"
        />
        <span className="min-w-0">
          <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
            {disco.titulo}
          </span>{' '}
          <span className="mt-0.5 line-clamp-2 text-sm break-words text-tinta-suave">
            {artistaEAno(disco)}
          </span>{' '}
          <Situacao estado={estado} />
          {disco.motivo && (
            <span className="mt-1.5 block text-sm break-words">
              {disco.motivo}
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}

/** O estado em palavras: a cor do número não diz sozinha. */
function Situacao({ estado }: { estado: EstadoNaJornada }) {
  if (estado === 'falta') return null
  return (
    <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
      {estado === 'ouvido' && <IconeVisto className="size-4" />}
      {
        { ouvido: 'Ouvido', atual: 'O próximo', abandonado: 'Abandonado' }[
          estado
        ]
      }
    </span>
  )
}
