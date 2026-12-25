// O texto da imagem para compartilhar (decisão 0062): quebra em linhas, corta
// com reticências e escolhe o tamanho. Quem mede é o canvas; aqui, só a conta.

/** A largura de um texto, em pixels, na fonte em uso. */
export type Medir = (texto: string) => number

/** As letras como se veem: um emoji ou um acento separado não se parte. */
const letras = (texto: string): string[] =>
  [...new Intl.Segmenter('pt-BR').segment(texto)].map((s) => s.segment)

/** Uma palavra mais larga que a linha, partida onde couber. */
function partir(palavra: string, largura: number, medir: Medir): string[] {
  const partes: string[] = []
  let atual = ''
  for (const letra of letras(palavra)) {
    if (atual && medir(atual + letra) > largura) {
      partes.push(atual)
      atual = letra
    } else atual += letra
  }
  return [...partes, atual]
}

/** Tira do fim até caber com as reticências. */
function comReticencias(linha: string, largura: number, medir: Medir): string {
  const resto = letras(linha)
  // "dizer.…" e "dizer,…" ficam estranhos: a pontuação do fim sai.
  const cortada = () => `${resto.join('').replace(/[\s.,;:]+$/, '')}…`
  while (resto.length > 0 && medir(cortada()) > largura) resto.pop()
  return cortada()
}

/** As linhas do texto na largura; o que passa de `maximo` vira reticências. */
export function quebrarEmLinhas(
  texto: string,
  largura: number,
  medir: Medir,
  maximo: number,
): string[] {
  const linhas: string[] = []
  // Uma linha em branco não gasta o pouco espaço que há.
  for (const paragrafo of texto.split(/\n+/)) {
    let atual = ''
    for (const palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      const junto = atual ? `${atual} ${palavra}` : palavra
      if (medir(junto) <= largura) {
        atual = junto
        continue
      }
      if (atual) linhas.push(atual)
      const partes = partir(palavra, largura, medir)
      atual = partes.pop() ?? ''
      linhas.push(...partes)
      // Já passou do limite: o resto de uma resenha longa não aparece.
      if (linhas.length > maximo) break
    }
    if (atual) linhas.push(atual)
    if (linhas.length > maximo) break
  }
  if (linhas.length <= maximo) return linhas
  const ficam = linhas.slice(0, maximo)
  ficam[maximo - 1] = comReticencias(ficam[maximo - 1], largura, medir)
  return ficam
}

/**
 * O maior tamanho em que o texto cabe em `maximo` linhas sem partir palavra;
 * se nenhum serve, o menor, com reticências.
 */
export function tamanhoQueCabe(
  texto: string,
  tamanhos: readonly number[],
  largura: number,
  medirEm: (tamanho: number) => Medir,
  maximo: number,
): { tamanho: number; linhas: string[] } {
  const palavras = texto.split(/\s+/)
  for (const tamanho of tamanhos) {
    const medir = medirEm(tamanho)
    if (palavras.some((p) => medir(p) > largura)) continue
    const linhas = quebrarEmLinhas(texto, largura, medir, maximo + 1)
    if (linhas.length <= maximo) return { tamanho, linhas }
  }
  const tamanho = tamanhos[tamanhos.length - 1]
  return {
    tamanho,
    linhas: quebrarEmLinhas(texto, largura, medirEm(tamanho), maximo),
  }
}

/** "ok-computer.png": o nome do arquivo baixado. */
export function nomeDoArquivo(titulo: string): string {
  const nome = titulo
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${nome || 'disco'}.png`
}
