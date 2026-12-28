import type { ItemDeLista, Lista } from '../dados/banco'
import { useRegistro } from '../dados/contextoBanco'
import type { Desfazer, FaixaParaGuardar } from '../dados/registro'

/** O que o painel mostra e faz, para uma faixa ou para um disco. */
export interface PropsDasListas {
  /** O id da gravação ou do álbum. */
  de: string
  titulo: string
  /** Em ordem alfabética. */
  listas: readonly Lista[]
  /** Os ids das listas em que o item já está. */
  nelas: ReadonlySet<string>
  porNela: (lista: Lista) => Promise<Desfazer>
  tirarDela: (lista: Lista) => Promise<Desfazer>
  criarCom: (nome: string) => Promise<{ lista: Lista; desfazer: Desfazer }>
}

/** Pôr uma faixa nas listas e tirá-la delas. */
export function useListasDaFaixa(
  faixa: FaixaParaGuardar,
  listas: readonly Lista[],
  itens: readonly ItemDeLista[],
): PropsDasListas {
  const registro = useRegistro()
  return {
    de: faixa.gravacaoId,
    titulo: faixa.retrato.titulo,
    listas,
    nelas: new Set(itens.map((i) => i.listaId)),
    porNela: (lista) => registro.porNaLista(lista.id, faixa),
    tirarDela: (lista) =>
      registro.tirarDaLista(
        itens.filter((i) => i.listaId === lista.id).map((i) => i.id),
      ),
    criarCom: (nome) => registro.criarLista(nome, faixa),
  }
}
