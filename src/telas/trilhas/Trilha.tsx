// A página de uma trilha de gênero (Fase 5, docs/fase-5.md): a faixa com o
// nome, o progresso e a linha das décadas; o disco da vez; os discos-chave
// por década, cada um com a linha de por que importa e a fonte; os tirados
// da trilha e as fontes no fim.

import { Fragment, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { Capa } from '../../componentes/Capa'
import {
  BOTAO_REGISTRAR,
  BOTAO_SECUNDARIO,
  LINK,
} from '../../componentes/estilos'
import { IconeRegistrar, IconeVisto } from '../../componentes/icones'
import { LinhaDeAtalhos } from '../../componentes/LinhaDeAtalhos'
import { idDaDecada, TITULO_DA_DECADA } from '../../componentes/tituloDaDecada'
import { MenuDeAcoes } from '../../componentes/MenuDeAcoes'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Escutar } from '../../componentes/Escutar'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { useEscutaAoEntrar } from '../../componentes/useEscutaAoEntrar'
import { SANGRA, SOME_NO_PE } from '../../componentes/pontaAPonta'
import { Sulcos } from '../../componentes/Sulcos'
import { useCelular } from '../../componentes/useCelular'
import { Voltar } from '../../componentes/Voltar'
import { useTrilhaLida, type TrilhaLida } from '../../dados/consultasDasTrilhas'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useExigirConta } from '../../conta/useVisitante'
import { useRegistro } from '../../dados/contextoBanco'
import { trilhaPeloId } from '../../dados/trilhas/catalogo'
import { anoDe } from '../../dominio/datas'
import type { EstadoNaJornada } from '../../dominio/jornada'
import { retratoDoDisco } from '../../dominio/registro'
import {
  discosEmOrdem,
  nomeDaDecada,
  resumoDaTrilha,
  type DiscoDaTrilha,
  type Trilha as TrilhaDeGenero,
} from '../../dominio/trilhas'
import { useTituloDaPagina } from '../../tituloDaPagina'

const PRIMARIO =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-primario px-4 font-semibold text-primario-tinta no-underline transition-colors hover:bg-primario-hover'
const TERCIARIO =
  'inline-flex min-h-11 items-center rounded-md px-3 font-semibold no-underline transition-colors hover:bg-superficie-elevada'

export function Trilha() {
  const { id = '' } = useParams()
  const trilha = trilhaPeloId(id)
  useTituloDaPagina(trilha ? `Trilha: ${trilha.nome}` : 'Trilha não encontrada')
  if (!trilha)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrado
          titulo="Trilha não encontrada"
          texto="A Discoteca não tem uma trilha neste endereço."
        />
      </div>
    )
  return <PaginaDaTrilha key={trilha.id} trilha={trilha} />
}

/** O que dizer do disco tocado e o Desfazer, numa ação só. */
function useAcoesDaTrilha(trilha: TrilhaDeGenero) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const exigirConta = useExigirConta()
  const falhou = () => avisar({ texto: 'Não deu para guardar. Tente de novo.' })
  const acoes = {
    comecar: () => {
      if (exigirConta('começar a trilha', { tipo: 'trilha' })) return
      void registro.comecarTrilha(trilha.id).catch(falhou)
    },
    parar: () =>
      void registro
        .pararTrilha(trilha.id)
        .then((desfazer) =>
          avisar({ texto: `Trilha ${trilha.nome} parada.`, desfazer }),
        )
        .catch(falhou),
    esconder: (disco: DiscoDaTrilha) => {
      if (
        exigirConta('ajustar a trilha', {
          tipo: 'tirar-da-trilha',
          albumId: disco.albumId,
        })
      )
        return
      void registro
        .esconderDaTrilha(trilha.id, disco.albumId)
        .then((desfazer) =>
          avisar({ texto: `${disco.titulo} saiu da trilha.`, desfazer }),
        )
        .catch(falhou)
    },
    restaurar: (disco: DiscoDaTrilha) =>
      void registro
        .restaurarNaTrilha(trilha.id, disco.albumId)
        .then(() => avisar({ texto: `${disco.titulo} voltou à trilha.` }))
        .catch(falhou),
  }

  useAoEntrar('trilha', () => acoes.comecar())
  useAoEntrar('tirar-da-trilha', ({ albumId }) => {
    const disco = trilha.discos.find((d) => d.albumId === albumId)
    if (disco) acoes.esconder(disco)
  })

  return acoes
}

function PaginaDaTrilha({ trilha }: { trilha: TrilhaDeGenero }) {
  const lida = useTrilhaLida(trilha)
  const acoes = useAcoesDaTrilha(trilha)
  const [aberta, setAberta] = useState<EscutaAberta>()
  useEscutaAoEntrar(setAberta)
  const registrar = (disco: DiscoDaTrilha) =>
    setAberta({
      modo: 'registrar',
      retrato: retratoDoDisco(
        { id: disco.albumId, titulo: disco.titulo, data: disco.data },
        disco.artista,
        disco.artistaId,
      ),
    })

  return (
    <>
      <CabecalhoDaTrilha
        trilha={trilha}
        lida={lida}
        aoComecar={acoes.comecar}
      />
      {lida && (
        <div className="conteudo pt-10 max-[760px]:pt-6">
          <div className="flex max-w-[64rem] flex-col gap-14 max-[760px]:gap-10">
            {lida.progresso.proximo ? (
              <DiscoDaVez
                disco={lida.progresso.proximo}
                aoRegistrar={registrar}
              />
            ) : lida.progresso.total === 0 ? (
              <p className="text-tinta-suave">
                Você tirou todos os discos da trilha. Restaure algum no fim da
                página para seguir.
              </p>
            ) : (
              <section aria-labelledby="trilha-completa">
                <h2 id="trilha-completa" className="tipo-headline">
                  Trilha completa
                </h2>
                <p className="mt-2 text-tinta-suave">
                  Você ouviu os {lida.progresso.total} discos da trilha{' '}
                  {trilha.nome}.
                </p>
              </section>
            )}
            {lida.progresso.decadas.map((d) => (
              <section key={d.decada} aria-labelledby={idDaDecada(d.decada)}>
                <div className="mb-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b border-linha pb-3">
                  <h2
                    id={idDaDecada(d.decada)}
                    tabIndex={-1}
                    className={TITULO_DA_DECADA}
                  >
                    {nomeDaDecada(d.decada)}
                  </h2>
                  <p className="text-tinta-suave tabular-nums">
                    {d.ouvidos} de {d.discos.length}{' '}
                    {d.discos.length === 1 ? 'ouvido' : 'ouvidos'}
                  </p>
                </div>
                <ol>
                  {d.discos.map((disco) => (
                    <DiscoNaTrilha
                      daVez={disco === lida.progresso.proximo}
                      key={disco.albumId}
                      disco={disco}
                      ouvido={lida.progresso.ouvidosIds.has(disco.albumId)}
                      aoRegistrar={() => registrar(disco)}
                      aoTirar={() => {
                        // A linha some: o foco vai ao título da década ou, se ela
                        // sumir junto, ao título da trilha.
                        document
                          .getElementById(
                            d.discos.length > 1
                              ? idDaDecada(d.decada)
                              : 'trilha-titulo',
                          )
                          ?.focus()
                        acoes.esconder(disco)
                      }}
                    />
                  ))}
                </ol>
              </section>
            ))}
            {lida.progresso.escondidos.length > 0 && (
              <Tirados lida={lida} aoRestaurar={acoes.restaurar} />
            )}
            <section aria-labelledby="trilha-fontes">
              <h2 id="trilha-fontes" className="tipo-titulo">
                De onde vêm as escolhas
              </h2>
              <p className="mt-1 max-w-[68ch] text-tinta-suave">
                Cada disco diz a sua fonte. A trilha foi montada a partir de:
              </p>
              <ul className="mt-3 flex flex-col gap-2">
                {trilha.fontes.map((f) => (
                  <li key={f.url}>
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noreferrer"
                      className={LINK}
                    >
                      {f.nome}
                    </a>
                  </li>
                ))}
              </ul>
              <SaidosPorCorrecao trilha={trilha} corrigida={lida.trilha} />
              {lida.guardada && (
                <button
                  type="button"
                  onClick={acoes.parar}
                  className={`mt-8 ${BOTAO_SECUNDARIO}`}
                >
                  Parar a trilha
                </button>
              )}
            </section>
          </div>
        </div>
      )}
      {aberta && (
        <RegistrarEscuta
          aberto={aberta}
          aoFechar={() => setAberta(undefined)}
        />
      )}
    </>
  )
}

/** Os discos que a comunidade tirou da trilha (decisão 0063). */
function SaidosPorCorrecao({
  trilha,
  corrigida,
}: {
  trilha: TrilhaDeGenero
  corrigida: TrilhaDeGenero
}) {
  const ficaram = new Set(corrigida.discos.map((d) => d.albumId))
  const sairam = trilha.discos.filter((d) => !ficaram.has(d.albumId))
  if (sairam.length === 0) return null
  return (
    <p className="mt-4 max-w-[68ch] text-tinta-suave">
      Fora da trilha por correção da comunidade:{' '}
      {sairam.map((d, i) => (
        <Fragment key={d.albumId}>
          {i > 0 && ', '}
          <Link to={`/album/${d.albumId}`} className={LINK}>
            {d.titulo}
          </Link>
        </Fragment>
      ))}
      .
    </p>
  )
}

function CabecalhoDaTrilha({
  trilha,
  lida,
  aoComecar,
}: {
  trilha: TrilhaDeGenero
  lida: TrilhaLida | undefined
  aoComecar: () => void
}) {
  const celular = useCelular()
  const estados: EstadoNaJornada[] = lida
    ? lida.progresso.decadas.flatMap((d) =>
        d.discos.map((disco) =>
          lida.progresso.ouvidosIds.has(disco.albumId)
            ? 'ouvido'
            : disco === lida.progresso.proximo
              ? 'atual'
              : 'falta',
        ),
      )
    : []
  const progresso = lida
    ? `${lida.progresso.ouvidos} de ${lida.progresso.total} ouvidos`
    : ''
  // Como na jornada do artista (decisões 0041 e 0044).
  const completa =
    !!lida?.guardada &&
    lida.progresso.total > 0 &&
    lida.progresso.proximo === null
  return (
    <section
      aria-labelledby="trilha-titulo"
      className={completa ? 'faixa-completa' : 'faixa'}
    >
      <div className="conteudo grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-12 gap-y-4 pt-4 pb-2 max-[760px]:grid-cols-[minmax(0,1fr)] max-[760px]:pt-0">
        <div className="col-span-full max-[760px]:z-10 max-[760px]:col-start-1 max-[760px]:row-start-1 max-[760px]:self-start max-[760px]:pt-4">
          <Voltar sobreACapa />
        </div>
        {celular && <MosaicoNoAlto trilha={lida?.trilha ?? trilha} />}
        <div className="min-w-0 max-[760px]:-mt-8 max-[760px]:text-center max-[760px]:z-10">
          <h1
            id="trilha-titulo"
            tabIndex={-1}
            className="tipo-display break-words outline-none"
          >
            {trilha.nome}
          </h1>
          <p className="mt-3 max-w-[60ch] max-[760px]:mx-auto">
            {trilha.descricao}
          </p>
          {/* No celular, o progresso toma o lugar do resumo. */}
          {celular && lida?.guardada ? (
            <p className="mt-2 font-semibold tabular-nums">
              {completa ? `Trilha completa · ${progresso}` : progresso}
            </p>
          ) : (
            <p className="mt-1 text-tinta-suave max-[760px]:mt-2">
              {resumoDaTrilha(lida?.trilha ?? trilha)}
            </p>
          )}
        </div>
        {lida && celular && !lida.guardada && (
          <button type="button" onClick={aoComecar} className={PRIMARIO}>
            Começar a trilha
          </button>
        )}
        {lida && !celular && (
          <div className="flex items-center gap-4">
            <Sulcos discos={estados} tamanho={88} />
            <div>
              <p className="font-semibold tabular-nums">{progresso}</p>
              {lida.guardada ? (
                <p className="text-sm text-tinta-suave">
                  {completa ? 'Trilha completa' : 'Trilha começada'}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={aoComecar}
                  className={`mt-2 ${PRIMARIO}`}
                >
                  Começar a trilha
                </button>
              )}
            </div>
          </div>
        )}
        {lida && (
          <LinhaDeAtalhos
            rotulo="Décadas da trilha"
            atalhos={lida.progresso.decadas.map((d) => ({
              id: idDaDecada(d.decada),
              nome: nomeDaDecada(d.decada),
              resumo: `${d.ouvidos} de ${d.discos.length}`,
              completa: d.ouvidos === d.discos.length,
            }))}
            contornoForte={completa}
            className="col-span-full mt-2"
          />
        )}
      </div>
    </section>
  )
}

const NO_MOSAICO = 8

/** Oito capas da trilha, de ponta a ponta; uma trilha curta as repete. */
function MosaicoNoAlto({ trilha }: { trilha: TrilhaDeGenero }) {
  const discos = discosEmOrdem(trilha)
  if (discos.length === 0) return null
  return (
    <div
      aria-hidden="true"
      className={`col-start-1 row-start-1 grid grid-cols-4 ${SANGRA} ${SOME_NO_PE}`}
    >
      {Array.from({ length: NO_MOSAICO }, (_, i) => {
        const { albumId, titulo } = discos[i % discos.length]
        return (
          <Capa
            key={i}
            titulo={titulo}
            releaseGroup={albumId}
            className="w-full rounded-none"
          />
        )
      })}
    </div>
  )
}

function metaDoDisco(disco: DiscoDaTrilha): string {
  return [anoDe(disco.data), disco.subgenero].filter(Boolean).join(' · ')
}

/** Por que o disco está na trilha, e de onde veio a escolha. */
function PorqueEFonte({
  disco,
  className,
}: {
  disco: DiscoDaTrilha
  className: string
}) {
  return (
    <div className={`max-w-[60ch] ${className}`}>
      <p>{disco.porque}</p>
      <p className="mt-1 text-sm text-tinta-suave">Fonte: {disco.fonte}</p>
    </div>
  )
}

function DiscoDaVez({
  disco,
  aoRegistrar,
}: {
  disco: DiscoDaTrilha
  aoRegistrar: (disco: DiscoDaTrilha) => void
}) {
  return (
    <section
      aria-label="Disco da vez"
      className="grid grid-cols-[200px_minmax(0,1fr)] gap-x-7 gap-y-5 rounded-md border-2 border-sulco-atual bg-superficie p-6 max-[760px]:grid-cols-[120px_minmax(0,1fr)] max-[760px]:gap-4 max-[760px]:rounded-none max-[760px]:border-0 max-[760px]:bg-transparent max-[760px]:p-0 max-[340px]:grid-cols-[96px_minmax(0,1fr)]"
    >
      <Capa
        key={disco.albumId}
        titulo={disco.titulo}
        releaseGroup={disco.albumId}
        className="row-span-2 w-full max-[760px]:row-span-1"
      />
      <div className="min-w-0 self-end max-[760px]:self-center">
        <h2 className="cartaz-em-duas-linhas tipo-headline break-words">
          {disco.titulo}
        </h2>
        <p className="mt-2 font-semibold">{disco.artista}</p>
        <p className="mt-1 text-tinta-suave tabular-nums">
          {metaDoDisco(disco)}
        </p>
        <PorqueEFonte disco={disco} className="mt-3 max-[760px]:hidden" />
      </div>
      <div className="flex flex-col gap-4 max-[760px]:col-span-full">
        <div className="flex flex-wrap items-start gap-3">
          <Escutar
            disco={{
              id: disco.albumId,
              titulo: disco.titulo,
              data: disco.data,
            }}
          />
          <button
            type="button"
            onClick={() => aoRegistrar(disco)}
            className={`${BOTAO_REGISTRAR} max-[760px]:min-h-12 max-[760px]:w-full max-[760px]:justify-center`}
          >
            <IconeRegistrar />
            Registrar escuta
          </button>
          <PorqueEFonte
            disco={disco}
            className="mt-1 w-full min-[760px]:hidden"
          />
          <Link
            to={`/artista/${disco.artistaId}/jornada`}
            className={`${TERCIARIO} max-[760px]:-ml-3`}
          >
            Aprofundar em {disco.artista}
          </Link>
        </div>
      </div>
    </section>
  )
}

/** O título, que leva ao álbum. */
function TituloDoDisco({ disco }: { disco: DiscoDaTrilha }) {
  return (
    <Link
      to={`/album/${disco.albumId}`}
      className="line-clamp-2 min-h-6 underline decoration-tinta-suave decoration-1 underline-offset-4 hover:text-destaque hover:decoration-destaque"
    >
      {disco.titulo}
    </Link>
  )
}

function DiscoNaTrilha({
  disco,
  daVez,
  ouvido,
  aoRegistrar,
  aoTirar,
}: {
  disco: DiscoDaTrilha
  /** Já está inteiro no alto: aqui fica só o lugar dele na ordem. */
  daVez: boolean
  ouvido: boolean
  aoRegistrar: () => void
  aoTirar: () => void
}) {
  if (daVez)
    return (
      <li className="flex items-center justify-between gap-4 border-b border-linha py-3">
        <div className="min-w-0">
          <h3 className="tipo-titulo break-words">
            <TituloDoDisco disco={disco} />
          </h3>
          <p className="mt-0.5 text-tinta-suave tabular-nums">
            <span className="font-semibold text-tinta">Disco da vez</span> ·{' '}
            {anoDe(disco.data)}
          </p>
        </div>
        <MenuDeAcoes
          titulo={disco.titulo}
          acoes={[{ nome: 'Tirar da trilha', escolher: aoTirar }]}
        />
      </li>
    )
  return (
    <li className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-5 gap-y-3 border-b border-linha py-5 max-[480px]:grid-cols-[64px_minmax(0,1fr)] max-[480px]:gap-x-4">
      <Capa
        titulo={disco.titulo}
        releaseGroup={disco.albumId}
        className="w-full"
      />
      <div className="min-w-0">
        <h3 className="tipo-titulo break-words">
          <TituloDoDisco disco={disco} />
        </h3>
        <p className="-mx-1 mt-0.5 line-clamp-2 px-1">
          <Link
            to={`/artista/${disco.artistaId}`}
            className="py-[3px] hover:text-destaque"
          >
            {disco.artista}
          </Link>
          <span className="text-tinta-suave tabular-nums">
            {' '}
            · {metaDoDisco(disco)}
          </span>
        </p>
        <p className="mt-2 max-w-[64ch]">{disco.porque}</p>
        <p className="mt-1 text-sm text-tinta-suave">Fonte: {disco.fonte}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {ouvido ? (
            <span className="inline-flex min-h-11 items-center gap-2 px-1 font-semibold">
              <IconeVisto className="size-[18px]" />
              Ouvido
            </span>
          ) : (
            <button
              type="button"
              onClick={aoRegistrar}
              aria-label={`Registrar escuta, ${disco.titulo}`}
              className={BOTAO_REGISTRAR}
            >
              <IconeRegistrar />
              Registrar escuta
            </button>
          )}
          <MenuDeAcoes
            titulo={disco.titulo}
            acoes={[
              {
                nome: `Aprofundar em ${disco.artista}`,
                para: `/artista/${disco.artistaId}/jornada`,
              },
              { nome: 'Tirar da trilha', escolher: aoTirar },
            ]}
          />
        </div>
      </div>
    </li>
  )
}

function Tirados({
  lida,
  aoRestaurar,
}: {
  lida: TrilhaLida
  aoRestaurar: (disco: DiscoDaTrilha) => void
}) {
  const titulo = useRef<HTMLHeadingElement>(null)
  const { escondidos } = lida.progresso
  return (
    <section aria-labelledby="trilha-tirados">
      <h2
        id="trilha-tirados"
        ref={titulo}
        tabIndex={-1}
        className="tipo-titulo outline-none"
      >
        Tirados da trilha
      </h2>
      <p className="mt-1 text-tinta-suave">
        Não contam no progresso. Restaure para trazer de volta.
      </p>
      <ul className="mt-3 border-t border-linha">
        {escondidos.map((disco) => (
          <li
            key={disco.albumId}
            className="flex items-center justify-between gap-4 border-b border-linha py-2"
          >
            <span className="line-clamp-2 min-w-0 break-words">
              {disco.artista} — {disco.titulo}{' '}
              <span className="text-tinta-suave">({anoDe(disco.data)})</span>
            </span>
            <button
              type="button"
              aria-label={`Restaurar ${disco.titulo}`}
              onClick={() => {
                // O item some: o foco fica no título da seção ou, se ela
                // sumir junto, no título da trilha.
                if (escondidos.length > 1) titulo.current?.focus()
                else document.getElementById('trilha-titulo')?.focus()
                aoRestaurar(disco)
              }}
              className={BOTAO_SECUNDARIO}
            >
              Restaurar
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
