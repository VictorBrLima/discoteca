// A tela de uma lista (história 78; decisão 0025): as faixas na ordem de
// inclusão, com renomear, apagar, tirar e copiar.

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { FormularioDaLista } from '../../componentes/FormularioDaLista'
import { IconeEditar, IconeFechar } from '../../componentes/icones'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { useFocoAoFechar } from '../../componentes/useFocoAoFechar'
import { Voltar } from '../../componentes/Voltar'
import type { ItemDeLista, Lista as ListaGuardada } from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import { contarAsFaixas, itensEmOrdem } from '../../dominio/colecoes'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BotaoPublicar } from '../comunidade/BotaoPublicar'
import { BotaoCopiar } from './BotaoCopiar'
import { BotoesDaListaNoSpotify } from './ListaNoSpotify'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { LinhaDaColecao } from './LinhaDaColecao'
import { useFocoNaVizinha } from './useFocoNaVizinha'
import { Vazio } from '../../componentes/Vazio'

const LISTAS = { para: '/listas', nome: 'Listas' }
const ID_DO_TITULO = 'lista-titulo'
/** Some a lista inteira, e a tela muda: o Desfazer fica mais tempo. */
const DURACAO_AO_APAGAR = 10_000

export function Lista() {
  const { id = '' } = useParams()
  // A key fecha o campo de renomear quando só a lista muda.
  return <TelaDaLista key={id} id={id} />
}

function TelaDaLista({ id }: { id: string }) {
  const colecoes = useListasDoUsuario()
  const lista = colecoes?.listas.find((l) => l.id === id)
  // Entre apagar e trocar de tela, a lista já não existe: não é um erro.
  const [apagando, setApagando] = useState(false)
  const sumiu = colecoes !== undefined && !lista && !apagando
  useTituloDaPagina(sumiu ? 'Lista não encontrada' : lista?.nome)

  if (sumiu)
    return (
      <NaoEncontrado
        titulo="Lista não encontrada"
        texto="Ela pode ter sido apagada, ou o endereço está incompleto."
        volta={LISTAS}
      />
    )

  return (
    <section aria-labelledby={ID_DO_TITULO} className="max-w-[48rem]">
      <Voltar acima={LISTAS} />
      <h1
        id={ID_DO_TITULO}
        tabIndex={-1}
        // Um nome longo ocupa várias linhas: os acentos pedem mais espaço.
        className="mt-6 tipo-display leading-none! break-words outline-none"
      >
        {lista?.nome ?? <span className="sr-only">Lista</span>}
      </h1>
      {lista && colecoes && (
        <Conteudo
          lista={lista}
          itens={itensEmOrdem(colecoes.itens.filter((i) => i.listaId === id))}
          aoApagar={setApagando}
        />
      )}
    </section>
  )
}

function Conteudo({
  lista,
  itens,
  aoApagar,
}: {
  lista: ListaGuardada
  /** Na ordem de inclusão. */
  itens: ItemDeLista[]
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const { linhas, focarVizinha } = useFocoNaVizinha(ID_DO_TITULO)
  const [renomeando, setRenomeando] = useState(false)
  const [noSpotify, setNoSpotify] = useState('')
  const botaoRenomear = useFocoAoFechar(renomeando)

  async function renomear(nome: string) {
    if (nome.trim() === lista.nome) {
      setRenomeando(false)
      return
    }
    try {
      const desfazer = await registro.renomearLista(lista.id, nome)
      setRenomeando(false)
      avisar({
        texto: `A lista agora se chama ${nome.trim()}.`,
        desfazer,
        muda: [`lista:${lista.id}`],
      })
    } catch (falha) {
      return textoDaFalha(
        falha,
        'Não deu para renomear a lista. Tente de novo.',
      )
    }
  }

  async function apagar() {
    aoApagar(true)
    try {
      const desfazer = await registro.apagarLista(lista.id)
      // Substitui o endereço: o Voltar não leva a uma lista que não existe.
      void navegar(LISTAS.para, { replace: true })
      avisar({
        texto: `Lista ${lista.nome} apagada.`,
        desfazer,
        // Os avisos de antes, da lista e das faixas dela, já não valem.
        muda: [`lista:${lista.id}`, 'faixa-na-lista'],
        duracao: DURACAO_AO_APAGAR,
      })
    } catch {
      aoApagar(false)
      avisar({ texto: 'Não deu para apagar a lista. Tente de novo.' })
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
      <p className="mt-3 text-tinta-suave">{contarAsFaixas(itens.length)}</p>
      <div className="mt-6">
        {renomeando ? (
          <FormularioDaLista
            acao="Salvar"
            inicial={lista.nome}
            aoEnviar={renomear}
            aoCancelar={() => setRenomeando(false)}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {itens.length > 0 && <BotaoCopiar faixas={itens} />}
            <button
              ref={botaoRenomear}
              type="button"
              onClick={() => setRenomeando(true)}
              className={BOTAO_SECUNDARIO}
            >
              <IconeEditar className="size-[18px]" />
              Renomear
            </button>
            {itens.length > 0 && (
              <BotaoPublicar
                tipo="lista"
                origemId={lista.id}
                sobre={`a lista ${lista.nome}`}
                className="px-3"
              />
            )}
            {itens.length > 0 && (
              <BotoesDaListaNoSpotify lista={lista} aoMudar={setNoSpotify} />
            )}
            {/* No celular, uma linha só dela, com o texto na margem. */}
            <div className="max-[760px]:w-full">
              <button
                type="button"
                onClick={() => void apagar()}
                className="inline-flex min-h-11 items-center rounded-md px-3 tipo-rotulo text-erro transition-colors hover:bg-superficie max-[760px]:-ml-3"
              >
                Apagar lista
              </button>
            </div>
          </div>
        )}
        <p role="status" className="mt-3 empty:hidden text-tinta-suave">
          {noSpotify}
        </p>
      </div>
      <div ref={linhas} className="mt-8">
        {itens.length === 0 ? (
          <Vazio
            titulo="Nenhuma faixa ainda"
            texto="Toque no + ao lado de uma faixa, na página de um álbum ou nas suas favoritas, e marque esta lista."
          />
        ) : (
          <ol aria-label="Faixas da lista" className="border-y border-linha">
            {itens.map((item) => (
              <LinhaDaColecao
                key={item.id}
                faixa={item}
                comArtista
                data-faixa={item.id}
              >
                <button
                  type="button"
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
