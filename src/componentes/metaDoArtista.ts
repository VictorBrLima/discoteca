// País e tipo do artista em português ("Reino Unido • Banda"), como o
// MusicBrainz os escreve ("GB", "Group"). Usado na busca e no Artista.

const REGIOES = new Intl.DisplayNames(['pt-BR'], { type: 'region' })

/** O nome do país em português; códigos que não são de país ("XW") somem. */
export function nomeDoPais(
  codigo: string | null | undefined,
): string | undefined {
  if (!codigo) return undefined
  try {
    const nome = REGIOES.of(codigo)
    return nome && nome !== codigo ? nome : undefined
  } catch {
    return undefined
  }
}

/** Os tipos de artista do MusicBrainz em português; "Other" fica sem texto. */
const TIPOS: Record<string, string> = {
  Person: 'Artista solo',
  Group: 'Banda',
  Orchestra: 'Orquestra',
  Choir: 'Coro',
  Character: 'Personagem',
}

/** Partes presentes, separadas por " • ". */
export function juntar(
  partes: ReadonlyArray<string | number | null | undefined>,
): string {
  return partes
    .filter((p) => p !== undefined && p !== null && p !== '')
    .join(' • ')
}

/** "Reino Unido • Banda"; vazio quando não há país nem tipo conhecido. */
export function metaDoArtista(
  pais: string | null | undefined,
  tipo: string | null | undefined,
): string {
  return juntar([nomeDoPais(pais), TIPOS[tipo ?? '']])
}
