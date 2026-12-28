// Buscar (decisões 0093 e 0098): a busca e as portas do catálogo. No celular, o
// campo fica preso no alto da página; no computador, ele já está no topo do
// app. Embaixo, as trilhas que a pessoa ainda não começou; as dela ficam na
// Biblioteca.

import { useId } from 'react'
import { Link } from 'react-router'
import { BuscaDaPagina } from '../../componentes/busca/Busca'
import { Capa } from '../../componentes/Capa'
import { useCelular } from '../../componentes/useCelular'
import {
  useTrilhasLidas,
  type TrilhaLida,
} from '../../dados/consultasDasTrilhas'
import {
  GRUPOS_DAS_TRILHAS,
  TRILHAS,
  trilhaPeloId,
} from '../../dados/trilhas/catalogo'
import { discosEmOrdem } from '../../dominio/trilhas'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { ARTISTAS_PARA_COMECAR } from '../artistasParaComecar'
import { AvisosNovos } from '../comunidade/AvisosNovos'
import { useServicoDaComunidade } from '../comunidade/useComunidade'
import { TITULO_DO_EM_ALTA } from '../novidades/emAlta'
import { TrilhaEmPe } from '../trilhas/CartaoDaTrilha'
import { NesteDia } from './NesteDia'
import { Decadas, Generos, ID_DAS_DECADAS, ID_DOS_GENEROS } from './Secoes'

/** A capa de cada porta, só de enfeite: a trilha e o lugar do disco nela. */
const CAPAS = {
  novidades: ['pop', 5],
  emAlta: ['hip-hop', 2],
  generos: ['samba', 3],
  decadas: ['rock-classico', 1],
} as const

export function Buscar() {
  useTituloDaPagina('Buscar')
  const lidas = useTrilhasLidas(TRILHAS)
  const comunidade = useServicoDaComunidade()
  const celular = useCelular()
  return (
    <div>
      <h1 tabIndex={-1} className="tipo-display outline-none">
        Buscar
      </h1>
      {celular ? (
        // Aberta, a busca cobre a tela toda, com a barra.
        <div className="sticky top-(--topo) z-10 -mx-4 mt-2 min-h-18 bg-fundo px-4 py-3 transition-[top] duration-200 has-[[data-busca-aberta]]:z-60 motion-reduce:transition-none">
          <BuscaDaPagina paraComecar={ARTISTAS_PARA_COMECAR} />
        </div>
      ) : (
        <p className="mt-3 mb-8 max-w-[60ch] text-tinta-suave">
          Procure pelo nome no campo do alto ou comece por uma trilha, um
          gênero, uma década ou o que acabou de sair.
        </p>
      )}

      <ul className="mt-1 grid grid-cols-4 gap-4 max-[760px]:grid-cols-2 max-[760px]:gap-2.5">
        <Porta nome="Novidades" para="/novidades" capa={CAPAS.novidades} />
        <Porta
          nome="Em alta"
          para={`/novidades#${TITULO_DO_EM_ALTA}`}
          capa={CAPAS.emAlta}
        />
        <Porta nome="Gêneros" secao={ID_DOS_GENEROS} capa={CAPAS.generos} />
        <Porta nome="Décadas" secao={ID_DAS_DECADAS} capa={CAPAS.decadas} />
        {comunidade !== null && (
          <li className="relative col-span-full flex min-h-14 items-center justify-between gap-3 rounded-md bg-superficie-elevada px-3">
            <Link
              to="/comunidade"
              className="tipo-titulo no-underline after:absolute after:inset-0 after:rounded-md"
            >
              Comunidade
            </Link>
            <AvisosNovos />
          </li>
        )}
      </ul>

      <section
        aria-labelledby="explorar-trilhas"
        className="mt-12 max-[760px]:mt-10"
      >
        <h2 id="explorar-trilhas" className="tipo-headline">
          Trilhas de gênero
        </h2>
        <p className="mt-1.5 text-tinta-suave">
          A história de um gênero em discos-chave, na ordem de lançamento.
        </p>
        {lidas &&
          GRUPOS_DAS_TRILHAS.map(({ nome, trilhas }) => (
            <Grupo
              key={nome}
              nome={nome}
              lidas={lidas.filter(
                (l) =>
                  l.guardada === null &&
                  trilhas.some((t) => t.id === l.trilha.id),
              )}
            />
          ))}
      </section>

      <NesteDia />
      <Generos />
      <Decadas />
    </div>
  )
}

function Grupo({
  nome,
  lidas,
}: {
  nome: string
  lidas: readonly TrilhaLida[]
}) {
  const id = useId()
  if (lidas.length === 0) return null
  return (
    <section aria-labelledby={id} className="mt-7">
      <h3 id={id} className="mb-3 tipo-titulo">
        {nome}
      </h3>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-7 max-[760px]:grid-cols-2 max-[760px]:gap-x-3.5 max-[760px]:gap-y-5">
        {lidas.map((lida) => (
          <li key={lida.trilha.id} className="min-w-0">
            <TrilhaEmPe lida={lida} />
          </li>
        ))}
      </ul>
    </section>
  )
}

const PORTA =
  'relative flex h-21 w-full items-start overflow-hidden rounded-md bg-superficie-elevada p-3 text-left no-underline'

/** Leva a outra tela (`para`) ou a uma seção desta (`secao`). */
function Porta({
  nome,
  capa: [idDaTrilha, lugar],
  ...destino
}: {
  nome: string
  capa: readonly [trilha: string, lugar: number]
} & ({ para: string } | { secao: string })) {
  const trilha = trilhaPeloId(idDaTrilha)
  const disco = trilha && discosEmOrdem(trilha)[lugar]
  const conteudo = (
    <>
      <span className="relative z-1 tipo-titulo leading-tight!">{nome}</span>
      {disco && (
        <span
          aria-hidden="true"
          className="absolute -right-3 -bottom-3.5 size-17 rotate-[18deg] shadow-aviso max-[340px]:size-13"
        >
          <Capa
            titulo={disco.titulo}
            releaseGroup={disco.albumId}
            className="size-full"
          />
        </span>
      )}
    </>
  )
  return (
    <li>
      {'para' in destino ? (
        <Link to={destino.para} className={PORTA}>
          {conteudo}
        </Link>
      ) : (
        <button
          type="button"
          // Só o foco muda: o endereço e o Voltar ficam como estavam.
          onClick={() => irParaASecao(destino.secao)}
          className={PORTA}
        >
          {conteudo}
        </button>
      )}
    </li>
  )
}

function irParaASecao(id: string) {
  const titulo = document.getElementById(id)
  titulo?.scrollIntoView({ block: 'start' })
  titulo?.focus({ preventScroll: true })
}
