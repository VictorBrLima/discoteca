// A biografia do artista (aba Biografia, decisão 0017): o texto puro da API
// de extratos da Wikipedia, com os títulos de seção como "== Título ==",
// vira introdução e seções. Nenhum HTML do artigo chega à tela.

import { lerArtigo, type ArtigoLido } from './artigo'

/**
 * Seções que não são biografia: referências e links (só títulos no texto
 * puro) e a discografia, que tem aba própria. Saem com as subseções.
 */
const FORA = new Set(
  [
    'Referências',
    'Notas',
    'Notas e referências',
    'Ligações externas',
    'Ver também',
    'Bibliografia',
    'Leitura adicional',
    'Fontes',
    'Discografia',
    'References',
    'Notes',
    'External links',
    'See also',
    'Bibliography',
    'Further reading',
    'Sources',
    'Discography',
  ].map((t) => t.toLowerCase()),
)

/** Divide o extrato em introdução e seções, sem as que não são biografia. */
export function biografiaDoTexto(texto: string): ArtigoLido {
  return lerArtigo(texto, (titulo) => !FORA.has(titulo.toLowerCase()))
}
