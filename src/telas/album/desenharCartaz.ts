// A imagem para compartilhar um disco (decisão 0062): 1080 × 1350, com a cara
// do Selo do vinil, desenhada no aparelho da pessoa. Nada vai a um servidor.

import { enderecoDaCapa } from '../../componentes/busca/resultados'
import { CAMINHO_DA_ESTRELA } from '../../componentes/icones'
import type { Nota } from '../../dados/banco'
import { iniciais, matiz } from '../../dominio/capa'
import { quebrarEmLinhas, tamanhoQueCabe } from '../../dominio/cartaz'
import { textoDaNota } from '../../dominio/registro'

export const LARGURA = 1080
export const ALTURA = 1350

const MARGEM = 80
const RODAPE = 124
const UTIL = LARGURA - MARGEM * 2
/** A capa, da maior à menor. */
const LADOS = [640, 520, 430] as const
const LINHA_DO_TITULO = 0.92
const LINHA_DA_RESENHA = 48

// A imagem é uma só, qualquer que seja o tema: as cores fixas do DESIGN.md.
const COBALTO = '#2f45b5'
const COBALTO_FUNDO = '#24379a'
const COBALTO_CLARO = '#dde2f7'
const MOSTARDA = '#e3b23c'
const VINIL = '#16130f'
const PAPEL = '#f2efe8'

const cartaz = (tamanho: number) =>
  `800 ${tamanho}px "Big Shoulders Display", "Arial Narrow", sans-serif`
const texto = (tamanho: number, peso = 400) =>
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
): Promise<HTMLImageElement | null> {
  return new Promise((resolver) => {
    const imagem = new Image()
    imagem.crossOrigin = 'anonymous'
    imagem.onload = () => resolver(imagem)
    imagem.onerror = () => resolver(null)
    // Endereço próprio: a capa que a tela já guardou não é legível.
    imagem.src = `${enderecoDaCapa(albumId, 500)}?cartaz`
  })
}

/** As fontes são locais, mas o canvas não espera por elas. */
async function carregarFontes(dados: DadosDoCartaz) {
  const { titulo, artista, resenha = '' } = dados
  await Promise.all([
    document.fonts.load(cartaz(100), `${titulo.toUpperCase()}Discoteca0,5`),
    document.fonts.load(texto(40, 600), artista),
    document.fonts.load(texto(40), `${resenha}…0`),
  ]).catch(() => undefined)
}

function desenharCapa(
  c: CanvasRenderingContext2D,
  capa: HTMLImageElement | null,
  titulo: string,
  lado: number,
) {
  if (capa) {
    // Uma capa que não é quadrada é cortada no centro, como na tela.
    const menor = Math.min(capa.naturalWidth, capa.naturalHeight)
    c.drawImage(
      capa,
      (capa.naturalWidth - menor) / 2,
      (capa.naturalHeight - menor) / 2,
      menor,
      menor,
      MARGEM,
      MARGEM,
      lado,
      lado,
    )
    return
  }
  const h = matiz(titulo)
  const fundo = c.createLinearGradient(
    MARGEM,
    MARGEM,
    MARGEM + lado,
    MARGEM + lado,
  )
  fundo.addColorStop(0, `hsl(${h} 45% 20%)`)
  fundo.addColorStop(1, `hsl(${h + 50} 50% 28%)`)
  c.fillStyle = fundo
  c.fillRect(MARGEM, MARGEM, lado, lado)
  c.fillStyle = PAPEL
  c.font = cartaz(lado * 0.34)
  c.fillText(iniciais(titulo), MARGEM + lado * 0.09, MARGEM + lado * 0.9)
}

/** O disco saindo de trás da capa. */
function desenharDisco(c: CanvasRenderingContext2D, lado: number) {
  const raio = lado * 0.47
  const x = MARGEM + lado + raio * 0.24
  const y = MARGEM + lado / 2
  const circulo = (r: number) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
  }
  c.fillStyle = VINIL
  circulo(raio)
  c.fill()
  c.strokeStyle = '#3a342b'
  c.lineWidth = 2
  for (let r = raio * 0.94; r > raio * 0.42; r -= raio * 0.075) {
    circulo(r)
    c.stroke()
  }
  c.fillStyle = MOSTARDA
  circulo(raio * 0.34)
  c.fill()
  c.fillStyle = COBALTO
  circulo(raio * 0.045)
  c.fill()
}

function desenharEstrelas(
  c: CanvasRenderingContext2D,
  nota: Nota,
  x: number,
  y: number,
  tamanho: number,
) {
  const estrela = new Path2D(CAMINHO_DA_ESTRELA)
  const passo = tamanho * 1.08
  for (let i = 0; i < 5; i++) {
    c.save()
    c.translate(x + i * passo, y)
    c.scale(tamanho / 24, tamanho / 24)
    c.lineWidth = 1.4
    c.lineJoin = 'round'
    c.strokeStyle = COBALTO_CLARO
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
  c.font = cartaz(tamanho * 1.05)
  c.fillText(textoDaNota(nota), x + passo * 5 + 18, y + tamanho * 0.87)
}

function desenharRodape(c: CanvasRenderingContext2D, site: string) {
  const topo = ALTURA - RODAPE
  const base = topo + RODAPE / 2 + 17
  c.fillStyle = VINIL
  c.fillRect(0, topo, LARGURA, RODAPE)
  c.font = cartaz(50)
  c.fillStyle = PAPEL
  c.fillText('DISCO', MARGEM, base)
  let x = MARGEM + c.measureText('DISCO').width + 13
  c.fillStyle = MOSTARDA
  c.beginPath()
  c.arc(x, base - 18, 6, 0, Math.PI * 2)
  c.fill()
  x += 13
  c.fillStyle = PAPEL
  c.fillText('TECA', x, base)
  c.font = texto(28)
  c.fillStyle = '#a89f90'
  c.textAlign = 'right'
  c.fillText(site, LARGURA - MARGEM, base - 4)
  c.textAlign = 'left'
}

/** Desenha o cartaz e devolve o PNG. */
export async function desenharCartaz(
  dados: DadosDoCartaz,
  capa: HTMLImageElement | null,
): Promise<Blob> {
  await carregarFontes(dados)
  const tela = document.createElement('canvas')
  tela.width = LARGURA
  tela.height = ALTURA
  const c = tela.getContext('2d')
  if (!c) throw new Error('Este navegador não desenha a imagem.')

  const medirCom = (fonte: string) => (t: string) => {
    c.font = fonte
    return c.measureText(t).width
  }
  const { titulo, artista, ano, nota, site } = dados
  const resenha = dados.resenha?.trim()

  c.fillStyle = COBALTO
  c.fillRect(0, 0, LARGURA, ALTURA)

  const fonteDaResenha = texto(34)
  // A capa cede o lugar à resenha só o quanto ela pede.
  const montar = (lado: number) => {
    const grande = lado === LADOS[0]
    const doTitulo = tamanhoQueCabe(
      titulo.toUpperCase(),
      grande ? [156, 132, 112, 92, 76, 62] : [116, 100, 84, 70, 58],
      UTIL,
      (tamanho) => medirCom(cartaz(tamanho)),
      2,
    )
    const estrelas = grande ? 68 : 54
    const topoDoTitulo = MARGEM + lado + (grande ? 56 : 44)
    const fimDoCabecalho =
      topoDoTitulo +
      doTitulo.linhas.length * doTitulo.tamanho * LINHA_DO_TITULO +
      58 +
      (nota === undefined ? 0 : 30 + estrelas)
    const cabem = Math.floor(
      (ALTURA - RODAPE - 36 - fimDoCabecalho - 30) / LINHA_DA_RESENHA,
    )
    return { lado, doTitulo, estrelas, topoDoTitulo, cabem }
  }
  const linhasDaResenha = (cabem: number) =>
    resenha
      ? quebrarEmLinhas(resenha, UTIL, medirCom(fonteDaResenha), cabem)
      : []
  const { lado, doTitulo, estrelas, topoDoTitulo, cabem } =
    LADOS.map(montar).find(
      (m) => linhasDaResenha(m.cabem + 1).length <= m.cabem,
    ) ?? montar(LADOS[LADOS.length - 1])

  desenharDisco(c, lado)
  c.fillStyle = COBALTO_FUNDO
  c.fillRect(MARGEM + lado, MARGEM, 6, lado)
  desenharCapa(c, capa, titulo, lado)

  let y = topoDoTitulo
  c.fillStyle = PAPEL
  c.font = cartaz(doTitulo.tamanho)
  for (const linha of doTitulo.linhas) {
    y += doTitulo.tamanho * LINHA_DO_TITULO
    c.fillText(linha, MARGEM, y)
  }

  y += 58
  const doArtista = texto(38, 600)
  const doAno = ano === null ? '' : ` · ${ano}`
  const larguraDoAno = medirCom(texto(38))(doAno)
  const [nome] = quebrarEmLinhas(
    artista,
    UTIL - larguraDoAno,
    medirCom(doArtista),
    1,
  )
  c.font = doArtista
  c.fillStyle = PAPEL
  c.fillText(nome, MARGEM, y)
  const fimDoNome = MARGEM + c.measureText(nome).width
  c.font = texto(38)
  c.fillStyle = COBALTO_CLARO
  c.fillText(doAno, fimDoNome, y)

  if (nota !== undefined) {
    y += 30
    desenharEstrelas(c, nota, MARGEM, y, estrelas)
    y += estrelas
  }

  y += 30
  const linhas = linhasDaResenha(cabem)
  c.font = fonteDaResenha
  c.fillStyle = PAPEL
  for (const linha of linhas) {
    y += LINHA_DA_RESENHA
    c.fillText(linha, MARGEM, y)
  }

  desenharRodape(c, site)

  return new Promise((resolver, recusar) =>
    tela.toBlob(
      (png) =>
        png ? resolver(png) : recusar(new Error('A imagem não foi gerada.')),
      'image/png',
    ),
  )
}
