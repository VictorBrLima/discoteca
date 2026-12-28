import { useEffect, useRef, useState } from 'react'
import { ErroApi } from '../../api'
import { Capa } from '../../componentes/Capa'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { Esqueleto } from '../../componentes/Esqueleto'
import { IconeFechar, IconeSeta } from '../../componentes/icones'
import type { JornadaAComecar } from '../../conta/intencao'
import { anoDe } from '../../dominio/datas'
import type { DiscoDoArtista } from '../../dominio/discografia'
import { discosDoModo, totaisDosModos } from '../../dominio/jornada'
import { hojeLocal } from '../../dominio/registro'
import { contarDiscos, MODOS } from '../artista/textosDaJornada'
import type { useDiscografias } from '../artista/useDiscografia'
import type { ArtistaEscolhido } from './estado'

type Discografia = ReturnType<typeof useDiscografias>[number]

/**
 * A jornada de cada artista escolhido, uma embaixo da outra, com os discos na
 * ordem de lançamento, para salvar todas de uma vez.
 */
export function SuasJornadas({
  artistas,
  discografias,
  aoTirar,
  aoVoltar,
  aoSalvar,
}: {
  artistas: readonly ArtistaEscolhido[]
  /** Na mesma ordem dos artistas. */
  discografias: readonly Discografia[]
  aoTirar: (artista: ArtistaEscolhido) => void
  aoVoltar: () => void
  aoSalvar: (jornadas: JornadaAComecar[]) => Promise<void> | void
}) {
  const titulo = useRef<HTMLHeadingElement>(null)
  const [salvando, setSalvando] = useState(false)
  useEffect(() => titulo.current?.focus(), [])

  const lidas = artistas.map((artista, i) => ({
    artista,
    consulta: discografias[i],
    jornada: jornadaDe(discografias[i]?.data?.discos),
  }))
  const chegando = lidas.some(({ consulta }) => consulta.isPending)
  const prontas = lidas.flatMap(({ artista, jornada }) =>
    jornada
      ? [
          {
            artistaId: artista.mbid,
            nome: artista.nome,
            modo: jornada.modo,
            discos: jornada.todos,
          },
        ]
      : [],
  )

  const semDiscos = lidas.filter(({ jornada }) => !jornada)

  return (
    <main className="abertura abertura-jornadas">
      <header>
        <button type="button" onClick={aoVoltar} className="voltar">
          <IconeSeta className="size-5" />
          Voltar
        </button>
        <h1 ref={titulo} tabIndex={-1}>
          {artistas.length === 1 ? 'Sua jornada' : 'Suas jornadas'}
        </h1>
        <p>
          {artistas.length === 1
            ? 'Do primeiro disco ao último. Salve para acompanhar.'
            : 'Uma para cada artista, do primeiro disco ao último. Salve para acompanhar.'}
        </p>
      </header>
      <div className="jornadas">
        {lidas.map(({ artista, consulta, jornada }) => (
          <section key={artista.mbid} aria-labelledby={`j-${artista.mbid}`}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 id={`j-${artista.mbid}`} className="tipo-headline">
                  {artista.nome}
                </h2>
                <p role="status" className="mt-1.5 text-tinta-suave">
                  {consulta.isPending
                    ? 'Buscando os discos…'
                    : jornada && resumo(jornada.discos)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Tirar ${artista.nome}`}
                onClick={() => {
                  // Sem nenhum artista, a tela volta à escolha.
                  if (artistas.length === 1) aoVoltar()
                  aoTirar(artista)
                  titulo.current?.focus()
                }}
                className="-mt-2 -mr-3 grid size-11 flex-none place-items-center rounded-md text-tinta-suave hover:text-tinta"
              >
                <IconeFechar className="size-5" />
              </button>
            </div>
            <Discos consulta={consulta} discos={jornada?.discos} />
          </section>
        ))}
      </div>
      <footer>
        {/* Nada fica de fora em silêncio. */}
        {!chegando && prontas.length > 0 && semDiscos.length > 0 && (
          <p className="mb-3 tipo-pequeno text-tinta-suave">
            Sem os discos, fica de fora:{' '}
            {semDiscos.map(({ artista }) => artista.nome).join(', ')}.
          </p>
        )}
        <button
          type="button"
          disabled={chegando || salvando || prontas.length === 0}
          onClick={() => {
            const pedido = aoSalvar(prontas)
            if (!pedido) return
            setSalvando(true)
            void pedido.finally(() => setSalvando(false))
          }}
          className={`w-full ${BOTAO_PRIMARIO}`}
        >
          {chegando
            ? 'Buscando os discos…'
            : prontas.length > 1
              ? `Salvar ${prontas.length} jornadas`
              : 'Salvar jornada'}
        </button>
      </footer>
    </main>
  )
}

/** O modo é o primeiro com discos, como ao começar pela página do artista. */
function jornadaDe(todos: DiscoDoArtista[] | undefined) {
  if (!todos) return null
  const hoje = hojeLocal(new Date())
  const totais = totaisDosModos(todos, hoje)
  const modo = MODOS.find((m) => totais[m.modo] > 0)?.modo
  return modo ? { modo, todos, discos: discosDoModo(todos, modo, hoje) } : null
}

/** "9 discos, de 1993 a 2016" */
function resumo(discos: readonly DiscoDoArtista[]): string {
  const anos = discos.map((d) => anoDe(d.data)).filter((a) => a !== null)
  const [primeiro, ultimo] = [anos[0], anos.at(-1)]
  const total = contarDiscos(discos.length)
  if (primeiro === undefined) return total
  return primeiro === ultimo
    ? `${total}, de ${primeiro}`
    : `${total}, de ${primeiro} a ${ultimo}`
}

function Discos({
  consulta,
  discos,
}: {
  consulta: Discografia
  discos: readonly DiscoDoArtista[] | undefined
}) {
  if (consulta.isPending)
    return (
      <div aria-hidden="true" className="discos">
        {Array.from({ length: 4 }, (_, i) => (
          <Esqueleto key={i} className="size-26 flex-none rounded-[2px]" />
        ))}
      </div>
    )
  if (discos)
    return (
      <ol className="discos" aria-label="Discos, na ordem de lançamento">
        {discos.map((d) => (
          <li key={d.id}>
            <Capa titulo={d.titulo} releaseGroup={d.id} className="w-full" />
            <span className="titulo">{d.titulo}</span>
            <span className="ano">{anoDe(d.data)}</span>
          </li>
        ))}
      </ol>
    )
  if (!consulta.isError)
    return <p className="mt-3">A Discoteca não tem os discos deste artista.</p>
  return (
    <div className="mt-3">
      <p>
        {consulta.error instanceof ErroApi && consulta.error.tipo === 'sem-rede'
          ? 'Sem internet: conecte-se para ver os discos.'
          : 'Não deu para buscar os discos.'}
      </p>
      <button
        type="button"
        onClick={() => void consulta.refetch()}
        className={`mt-3 ${BOTAO_SECUNDARIO}`}
      >
        Tentar de novo
      </button>
    </div>
  )
}
