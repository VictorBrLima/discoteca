// O endereço da página de resultados (decisão 0103): /buscar?q=emicida, com
// &tipo=discos no filtro. É um link que se guarda e se manda.

/** O caminho da página. */
export const BUSCAR = '/buscar'

export const enderecoDosResultados = (texto: string, tipo?: string): string =>
  `${BUSCAR}?${new URLSearchParams({ q: texto.trim(), ...(tipo && { tipo }) })}`

/** O texto da página aberta; vazio em outra tela. */
export const textoDosResultados = ({
  pathname,
  search,
}: {
  pathname: string
  search: string
}): string =>
  pathname === BUSCAR
    ? (new URLSearchParams(search).get('q')?.trim() ?? '')
    : ''
