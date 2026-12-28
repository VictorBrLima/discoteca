// As imagens para compartilhar um disco (decisões 0062 e 0094): 1080 × 1920, a
// altura dos Stories, em três modelos e quatro fundos, com a cara do Selo do
// vinil. Tudo é desenhado no aparelho da pessoa; nada vai a um servidor.

import { enderecoDaCapa } from '../../componentes/busca/resultados'
import { CAMINHO_DA_ESTRELA } from '../../componentes/icones'
import type { Nota } from '../../dados/banco'
import { iniciais, matiz } from '../../dominio/capa'
import {
  corDaCapa,
  quebrarEmLinhas,
  tamanhoQueCabe,
  textoNaAltura,
  type Cor,
} from '../../dominio/cartaz'
import { ehDaLoja } from '../../dominio/loja'
import { textoDaNota } from '../../dominio/registro'

export const LARGURA = 1080
export const ALTURA = 1920

export type Modelo = 'capa' | 'nota' | 'resenha'
export type Fundo = 'cor' | 'degrade' | 'cobalto' | 'vinil'

export const MARGEM = 84
const RODAPE = 156
export const UTIL = LARGURA - MARGEM * 2
/** Os Stories põem o nome da pessoa por cima do alto da imagem. */
const TOPO = 176
const LINHA_DO_TITULO = 0.92
const LINHA_DA_RESENHA = 1.28

// A imagem é uma só, qualquer que seja o tema: as cores fixas do DESIGN.md.
export const COBALTO = '#2f45b5'
export const MOSTARDA = '#e3b23c'
export const VINIL = '#16130f'
const SULCO = '#3a342b'
export const PAPEL = '#f2efe8'
/** O fundo de uma capa em preto e branco. */
const SEM_COR = '#4f473b'

export const fonteDeCartaz = (tamanho: number) =>
  `800 ${tamanho}px "Big Shoulders Display", "Arial Narrow", sans-serif`
export const fonteDeTexto = (tamanho: number, peso = 400) =>
  `${peso} ${tamanho}px "Schibsted Grotesk", system-ui, sans-serif`

export interface DadosDoCartaz {
  albumId: string
  titulo: string
  artista: string
  ano: number | null
  nota?: Nota
  resenha?: string
  /** O endereço da Discoteca, no rodapé. */
  site: string
}

/** A capa, pedida de um jeito que o canvas possa ler; null sem ela. */
export function carregarCapa(
  albumId: string,
  lado: 500 | 1200,
): Promise<HTMLImageElement | null> {
  // A capa da Apple só pode aparecer junto do selo dela (decisão 0080).
  if (ehDaLoja(albumId)) return Promise.resolve(null)
  return new Promise((resolver) => {
    const imagem = new Image()
    imagem.crossOrigin = 'anonymous'
    imagem.onload = () => resolver(imagem)
    imagem.onerror = () => resolver(null)
    // Endereço próprio: a capa que a tela já guardou não é legível.
    imagem.src = `${enderecoDaCapa(albumId, lado)}?cartaz`
  })
}

/** Os dois tons do fundo tirados da capa: o cheio e o fim do degradê. */
export interface CoresDaCapa {
  cheia: string
  escura: string
}

export function coresDaCapa(
  capa: HTMLImageElement | null,
  titulo: string,
): CoresDaCapa {
  const css = (cor: Cor, luz = 1) =>
    `rgb(${cor.map((v) => Math.round(v * luz)).join(' ')})`
  if (!capa) {
    const h = matiz(titulo)
    return { cheia: `hsl(${h} 45% 24%)`, escura: `hsl(${h} 45% 7%)` }
  }
  const lado = 48
  const tela = document.createElement('canvas')
  tela.width = tela.height = lado
  const c = tela.getContext('2d', { willReadFrequently: true })
  c?.drawImage(capa, 0, 0, lado, lado)
  const cor = c && corDaCapa(c.getImageData(0, 0, lado, lado).data)
  return cor
    ? { cheia: css(cor), escura: css(cor, 0.25) }
    : { cheia: SEM_COR, escura: VINIL }
}

/** O fundo como o CSS o escreve, para a amostra ser igual à imagem. */
export function fundoEmCss(fundo: Fundo, cores: CoresDaCapa): string {
  if (fundo === 'cobalto') return COBALTO
  if (fundo === 'vinil') return VINIL
  if (fundo === 'cor') return cores.cheia
  return `linear-gradient(${cores.cheia}, ${cores.escura})`
}

/** As fontes são locais, mas o canvas não espera por elas. */
async function carregarFontes(dados: DadosDoCartaz) {
  const { titulo, artista, resenha = '' } = dados
  await Promise.all([
    document.fonts.load(
      fonteDeCartaz(100),
      `${titulo.toUpperCase()}Discoteca0,5`,
    ),
    document.fonts.load(
      fonteDeTexto(40, 600),
      `${titulo}${artista}${resenha}…`,
    ),
    document.fonts.load(fonteDeTexto(40), '0 ·'),
  ]).catch(() => undefined)
}

function desenharFundo(
  c: CanvasRenderingContext2D,
  fundo: Fundo,
  cores: CoresDaCapa,
) {
  if (fundo === 'degrade') {
    const degrade = c.createLinearGradient(0, 0, 0, ALTURA)
    degrade.addColorStop(0, cores.cheia)
    degrade.addColorStop(1, cores.escura)
    c.fillStyle = degrade
  } else c.fillStyle = fundoEmCss(fundo, cores)
  c.fillRect(0, 0, LARGURA, ALTURA)
}

export function desenharCapa(
  c: CanvasRenderingContext2D,
  capa: HTMLImageElement | null,
  titulo: string,
  x: number,
  y: number,
  lado: number,
) {
  if (capa) {
    // Uma capa que não é quadrada é cortada no centro, como na tela.
    const menor = Math.min(capa.naturalWidth, capa.naturalHeight)
    const sx = (capa.naturalWidth - menor) / 2
    const sy = (capa.naturalHeight - menor) / 2
    c.imageSmoothingQuality = 'high'
    c.drawImage(capa, sx, sy, menor, menor, x, y, lado, lado)
    return
  }
  const h = matiz(titulo)
  const fundo = c.createLinearGradient(x, y, x + lado, y + lado)
  fundo.addColorStop(0, `hsl(${h} 45% 20%)`)
  fundo.addColorStop(1, `hsl(${h + 50} 50% 28%)`)
  c.fillStyle = fundo
  c.fillRect(x, y, lado, lado)
  c.fillStyle = PAPEL
  c.font = fonteDeCartaz(lado * 0.34)
  c.fillText(iniciais(titulo), x + lado * 0.09, y + lado * 0.9)
}

/** O disco saindo de trás da capa. */
function desenharDisco(c: CanvasRenderingContext2D, lado: number) {
  const raio = lado * 0.45
  const x = LARGURA - 24 - raio
  const y = TOPO + lado / 2
  const circulo = (r: number) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
  }
  c.fillStyle = VINIL
  circulo(raio)
  c.fill()
  c.strokeStyle = SULCO
  c.lineWidth = 2
  // O primeiro é a borda, que separa o disco do fundo preto.
  for (let r = raio - 1; r > raio * 0.42; r -= raio * 0.075) {
    circulo(r)
    c.stroke()
  }
  c.fillStyle = MOSTARDA
  circulo(raio * 0.34)
  c.fill()
}

const LARGURA_DO_PASSO = 1.08

function desenharEstrelas(
  c: CanvasRenderingContext2D,
  nota: Nota,
  y: number,
  tamanho: number,
) {
  const estrela = new Path2D(CAMINHO_DA_ESTRELA)
  const passo = tamanho * LARGURA_DO_PASSO
  for (let i = 0; i < 5; i++) {
    c.save()
    c.translate(MARGEM + i * passo, y)
    c.scale(tamanho / 24, tamanho / 24)
    c.lineWidth = 1.4
    c.lineJoin = 'round'
    c.strokeStyle = PAPEL
    c.stroke(estrela)
    const cheia = Math.min(1, Math.max(0, nota - i))
    c.beginPath()
    c.rect(-1, -1, cheia === 1 ? 26 : 1 + cheia * 24, 26)
    if (cheia > 0) {
      c.clip()
      c.fillStyle = MOSTARDA
      c.strokeStyle = MOSTARDA
      c.fill(estrela)
      c.stroke(estrela)
    }
    c.restore()
  }
  c.fillStyle = PAPEL
  c.font = fonteDeCartaz(tamanho * 1.05)
  c.fillText(textoDaNota(nota), MARGEM + passo * 5 + 18, y + tamanho * 0.87)
}

function desenharRodape(c: CanvasRenderingContext2D, site: string) {
  const topo = ALTURA - RODAPE
  const base = topo + RODAPE / 2 + 20
  c.fillStyle = VINIL
  c.fillRect(0, topo, LARGURA, RODAPE)
  c.fillStyle = SULCO
  c.fillRect(0, topo, LARGURA, 2)
  c.font = fonteDeCartaz(60)
  c.fillStyle = PAPEL
  c.fillText('DISCO', MARGEM, base)
  let x = MARGEM + c.measureText('DISCO').width + 15
  c.fillStyle = MOSTARDA
  c.beginPath()
  c.arc(x, base - 21, 7, 0, Math.PI * 2)
  c.fill()
  x += 15
  c.fillStyle = PAPEL
  c.fillText('TECA', x, base)
  c.font = fonteDeTexto(32)
  c.fillStyle = '#a89f90'
  c.textAlign = 'right'
  c.fillText(site, LARGURA - MARGEM, base - 5)
  c.textAlign = 'left'
}

/** Pinta um modelo na tela dada, que é também a prévia. */
export async function pintarCartaz(
  tela: HTMLCanvasElement,
  modelo: Modelo,
  dados: DadosDoCartaz,
  capa: HTMLImageElement | null,
  fundo: Fundo,
  cores: CoresDaCapa,
): Promise<void> {
  await carregarFontes(dados)
  const c = tela.getContext('2d')
  if (!c) throw new Error('Este navegador não desenha a imagem.')
  const { titulo, artista, ano, nota, site } = dados

  const medirCom = (fonte: string) => (t: string) => {
    c.font = fonte
    return c.measureText(t).width
  }
  /** O artista e o ano numa linha; o nome longo cede o lugar ao ano. */
  const creditos = (x: number, y: number, largura: number, corpo: number) => {
    const doAno = ano === null ? '' : ` · ${ano}`
    const forte = fonteDeTexto(corpo, 600)
    const [nome = ''] = quebrarEmLinhas(
      artista,
      largura - medirCom(fonteDeTexto(corpo))(doAno),
      medirCom(forte),
      1,
    )
    c.fillStyle = PAPEL
    c.font = forte
    c.fillText(nome, x, y)
    const fim = x + c.measureText(nome).width
    c.font = fonteDeTexto(corpo)
    c.fillText(doAno, fim, y)
  }
  /** O título em cartaz e os créditos; devolve onde acabam. */
  const cabecalho = (topo: number) => {
    const { tamanho, linhas } = tamanhoQueCabe(
      titulo.toUpperCase(),
      [174, 150, 128, 108, 90, 76],
      UTIL,
      (t) => medirCom(fonteDeCartaz(t)),
      3,
    )
    c.fillStyle = PAPEL
    c.font = fonteDeCartaz(tamanho)
    let y = topo
    for (const linha of linhas) {
      y += tamanho * LINHA_DO_TITULO
      c.fillText(linha, MARGEM, y)
    }
    creditos(MARGEM, y + 72, UTIL, 50)
    return y + 72
  }

  desenharFundo(c, fundo, cores)
  if (modelo === 'capa') {
    desenharCapa(c, capa, titulo, 0, 0, LARGURA)
    cabecalho(LARGURA + 64)
  } else if (modelo === 'nota') {
    const lado = 678
    desenharDisco(c, lado)
    desenharCapa(c, capa, titulo, MARGEM, TOPO, lado)
    const fim = cabecalho(TOPO + lado + 64)
    if (nota !== undefined) desenharEstrelas(c, nota, fim + 44, 84)
  } else {
    const lado = 252
    const x = MARGEM + lado + 40
    const largura = LARGURA - MARGEM - x
    desenharCapa(c, capa, titulo, MARGEM, TOPO, lado)
    const fonte = fonteDeTexto(50, 600)
    const linhas = quebrarEmLinhas(titulo, largura, medirCom(fonte), 2)
    let y = TOPO + (lado - linhas.length * 60 - 62) / 2 - 12
    c.fillStyle = PAPEL
    c.font = fonte
    for (const linha of linhas) c.fillText(linha, x, (y += 60))
    creditos(x, y + 62, largura, 42)

    const topo = TOPO + lado + 84
    const daNota = nota === undefined ? 0 : 84 + 60
    const resenha = textoNaAltura(
      dados.resenha?.trim() ?? '',
      [92, 80, 68, 58, 50, 42],
      UTIL,
      ALTURA - RODAPE - 72 - daNota - topo,
      LINHA_DA_RESENHA,
      (t) => medirCom(fonteDeTexto(t, 600)),
    )
    c.fillStyle = PAPEL
    c.font = fonteDeTexto(resenha.tamanho, 600)
    const passo = resenha.tamanho * LINHA_DA_RESENHA
    resenha.linhas.forEach((linha, i) =>
      c.fillText(linha, MARGEM, topo + resenha.tamanho * 0.95 + i * passo),
    )
    if (nota !== undefined)
      desenharEstrelas(c, nota, topo + resenha.linhas.length * passo + 60, 84)
  }
  desenharRodape(c, site)
}

export function gerarPng(tela: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, recusar) =>
    tela.toBlob(
      (png) =>
        png ? resolver(png) : recusar(new Error('A imagem não foi gerada.')),
      'image/png',
    ),
  )
}
