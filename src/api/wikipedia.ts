// Consultas à Wikipedia: o texto puro do artigo, pela API de extratos
// (fase-1.md, Biografia). Nenhum HTML do artigo é pedido nem guardado. O
// cliente acrescenta o Api-User-Agent e o origin=* (decisão 0014).

import type { Cliente, Pedido, Resultado } from './cliente'

export type Idioma = 'pt' | 'en'

export interface ExtratoDaWikipedia {
  /** O título final, depois dos redirecionamentos. */
  titulo: string
  /** Texto puro, com os títulos de seção como "== Título ==". */
  texto: string
}

export type Opcoes = Pick<Pedido, 'signal'>

/** A resposta da API action com formatversion=2. */
interface RespostaDoExtrato {
  query?: {
    pages?: Array<{ title: string; missing?: boolean; extract?: string }>
  }
}

export function criarWikipedia(cliente: Cliente) {
  return {
    /** O artigo inteiro em texto puro; null se a página não existe. */
    async extrato(
      idioma: Idioma,
      titulo: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<ExtratoDaWikipedia | null>> {
      const url = new URL(`https://${idioma}.wikipedia.org/w/api.php`)
      for (const [nome, valor] of Object.entries({
        action: 'query',
        prop: 'extracts',
        explaintext: '1',
        exsectionformat: 'wiki',
        redirects: '1',
        titles: titulo,
        format: 'json',
        formatversion: '2',
      }))
        url.searchParams.set(nome, valor)
      const r = await cliente.obter<RespostaDoExtrato>({
        ...opcoes,
        fonte: 'Wikipedia',
        tipo: 'wikipedia',
        url: url.toString(),
      })
      const pagina = r.dado.query?.pages?.[0]
      const dado =
        pagina && !pagina.missing && pagina.extract
          ? { titulo: pagina.title, texto: pagina.extract }
          : null
      return { ...r, dado }
    },
  }
}

export type Wikipedia = ReturnType<typeof criarWikipedia>
