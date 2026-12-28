// A tela de uma lista (história 78; decisões 0025, 0065 e 0090): as faixas ou
// os discos, na ordem da pessoa, e o painel de adicionar, que já vem aberto
// numa lista nova.

import { useState, type ReactNode } from 'react'
import { useLocation, useNavigationType, useParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_PRIMARIO } from '../../componentes/estilos'
import { IconeFechar, IconeMais } from '../../componentes/icones'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { useFocoAoFechar } from '../../componentes/useFocoAoFechar'
import { Voltar } from '../../componentes/Voltar'
import type { ItemDeLista, Lista as ListaGuardada } from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { useRegistro } from '../../dados/contextoBanco'
import {
  avisoDeCopia,
  contarAsFaixas,
  contarOsDiscos,
  discosDaLista,
  itensEmOrdem,
  textoParaCopiar,
} from '../../dominio/colecoes'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BotaoCopiar } from './BotaoCopiar'
import { BotoesDaListaNoSpotify } from './ListaNoSpotify'
import { AcoesDaLista } from './AcoesDaLista'
import { AdicionarDiscos } from './adicionar/AdicionarDiscos'
import { AdicionarMusicas } from './adicionar/AdicionarMusicas'
import { PainelDeAdicionar } from './adicionar/PainelDeAdicionar'
import { DiscosDaLista } from './DiscosDaLista'
import { LinhaDaColecao } from './LinhaDaColecao'
import { MosaicoDaLista } from './MosaicoDaLista'
import { MudarDeLugar } from './MudarDeLugar'
import { useFocoNaVizinha } from './useFocoNaVizinha'
import { usePuxarLinha } from './usePuxarLinha'
import { Vazio } from '../../componentes/Vazio'

const LISTAS = { para: '/listas', nome: 'Listas' }
const ID_DO_TITULO = 'lista-titulo'

export function Lista() {
  const { id = '' } = useParams()
  // A key fecha o campo de renomear quando só a lista muda.
  return <TelaDaLista key={id} id={id} />
}

function TelaDaLista({ id }: { id: string }) {
  const colecoes = useListasDoUsuario()
  const deDiscos = colecoes?.deDiscos.find((l) => l.id === id)
  const lista = deDiscos ?? colecoes?.listas.find((l) => l.id === id)
  // Entre apagar e trocar de tela, a lista já não existe: não é um erro.
  const [apagando, setApagando] = useState(false)
  const sumiu = colecoes !== undefined && !lista && !apagando
  useTituloDaPagina(sumiu ? 'Lista não encontrada' : lista?.nome)
  // Só na chegada: voltar a ela, ou recarregar, não abre o painel de novo.
  const estado = useLocation().state as { adicionar?: boolean } | null
  const chegando = useNavigationType() !== 'POP'
  const [adicionando, setAdicionando] = useState(
    chegando && estado?.adicionar === true,
  )
  const botao = useFocoAoFechar(adicionando)

  if (sumiu)
    return (
      <NaoEncontrado
        titulo="Lista não encontrada"
        texto="Ela pode ter sido apagada, ou o endereço está incompleto."
        volta={LISTAS}
      />
    )

  const itens = itensEmOrdem(
    (colecoes?.itens ?? []).filter((i) => i.listaId === id),
  )
  const oQue = deDiscos ? 'discos' : 'músicas'
  // Aberto, quem fecha é o Pronto do painel: um botão primário por vez.
  const adicionar = !adicionando && (
    <button
      ref={botao}
      type="button"
      onClick={() => setAdicionando(true)}
      className={BOTAO_PRIMARIO}
    >
      <IconeMais className="size-[18px]" />
      Adicionar {oQue}
    </button>
  )

  return (
    <section
      aria-labelledby={ID_DO_TITULO}
      className={adicionando ? 'max-w-[72rem]' : 'max-w-[48rem]'}
    >
      <Voltar acima={LISTAS} />
      <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-8 gap-y-5 max-[760px]:items-center max-[760px]:gap-x-4">
        {lista && (
          <MosaicoDaLista
            discos={discosDaLista(lista, itens)}
            deDiscos={deDiscos !== undefined}
            className="w-40 max-[760px]:w-26"
          />
        )}
        <div className="col-start-2 min-w-0">
          <h1
            id={ID_DO_TITULO}
            tabIndex={-1}
            // Um nome longo ocupa várias linhas: os acentos pedem mais espaço.
            className="tipo-display-compacto leading-none! break-words outline-none"
          >
            {lista?.nome ?? <span className="sr-only">Lista</span>}
          </h1>
          {lista && (
            <p className="mt-3 text-tinta-suave max-[760px]:mt-2">
              {deDiscos
                ? contarOsDiscos(deDiscos.discos.length)
                : contarAsFaixas(itens.length)}
            </p>
          )}
        </div>
      </div>
      {lista && (
        <div className={adicionando ? COM_PAINEL : ''}>
          <div className="min-w-0">
            {deDiscos ? (
              <DiscosDaLista
                lista={deDiscos}
                idDoTitulo={ID_DO_TITULO}
                adicionar={adicionar}
                aoApagar={setApagando}
              />
            ) : (
              <Conteudo
                lista={lista}
                itens={itens}
                adicionar={adicionar}
                aoApagar={setApagando}
              />
            )}
          </div>
          {adicionando && (
            <PainelDeAdicionar
              titulo={`Adicionar ${oQue}`}
              aoFechar={() => setAdicionando(false)}
            >
              {deDiscos ? (
                <AdicionarDiscos lista={deDiscos} />
              ) : (
                <AdicionarMusicas lista={lista} itens={itens} />
              )}
            </PainelDeAdicionar>
          )}
        </div>
      )}
    </section>
  )
}

/**
 * A lista e, à esquerda, o painel. Na ordem do código, ela vem antes: no
 * celular o painel é uma folha por cima e não ocupa lugar.
 */
const COM_PAINEL =
  'min-[1001px]:grid min-[1001px]:grid-cols-2 min-[1001px]:gap-12 min-[1001px]:[&>section]:order-first min-[1001px]:[&>section]:mt-6'

function Conteudo({
  lista,
  itens,
  adicionar,
  aoApagar,
}: {
  lista: ListaGuardada
  /** Na ordem da lista. */
  itens: ItemDeLista[]
  /** O botão que abre o painel. */
  adicionar: ReactNode
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const { linhas, focarVizinha } = useFocoNaVizinha(ID_DO_TITULO)
  const [noSpotify, setNoSpotify] = useState('')
  // O que mudou de lugar, para quem não vê a linha andar.
  const [andou, setAndou] = useState('')
  const puxar = usePuxarLinha(
    itens.map((i) => i.id),
    mover,
  )

  async function mover(de: number, para: number) {
    const item = itens[de]
    try {
      await registro.moverFaixaNaLista(lista.id, item.id, para)
      setAndou(
        `${item.retrato.titulo} agora é a ${para + 1}ª de ${itens.length}.`,
      )
    } catch (falha) {
      avisar({ texto: 'Não deu para mudar a ordem. Tente de novo.' })
      throw falha
    }
  }

  async function tirar(item: ItemDeLista) {
    const { titulo } = item.retrato
    try {
      const desfazer = await registro.tirarDaLista([item.id])
      focarVizinha(itens, item)
      avisar({
        texto: `${titulo} saiu da lista ${lista.nome}.`,
        desfazer,
        muda: ['faixa-na-lista'],
      })
    } catch {
      avisar({ texto: 'Não deu para mudar a lista. Tente de novo.' })
    }
  }

  return (
    <>
      <div className="mt-6">
        <AcoesDaLista
          lista={lista}
          vazia={itens.length === 0}
          aoApagar={aoApagar}
          principal={adicionar}
          copiar={
            <BotaoCopiar
              texto={textoParaCopiar(itens)}
              aviso={avisoDeCopia(itens.length)}
            />
          }
        >
          <BotoesDaListaNoSpotify lista={lista} aoMudar={setNoSpotify} />
        </AcoesDaLista>
        <p role="status" className="mt-3 empty:hidden text-tinta-suave">
          {noSpotify}
        </p>
      </div>
      <p role="status" className="sr-only">
        {andou}
      </p>
      <div ref={linhas} className="mt-8">
        {itens.length === 0 ? (
          <Vazio
            titulo="Nenhuma faixa ainda"
            texto="Busque uma música ou escolha das suas favoritas. O + ao lado de uma faixa, na página de um álbum, também põe a faixa aqui."
          />
        ) : (
          <ol
            ref={puxar.lista}
            aria-label="Faixas da lista"
            className="border-y border-linha"
          >
            {itens.map((item, i) => (
              <LinhaDaColecao
                key={item.id}
                faixa={item}
                comArtista
                lugar={i + 1}
                data-faixa={item.id}
              >
                {itens.length > 1 && (
                  <MudarDeLugar
                    titulo={item.retrato.titulo}
                    lugar={i}
                    quantos={itens.length}
                    aoPegar={(evento) => puxar.pegar(i, evento)}
                    arrastou={puxar.arrastou}
                    mover={(para) => void mover(i, para).catch(() => {})}
                  />
                )}
                <button
                  type="button"
                  data-tirar
                  aria-label={`Tirar ${item.retrato.titulo} da lista`}
                  title="Tirar da lista"
                  onClick={() => void tirar(item)}
                  className="inline-flex size-11 items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta"
                >
                  <IconeFechar />
                </button>
              </LinhaDaColecao>
            ))}
          </ol>
        )}
      </div>
    </>
  )
}
