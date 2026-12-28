// A conta da imagem para compartilhar (decisões 0062 e 0094). O texto quebra em
// linhas, corta com reticências e escolhe o tamanho; quem mede é o canvas. A
// cor do fundo sai dos pontos da capa.

import { emEndereco } from './texto'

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

/** O maior tamanho em que o texto cabe na altura; no menor, com reticências. */
export function textoNaAltura(
  texto: string,
  tamanhos: readonly number[],
  largura: number,
  altura: number,
  entrelinha: number,
  medirEm: (tamanho: number) => Medir,
): { tamanho: number; linhas: string[] } {
  const cabem = (tamanho: number) =>
    Math.max(1, Math.floor(altura / (tamanho * entrelinha)))
  for (const tamanho of tamanhos) {
    const maximo = cabem(tamanho)
    const linhas = quebrarEmLinhas(texto, largura, medirEm(tamanho), maximo + 1)
    if (linhas.length <= maximo) return { tamanho, linhas }
  }
  const tamanho = tamanhos[tamanhos.length - 1]
  return {
    tamanho,
    linhas: quebrarEmLinhas(texto, largura, medirEm(tamanho), cabem(tamanho)),
  }
}

export interface GradeDasCapas {
  colunas: number
  linhas: number
  lado: number
  /** Quantas cabem; menos que todas, a última vira "+12". */
  capas: number
}

const MAXIMO_DE_COLUNAS = 8

/** As capas numa grade, com o maior lado em que cabem todas. */
export function gradeDasCapas(
  quantas: number,
  largura: number,
  altura: number,
  vao: number,
): GradeDasCapas {
  const ladoCom = (colunas: number) => (largura - (colunas - 1) * vao) / colunas
  // Com poucas, capas maiores; de sete em diante, fileiras de quatro ou mais.
  const minimo = quantas <= 4 ? 2 : quantas <= 6 ? 3 : 4
  for (let colunas = minimo; colunas <= MAXIMO_DE_COLUNAS; colunas++) {
    const lado = ladoCom(colunas)
    const linhas = Math.ceil(quantas / colunas)
    if (linhas * (lado + vao) - vao <= altura)
      return { colunas, linhas, lado, capas: quantas }
  }
  const lado = ladoCom(MAXIMO_DE_COLUNAS)
  const linhas = Math.max(1, Math.floor((altura + vao) / (lado + vao)))
  return {
    colunas: MAXIMO_DE_COLUNAS,
    linhas,
    lado,
    capas: linhas * MAXIMO_DE_COLUNAS,
  }
}

export type Cor = readonly [r: number, g: number, b: number]

/** A luminância do WCAG, de 0 a 1. */
export function luminancia(cor: Cor): number {
  const [r, g, b] = cor.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Até aqui, o texto creme tem 5,5:1 e as estrelas mostarda, 3:1. */
const LUZ_MAXIMA = 0.115
const FATIAS = 24
/** Menos cor que isto num ponto é cinza, preto ou branco. */
const CROMA_MINIMO = 0.16
/** A parte da capa que precisa ter cor para ela valer. */
const PARTE_MINIMA = 0.02

/** Escurece, no mesmo tom, até o texto claro se ler por cima. */
export function escurecerParaTexto(cor: Cor): Cor {
  let atual = cor
  while (luminancia(atual) > LUZ_MAXIMA)
    atual = atual.map((v) => v * 0.96) as unknown as Cor
  return atual.map(Math.round) as unknown as Cor
}

/**
 * A cor que mais aparece na capa, pesada pela força dela, já escura o bastante
 * para o texto. Uma capa sem cor (preto e branco) devolve null.
 */
export function corDaCapa(pontos: ArrayLike<number>): Cor | null {
  const fatias = Array.from({ length: FATIAS }, () => ({
    peso: 0,
    soma: [0, 0, 0],
  }))
  let coloridos = 0
  for (let i = 0; i + 3 < pontos.length; i += 4) {
    const [r, g, b] = [pontos[i], pontos[i + 1], pontos[i + 2]]
    const maior = Math.max(r, g, b)
    const croma = maior - Math.min(r, g, b)
    if (croma / 255 < CROMA_MINIMO) continue
    coloridos++
    const sexto =
      maior === r
        ? ((g - b) / croma + 6) % 6
        : maior === g
          ? (b - r) / croma + 2
          : (r - g) / croma + 4
    const fatia = fatias[Math.floor((sexto / 6) * FATIAS) % FATIAS]
    fatia.peso += croma
    fatia.soma[0] += r * croma
    fatia.soma[1] += g * croma
    fatia.soma[2] += b * croma
  }
  if (coloridos < (pontos.length / 4) * PARTE_MINIMA) return null
  const { peso, soma } = fatias.reduce((a, b) => (b.peso > a.peso ? b : a))
  return escurecerParaTexto(soma.map((v) => v / peso) as unknown as Cor)
}

/** "ok-computer.png": o nome do arquivo baixado. */
export function nomeDoArquivo(titulo: string): string {
  return `${emEndereco(titulo) || 'disco'}.png`
}
