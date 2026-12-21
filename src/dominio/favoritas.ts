// O ♥ das faixas entre edições (fase-1.md, ♥; história 39): vale pela
// gravação e, quando a edição não a tem, pelo título dentro do álbum.

import type { Faixa } from './faixas'
import { normalizar } from './texto'

/** O que a regra lê de um ♥ guardado; a `Favorita` do banco serve. */
export interface FaixaGuardada {
  albumId: string
  gravacaoId: string
  retrato: { titulo: string }
}

/** "2011 Digital Remaster", "Remastered Version", "remasterizado em 2011". */
const REMASTER = String.raw`(?:\d{4}\s+)?(?:digital(?:ly)?\s+)?remaster(?:ed|izad[oa])?(?:\s+version)?(?:\s+(?:em\s+|in\s+)?\d{4})?`
const SUFIXO_DE_REMASTER = new RegExp(
  String.raw`\s+(?:[-–—]\s*${REMASTER}|[([]${REMASTER}[)\]])\s*$`,
  'i',
)

/** "Airbag - Remastered 2011" e "Airbag (Remaster)" viram "Airbag". */
export function tituloSemRemaster(titulo: string): string {
  return titulo.replace(SUFIXO_DE_REMASTER, '')
}

/** Para comparar; um título só de símbolos fica como está. */
function chaveDoTitulo(titulo: string): string {
  const semSufixo = tituloSemRemaster(titulo)
  return normalizar(semSufixo) || semSufixo.trim()
}

/** Uma faixa guardada com a edição de onde veio. */
export interface FaixaGuardadaDaEdicao extends FaixaGuardada {
  edicaoId: string
}

/**
 * Se duas faixas guardadas são a mesma, sem as faixas da edição à mão (o + de
 * Minhas Músicas): a mesma gravação ou, entre edições do álbum, o mesmo
 * título. Com a edição à mão, quem responde é `favoritasNaEdicao`.
 */
export function mesmaFaixa(
  a: FaixaGuardadaDaEdicao,
  b: FaixaGuardadaDaEdicao,
): boolean {
  if (a.gravacaoId === b.gravacaoId) return true
  return (
    a.albumId === b.albumId &&
    // Na mesma edição, duas gravações são duas faixas, mesmo homônimas.
    a.edicaoId !== b.edicaoId &&
    chaveDoTitulo(a.retrato.titulo) === chaveDoTitulo(b.retrato.titulo)
  )
}

/**
 * Os ♥ de cada faixa da edição, pelo id da faixa; uma faixa sem ♥ não entra.
 * Cada ♥ cai nas faixas de mesma gravação, mesmo dado em outro disco; se a
 * edição não a tem e o ♥ é deste álbum, na primeira com o mesmo título. Dois ♥
 * podem cair na mesma faixa: tirar o ♥ dela tira os dois.
 */
export function favoritasNaEdicao<T extends FaixaGuardada>(
  albumId: string,
  faixas: readonly Faixa[],
  favoritas: readonly T[],
): ReadonlyMap<string, T[]> {
  const achadas = new Map<string, T[]>()
  for (const favorita of favoritas) {
    const titulo = chaveDoTitulo(favorita.retrato.titulo)
    const daGravacao = faixas.filter(
      (f) => f.gravacaoId === favorita.gravacaoId,
    )
    const peloTitulo =
      daGravacao.length === 0 && favorita.albumId === albumId
        ? faixas.find((f) => chaveDoTitulo(f.titulo) === titulo)
        : undefined
    for (const { faixaId } of peloTitulo ? [peloTitulo] : daGravacao)
      achadas.set(faixaId, [...(achadas.get(faixaId) ?? []), favorita])
  }
  return achadas
}
