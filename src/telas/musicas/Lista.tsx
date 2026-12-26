// A tela de uma lista (história 78; decisão 0025): as faixas na ordem de
// inclusão, com renomear, apagar, tirar e copiar; ou os discos, na ordem da
// pessoa (decisão 0065).

import { useState } from 'react'
import { useParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { IconeFechar } from '../../componentes/icones'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import type { ItemDeLista, Lista as ListaGuardada } from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { useRegistro } from '../../dados/contextoBanco'
import {
  avisoDeCopia,
  contarAsFaixas,
  itensEmOrdem,
  textoParaCopiar,
} from '../../dominio/colecoes'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BotaoCopiar } from './BotaoCopiar'
import { BotoesDaListaNoSpotify } from './ListaNoSpotify'
import { AcoesDaLista } from './AcoesDaLista'
import { DiscosDaLista } from './DiscosDaLista'
import { LinhaDaColecao } from './LinhaDaColecao'
import { useFocoNaVizinha } from './useFocoNaVizinha'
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
      {deDiscos && (
        <DiscosDaLista
          lista={deDiscos}
          idDoTitulo={ID_DO_TITULO}
          aoApagar={setApagando}
        />
      )}
      {lista && !deDiscos && colecoes && (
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
  const { linhas, focarVizinha } = useFocoNaVizinha(ID_DO_TITULO)
  const [noSpotify, setNoSpotify] = useState('')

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
        <AcoesDaLista
          lista={lista}
          vazia={itens.length === 0}
          aoApagar={aoApagar}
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
