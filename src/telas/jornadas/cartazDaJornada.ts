// O cartaz de uma jornada para compartilhar (decisão 0107): o nome, as capas
// numeradas e a ordem, em dois formatos. Desenhado no aparelho, como o do disco.

import {
  gradeDasCapas,
  quebrarEmLinhas,
  tamanhoQueCabe,
} from '../../dominio/cartaz'
import {
  COBALTO,
  desenharCapa,
  fonteDeCartaz,
  fonteDeTexto,
  LARGURA,
  MARGEM,
  MOSTARDA,
  PAPEL,
  UTIL,
  VINIL,
} from '../album/desenharCartaz'

export type Formato = 'stories' | 'publicacao'

export interface DadosDoCartazDaJornada {
  nome: string
  /** "Uma jornada de Bia". */
  credito: string
  /** "Ordem escolhida por quem criou: …". */
  ordem: string
  /** Na ordem da jornada. */
  discos: readonly { albumId: string; titulo: string }[]
  /** O endereço da Discoteca, no pé. */
  site: string
}

const FORMATOS = {
  // O alto dos Stories fica embaixo do nome de quem publica.
  stories: { altura: 1920, topo: 176, titulo: [174, 150, 128, 108, 90, 76] },
  publicacao: { altura: 1350, topo: 84, titulo: [132, 114, 98, 84, 72] },
} as const

const LINHA_DO_TITULO = 0.92
const CORPO = 40
const LINHA = 54
const VAO_MINIMO = 48
const VAO_DAS_CAPAS = 20
const ALTURA_DA_MARCA = 108

/** Pinta o cartaz inteiro; as capas que faltam em `capas` levam as iniciais. */
export async function pintarCartazDaJornada(
  tela: HTMLCanvasElement,
  formato: Formato,
  dados: DadosDoCartazDaJornada,
  capas: ReadonlyMap<string, HTMLImageElement | null>,
): Promise<void> {
  const { nome, credito, ordem, discos, site } = dados
  const { altura, topo, titulo: tamanhos } = FORMATOS[formato]
  await Promise.all([
    document.fonts.load(
      fonteDeCartaz(100),
      `${nome.toUpperCase()}DISCOTECA0123456789+`,
    ),
    document.fonts.load(fonteDeTexto(CORPO, 600), credito + ordem),
    document.fonts.load(fonteDeTexto(CORPO), site),
  ]).catch(() => undefined)
  tela.width = LARGURA
  tela.height = altura
  const c = tela.getContext('2d')
  if (!c) throw new Error('Este navegador não desenha a imagem.')
  const medirCom = (fonte: string) => (t: string) => {
    c.font = fonte
    return c.measureText(t).width
  }

  const forte = fonteDeTexto(CORPO, 600)
  const [linhaDoCredito = ''] = quebrarEmLinhas(
    credito,
    UTIL,
    medirCom(forte),
    1,
  )
  const titulo = tamanhoQueCabe(
    nome.toUpperCase(),
    tamanhos,
    UTIL,
    (t) => medirCom(fonteDeCartaz(t)),
    4,
  )
  const linhasDaOrdem = quebrarEmLinhas(ordem, UTIL, medirCom(forte), 3)
  const alturaDoTitulo = titulo.linhas.length * titulo.tamanho * LINHA_DO_TITULO
  const semAsCapas =
    topo +
    LINHA +
    alturaDoTitulo +
    linhasDaOrdem.length * LINHA +
    ALTURA_DA_MARCA +
    MARGEM
  const grade = gradeDasCapas(
    discos.length,
    UTIL,
    altura - semAsCapas - VAO_MINIMO * 4,
    VAO_DAS_CAPAS,
  )
  const alturaDaGrade =
    grade.linhas * (grade.lado + VAO_DAS_CAPAS) - VAO_DAS_CAPAS
  // O que sobra se divide por igual entre as partes.
  const vao = (altura - semAsCapas - alturaDaGrade) / 4

  c.fillStyle = COBALTO
  c.fillRect(0, 0, LARGURA, altura)

  let y = topo
  c.fillStyle = PAPEL
  c.font = forte
  c.fillText(linhaDoCredito, MARGEM, y + CORPO)
  y += LINHA + vao

  c.font = fonteDeCartaz(titulo.tamanho)
  titulo.linhas.forEach((linha, i) =>
    c.fillText(
      linha,
      MARGEM,
      y + titulo.tamanho * (LINHA_DO_TITULO * i + 0.84),
    ),
  )
  y += alturaDoTitulo + vao

  discos.slice(0, grade.capas).forEach(({ albumId, titulo: doDisco }, i) => {
    const passo = grade.lado + VAO_DAS_CAPAS
    const x = MARGEM + (i % grade.colunas) * passo
    const alto = y + Math.floor(i / grade.colunas) * passo
    // Quando não cabem todas, a última diz quantas faltam.
    const faltam =
      i === grade.capas - 1 && grade.capas < discos.length
        ? discos.length - i
        : 0
    if (faltam) {
      c.fillStyle = VINIL
      c.fillRect(x, alto, grade.lado, grade.lado)
      c.fillStyle = PAPEL
      c.font = fonteDeCartaz(grade.lado * 0.42)
      c.textAlign = 'center'
      c.fillText(`+${faltam}`, x + grade.lado / 2, alto + grade.lado * 0.65)
      c.textAlign = 'left'
      return
    }
    desenharCapa(c, capas.get(albumId) ?? null, doDisco, x, alto, grade.lado)
    desenharNumero(c, i + 1, x, alto, grade.lado)
  })
  y += alturaDaGrade + vao

  c.fillStyle = PAPEL
  c.font = forte
  linhasDaOrdem.forEach((linha, i) =>
    c.fillText(linha, MARGEM, y + CORPO + i * LINHA),
  )
  desenharMarca(c, altura - MARGEM, site)
}

/** O lugar na ordem, no canto de baixo da capa. */
function desenharNumero(
  c: CanvasRenderingContext2D,
  numero: number,
  x: number,
  y: number,
  lado: number,
) {
  const alto = Math.min(78, Math.max(36, lado * 0.3))
  const margem = lado * 0.06
  c.font = fonteDeCartaz(alto * 0.78)
  const largura = Math.max(alto, c.measureText(`${numero}`).width + alto * 0.4)
  const base = y + lado - margem
  c.fillStyle = MOSTARDA
  c.beginPath()
  c.roundRect(x + margem, base - alto, largura, alto, 8)
  c.fill()
  c.fillStyle = VINIL
  c.textAlign = 'center'
  c.fillText(`${numero}`, x + margem + largura / 2, base - alto * 0.22)
  c.textAlign = 'left'
}

/** Os sulcos sobre "Disco·Teca", como no topo do site, e o endereço ao lado. */
function desenharMarca(
  c: CanvasRenderingContext2D,
  base: number,
  site: string,
) {
  const corpo = 60
  c.font = fonteDeCartaz(corpo)
  c.fillStyle = PAPEL
  c.fillText('DISCO', MARGEM, base)
  const eixo = MARGEM + c.measureText('DISCO').width + 15
  c.fillText('TECA', eixo + 15, base)
  c.fillStyle = MOSTARDA
  c.beginPath()
  c.arc(eixo, base - 21, 7, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = PAPEL
  c.lineCap = 'round'
  for (const [raio, traco] of [
    [56, 5],
    [39, 3.4],
    [24, 3.4],
  ]) {
    c.lineWidth = traco
    c.beginPath()
    c.arc(eixo, base - corpo + 4, raio, Math.PI, 0)
    c.stroke()
  }
  c.font = fonteDeTexto(32)
  c.fillStyle = PAPEL
  c.textAlign = 'right'
  c.fillText(site, LARGURA - MARGEM, base - 4)
  c.textAlign = 'left'
}
