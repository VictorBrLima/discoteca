// A página de uma jornada criada pela pessoa (decisão 0083), vista por quem a
// criou: o próximo disco e o caminho, na ordem dela ou na de lançamento.

import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { Capa } from '../../componentes/Capa'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeEditar, IconeVisto } from '../../componentes/icones'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import type { DiscoDaJornadaPropria } from '../../dados/banco'
import {
  useJornadaPropria,
  type JornadaPropriaLida,
} from '../../dados/consultasDasJornadasProprias'
import { useRegistro } from '../../dados/contextoBanco'
import type { EstadoNaJornada } from '../../dominio/jornada'
import {
  porLancamento,
  resumoDosDiscos,
  textoDaOrdem,
} from '../../dominio/jornadasProprias'
import { useTituloDaPagina } from '../../tituloDaPagina'
import './caminho.css'
import { JORNADA_NAO_ENCONTRADA } from './naoEncontrada'

/** Some a jornada inteira, e a tela muda: o Desfazer fica mais tempo. */
const DURACAO_AO_APAGAR = 10_000
const EXPLORAR = { para: '/explorar', nome: 'Explorar' }

export function JornadaPropria() {
  const { id = '' } = useParams()
  // A key volta à ordem da jornada quando só ela muda.
  return <Tela key={id} id={id} />
}

function Tela({ id }: { id: string }) {
  const lida = useJornadaPropria(id)
  // Entre apagar e trocar de tela, a jornada já não existe: não é um erro.
  const [apagando, setApagando] = useState(false)
  const sumiu = lida === null && !apagando
  useTituloDaPagina(sumiu ? 'Jornada não encontrada' : lida?.jornada.nome)
  if (sumiu)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrado {...JORNADA_NAO_ENCONTRADA} />
      </div>
    )
  if (!lida) return <h1 className="sr-only">Jornada</h1>
  return <Conteudo lida={lida} aoApagar={setApagando} />
}

function Conteudo({
  lida: { jornada, progresso },
  aoApagar,
}: {
  lida: JornadaPropriaLida
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const [porData, setPorData] = useState(false)
  const propria = jornada.ordem === 'propria'
  const { proximo } = progresso
  // Ver em outra ordem não muda a jornada: o próximo continua o mesmo.
  const discos = porData ? porLancamento(progresso.discos) : progresso.discos
  const estados = new Map(
    progresso.discos.map((d, i) => [d.albumId, progresso.estados[i]]),
  )

  async function apagar() {
    aoApagar(true)
    try {
      const desfazer = await registro.apagarJornadaPropria(jornada.id)
      // Substitui o endereço: o Voltar não leva a uma jornada que não existe.
      void navegar(EXPLORAR.para, { replace: true })
      avisar({
        texto: `Jornada ${jornada.nome} apagada.`,
        desfazer,
        muda: [`jornada-propria:${jornada.id}`],
        duracao: DURACAO_AO_APAGAR,
      })
    } catch {
      aoApagar(false)
      avisar({ texto: 'Não deu para apagar a jornada. Tente de novo.' })
    }
  }

  return (
    <>
      <section aria-labelledby="jornada-titulo" className="faixa">
        <div className="conteudo pt-4 pb-10 max-[760px]:pb-7">
          <Voltar acima={EXPLORAR} />
          <div className="mt-6 grid grid-cols-2 items-center gap-x-12 max-[1000px]:grid-cols-1">
            <div className="min-w-0">
              <div
                aria-hidden="true"
                className="mb-5 hidden grid-cols-4 gap-[3px] max-[760px]:grid"
              >
                {progresso.discos.slice(0, 4).map((d) => (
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
                {jornada.nome}
              </h1>
              {jornada.descricao && (
                <p className="mt-4 max-w-[60ch] break-words whitespace-pre-line">
                  {jornada.descricao}
                </p>
              )}
              <p className="mt-2 text-tinta-suave">
                {resumoDosDiscos(progresso.discos)} · Criada por você
              </p>
              <Link
                to={`/jornadas/${jornada.id}/editar`}
                className={`mt-5 no-underline ${BOTAO_PRIMARIO}`}
              >
                <IconeEditar className="size-[18px]" />
                Editar jornada
              </Link>
            </div>
            <div className="min-w-0 max-[1000px]:mt-8 max-[760px]:hidden">
              <DiscoDaVez
                disco={proximo}
                ouvidos={progresso.ouvidos}
                total={progresso.total}
              />
            </div>
          </div>
        </div>
      </section>
      <div className="conteudo overflow-x-clip pt-9 max-[760px]:pt-7">
        <div className="mb-8 hidden max-[760px]:block">
          <DiscoDaVez
            disco={proximo}
            ouvidos={progresso.ouvidos}
            total={progresso.total}
          />
        </div>
        <section aria-labelledby="jornada-caminho">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <h2 id="jornada-caminho" className="tipo-headline">
              O caminho
            </h2>
            <p role="status" className="min-w-0 flex-1 basis-60 break-words">
              {porData ? 'Ordem de lançamento' : textoDaOrdem(jornada)}
            </p>
            {propria && (
              <button
                type="button"
                onClick={() => setPorData(!porData)}
                className={`${BOTAO_SECUNDARIO} max-[760px]:w-full max-[760px]:justify-center`}
              >
                {porData
                  ? 'Voltar à minha ordem'
                  : 'Ver na ordem de lançamento'}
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
              />
            ))}
          </ol>
        </section>
        <button
          type="button"
          onClick={() => void apagar()}
          className="mt-10 -ml-3 inline-flex min-h-11 items-center rounded-md px-3 tipo-rotulo text-erro transition-colors hover:bg-superficie"
        >
          Apagar jornada
        </button>
      </div>
    </>
  )
}

/** O próximo da jornada; sem nenhum, o que já foi ouvido. */
function DiscoDaVez({
  disco,
  ouvidos,
  total,
}: {
  disco: DiscoDaJornadaPropria | null
  ouvidos: number
  total: number
}) {
  if (!disco)
    return (
      <div>
        <h2 className="tipo-headline">
          {ouvidos === total ? 'Jornada completa' : 'Nenhum disco à espera'}
        </h2>
        <p className="mt-2 text-tinta-suave">
          Você ouviu {ouvidos} de {total} discos.
        </p>
      </div>
    )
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
            className="no-underline hover:underline"
          >
            {disco.titulo}
          </Link>
        </h2>
        <p className="mt-2 text-sm text-tinta-suave">{artistaEAno(disco)}</p>
        <p className="mt-2 tipo-rotulo tabular-nums">
          {ouvidos === 0
            ? 'Comece por este'
            : `O próximo, com ${ouvidos} de ${total} ouvidos`}
        </p>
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
}: {
  disco: DiscoDaJornadaPropria
  lugar: number
  estado: EstadoNaJornada
}) {
  return (
    <li data-estado={estado}>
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
          <span className="block leading-snug font-semibold break-words group-hover:underline">
            {disco.titulo}
          </span>{' '}
          <span className="mt-0.5 block text-sm break-words text-tinta-suave">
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
