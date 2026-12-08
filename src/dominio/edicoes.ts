// Edições de um álbum (fase-1.md, Regras de domínio).
// `marcaDeReedicao` é o `reissueTag` do protótipo, migrado sem mudança: a
// marca por data erra a edição digital posterior, e a correção é a #2.

export type MarcaDeReedicao = 'Remaster' | 'Edição especial' | 'Reedição'

/** O que a regra lê de uma edição; o `EdicaoMB` serve. */
export interface EdicaoComTitulo {
  title: string
  disambiguation?: string | null
  date?: string | null
}

const REMASTER = /remaster/
const EDICAO_ESPECIAL =
  /deluxe|expanded|special|collector|anniversary|edition|edição|oknotok|bonus/

const anoDe = (data?: string | null) => (data ? Number(data.slice(0, 4)) : null)

/**
 * Marca pelo título e pela desambiguação; sem marca no texto, uma edição
 * lançada mais de um ano depois do álbum é Reedição.
 */
export function marcaDeReedicao(
  edicao: EdicaoComTitulo,
  anoDoAlbum: number | null,
): MarcaDeReedicao | null {
  const texto = `${edicao.title} ${edicao.disambiguation ?? ''}`.toLowerCase()
  if (REMASTER.test(texto)) return 'Remaster'
  if (EDICAO_ESPECIAL.test(texto)) return 'Edição especial'
  const ano = anoDe(edicao.date)
  if (ano && anoDoAlbum && ano > anoDoAlbum + 1) return 'Reedição'
  return null
}
