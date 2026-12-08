// Capa gerada para disco sem capa (história 25): iniciais sobre um
// gradiente cuja cor sai do título. São o `initials` e o `hue` do
// protótipo; as cores do gradiente ficam no componente, que segue o
// DESIGN.md.

/** A primeira letra das duas primeiras palavras; sem nenhuma, "♪". */
export function iniciais(titulo: string): string {
  const resultado = titulo
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palavra) => [...palavra][0])
    .join('')
    .toUpperCase()
  return resultado || '♪'
}

/** Matiz de 0 a 359, sempre o mesmo para o mesmo texto. */
export function matiz(texto: string): number {
  let h = 0
  for (const caractere of texto) h = (h * 31 + caractere.charCodeAt(0)) % 360
  return h
}
