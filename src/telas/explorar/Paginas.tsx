// As páginas de gênero e de década (decisão 0067): os discos mais
// conhecidos, na ordem de lançamento, com o que a pessoa já registrou.

import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { Esqueleto } from '../../componentes/Esqueleto'
import { LinhaDeAtalhos } from '../../componentes/LinhaDeAtalhos'
import { idDaDecada, TITULO_DA_DECADA } from '../../componentes/tituloDaDecada'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useTrilhaLida } from '../../dados/consultasDasTrilhas'
import { EXPLORAR, generoPeloId, trilhaDoGenero } from '../../dados/explorar'
import {
  emTrechos,
  generosNaPagina,
  type DiscoDoExplorar,
} from '../../dominio/explorar'
import { nomeDoGenero } from '../../dominio/generos'
import { nomeDoMes } from '../../dominio/datas'
import { contar } from '../../dominio/numeros'
import { retratoDoDisco } from '../../dominio/registro'
import { decadaNaFrase, nomeDaDecada, type Trilha } from '../../dominio/trilhas'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { useExplorarAcima } from '../acima'
import { Discos } from '../biblioteca/Discos'
import { CartaoDaTrilha } from '../trilhas/CartaoDaTrilha'
import { Etiqueta, EtiquetaDoGenero, Etiquetas } from './Etiquetas'

const comMaiuscula = (texto: string) =>
  texto[0].toLocaleUpperCase('pt-BR') + texto.slice(1)

export function PaginaDoGenero() {
  const { id = '' } = useParams()
  const acima = useExplorarAcima()
  const genero = generoPeloId(id)
  const nome = genero && nomeDoGenero(genero.nome)
  useTituloDaPagina(nome ? comMaiuscula(nome) : 'Gênero não encontrado')
  if (!nome)
    return (
      <NaoEncontrado
        titulo="Gênero não encontrado"
        texto="A Discoteca não tem uma página para este gênero."
        volta={acima}
      />
    )
  const trilha = trilhaDoGenero(id)
  return (
    <Pagina
      key={id}
      arquivo={`genero-${id}`}
      titulo={comMaiuscula(nome)}
      deQue={`de ${nome}`}
    >
      {(discos) => {
        const vizinhos = generosNaPagina(discos, id)
        return (
          <>
            {/* Dezenas de telas no celular: o atalho vem antes de tudo. */}
            <AtalhosDosTrechos
              rotulo="Décadas do gênero"
              discos={discos}
              por="decada"
            />
            {trilha && <TrilhaDoGenero trilha={trilha} />}
            {vizinhos.length > 0 && (
              <section aria-labelledby="generos-proximos">
                <h2 id="generos-proximos" className="mb-3 tipo-titulo">
                  Gêneros próximos
                </h2>
                <Etiquetas rotulo="Gêneros próximos">
                  {vizinhos.map((g) => (
                    <EtiquetaDoGenero key={g.id} id={g.id} />
                  ))}
                </Etiquetas>
              </section>
            )}
            <Trechos discos={discos} por="decada" />
          </>
        )
      }}
    </Pagina>
  )
}

export function PaginaDaDecada() {
  const { ano = '' } = useParams()
  const acima = useExplorarAcima()
  const lugar = EXPLORAR.decadas.findIndex((d) => String(d) === ano)
  const decada = EXPLORAR.decadas[lugar]
  useTituloDaPagina(decada ? nomeDaDecada(decada) : 'Década não encontrada')
  if (!decada)
    return (
      <NaoEncontrado
        titulo="Década não encontrada"
        texto="A Discoteca não tem uma página para esta década."
        volta={acima}
      />
    )
  const vizinhas = [
    EXPLORAR.decadas[lugar - 1],
    EXPLORAR.decadas[lugar + 1],
  ].filter((d) => d !== undefined)
  return (
    <Pagina
      key={ano}
      arquivo={`decada-${ano}`}
      titulo={nomeDaDecada(decada)}
      deQue={`dos ${decadaNaFrase(decada)}`}
    >
      {(discos) => (
        <>
          <DiscosDaDecada discos={discos} />
          <nav aria-label="Outras décadas">
            <Etiquetas rotulo="Outras décadas">
              {vizinhas.map((d) => (
                <Etiqueta
                  key={d}
                  para={`/decada/${d}`}
                  nome={nomeDaDecada(d)}
                />
              ))}
            </Etiquetas>
          </nav>
        </>
      )}
    </Pagina>
  )
}

function Pagina({
  arquivo,
  titulo,
  deQue,
  children,
}: {
  arquivo: string
  titulo: string
  /** "de rock progressivo", "dos anos 70". */
  deQue: string
  children: (discos: DiscoDoExplorar[]) => ReactNode
}) {
  const { indice } = useFontesDaBusca()
  const acima = useExplorarAcima()
  const consulta = useQuery({
    queryKey: ['explorar', arquivo],
    queryFn: ({ signal }) => indice.paginaDoExplorar(arquivo, { signal }),
    staleTime: Infinity,
    retry: false,
  })
  const [ano, mes] = EXPLORAR.versao.split('-')
  return (
    <div>
      <Voltar acima={acima} />
      <h1
        id="pagina-titulo"
        tabIndex={-1}
        className="mt-6 tipo-display break-words outline-none"
      >
        {titulo}
      </h1>
      <p className="mt-3 max-w-[60ch] text-tinta-suave">
        Os discos originais mais conhecidos {deQue}, na ordem em que saíram.
      </p>
      <div className="mt-10 flex flex-col gap-12 max-[760px]:mt-8">
        {consulta.data ? (
          <>
            {children(consulta.data)}
            <p className="max-w-[60ch] text-sm text-tinta-suave">
              Escolhidos entre os mais ouvidos e os que tiveram mais edições, em{' '}
              {nomeDoMes(`${ano}-${mes}`)} de {ano}.
            </p>
          </>
        ) : consulta.error ? (
          <AvisoErro
            erro={
              consulta.error instanceof ErroApi
                ? consulta.error
                : new ErroApi('fora', 'Discoteca')
            }
            temDado={false}
            aoTentarDeNovo={() => void consulta.refetch()}
          />
        ) : (
          <Espera />
        )}
      </div>
    </div>
  )
}

function Espera() {
  return (
    <div>
      <p role="status" className="sr-only">
        Carregando os discos…
      </p>
      <ul
        aria-hidden="true"
        className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-6 gap-y-8 max-[760px]:grid-cols-2 max-[760px]:gap-x-4"
      >
        {Array.from({ length: 12 }, (_, i) => (
          <li key={i}>
            <Esqueleto className="aspect-square" />
            <Esqueleto className="mt-3 h-4 w-3/4" />
            <Esqueleto className="mt-2 h-3.5 w-1/2" />
          </li>
        ))}
      </ul>
    </div>
  )
}

function TrilhaDoGenero({ trilha }: { trilha: Trilha }) {
  const lida = useTrilhaLida(trilha)
  if (!lida) return null
  return (
    <section aria-labelledby="trilha-do-genero" className="max-w-[40rem]">
      <h2 id="trilha-do-genero" className="mb-3 tipo-titulo">
        Quer um caminho pronto?
      </h2>
      <CartaoDaTrilha lida={lida} />
    </section>
  )
}

/** Os discos da década, com os gêneros dela como filtro. */
function DiscosDaDecada({ discos }: { discos: DiscoDoExplorar[] }) {
  const [parametros, mudarParametros] = useSearchParams()
  const generos = generosNaPagina(discos)
  const pedido = parametros.get('genero')
  const atual = generos.find((g) => g.id === pedido)?.id
  const mudar = (genero?: string) =>
    mudarParametros(genero ? { genero } : {}, { replace: true })
  const mostrados = atual
    ? discos.filter((d) => d.generos.includes(atual))
    : discos
  return (
    <>
      <div role="group" aria-label="Gênero" className={LINHA_DE_CHIPS}>
        <Chip
          nome="Todos"
          quantos={discos.length}
          marcado={!atual}
          aoTocar={() => mudar()}
        />
        {generos.map((g) => (
          <Chip
            key={g.id}
            nome={comMaiuscula(nomeDoGenero(generoPeloId(g.id)?.nome ?? g.id))}
            quantos={g.discos}
            marcado={g.id === atual}
            aoTocar={() => mudar(g.id)}
          />
        ))}
      </div>
      <AtalhosDosTrechos rotulo="Anos da década" discos={mostrados} por="ano" />
      <Trechos discos={mostrados} por="ano" />
    </>
  )
}

type Divisao = 'decada' | 'ano'

const nomeDoTrecho = (inicio: number, por: Divisao) =>
  por === 'decada' ? nomeDaDecada(inicio) : String(inicio)
const idDoTrecho = (inicio: number, por: Divisao) =>
  por === 'decada' ? idDaDecada(inicio) : `ano-${inicio}`

/** Um atalho para cada trecho; com um trecho só, nenhum. */
function AtalhosDosTrechos({
  rotulo,
  discos,
  por,
}: {
  rotulo: string
  discos: DiscoDoExplorar[]
  por: Divisao
}) {
  const trechos = emTrechos(discos, por)
  if (trechos.length < 2) return null
  return (
    <LinhaDeAtalhos
      rotulo={rotulo}
      atalhos={trechos.map(({ inicio, discos: doTrecho }) => ({
        id: idDoTrecho(inicio, por),
        nome: nomeDoTrecho(inicio, por),
        resumo: contar(doTrecho.length, 'disco', 'discos'),
      }))}
      className="-my-2"
    />
  )
}

function Trechos({ discos, por }: { discos: DiscoDoExplorar[]; por: Divisao }) {
  const registro = useRegistroDosDiscos(discos.map((d) => d.id))
  return emTrechos(discos, por).map(({ inicio, discos: doTrecho }) => {
    const nome = nomeDoTrecho(inicio, por)
    const id = idDoTrecho(inicio, por)
    return (
      <section key={inicio} aria-labelledby={id}>
        <h2
          id={id}
          tabIndex={-1}
          className={`mb-5 border-b border-linha pb-3 ${TITULO_DA_DECADA}`}
        >
          {nome}
        </h2>
        <Discos
          visao="grade"
          rotulo={`Discos de ${nome}`}
          discos={doTrecho.map((d) => {
            const doDisco = registro?.get(d.id)
            return {
              retrato: retratoDoDisco(d, d.artista, d.artistaId),
              situacao: doDisco?.situacao,
              favorito: doDisco?.favorito ?? false,
              nota: doDisco?.nota,
              ultimaEscuta: doDisco?.escutas[0],
            }
          })}
        />
      </section>
    )
  })
}
