// A animação da abertura do app (decisão 0105): o disco vem rolando, se abre
// em semicírculo, larga a bola, que pinga, e as palavras sobem; o azul sai da
// bola, toma a tela, e a marca vai para o alto, à esquerda.

import { alturaDoSelo } from '../apresentacao/alturaDoSelo'
import { entre, suave } from '../apresentacao/rolagem'

/** O corpo da marca no meio da tela e, depois, no alto. */
const GRANDE = 66
const PEQUENA = 20
/** Onde ela pousa: a margem do conteúdo e o topo das letras. */
const POUSO = { x: 20, y: 48 }
/** No meio da tela, desce um pouco: os sulcos ficam acima das letras. */
const DESCIDA = 24
/** Quando o azul começa a recuar, e a primeira tela, a subir. */
const REVELA_MS = 3500
const FIM_MS = 3700

export interface Cena {
  palco: HTMLElement
  azul: HTMLElement
  marca: HTMLElement
}

export function pousarAMarca({ marca }: Cena) {
  for (const parte of [...marca.children] as HTMLElement[])
    parte.removeAttribute('style')
  marca.style.transform = `translate(${POUSO.x}px, ${POUSO.y}px) scale(${PEQUENA / GRANDE})`
}

/**
 * Toca a animação e chama `aoRevelar` quando o azul cobre a tela. Devolve como
 * parar.
 */
export function tocar(cena: Cena, aoRevelar: () => void): () => void {
  const { palco, azul, marca } = cena
  const [arcos, disco, bola, teca] = [...marca.children] as HTMLElement[]
  const largura = palco.clientWidth
  const altura = palco.clientHeight
  const raio = GRANDE * 2.07 * 0.47
  // A bola viaja no centro do disco e cai no lugar dela, entre as palavras.
  const meio = {
    x: bola.offsetLeft + bola.offsetWidth / 2 - marca.offsetWidth / 2,
    y: bola.offsetTop + bola.offsetHeight / 2,
  }
  const ateOCentro = {
    x: -meio.x,
    y: (-1.15 + 2.07 * 0.52 * 0.9615) * GRANDE - meio.y,
  }
  const inicio = {
    x: (largura - marca.offsetWidth) / 2,
    y: (altura - marca.offsetHeight) / 2 + DESCIDA,
  }
  let revelou = false

  function desenhar(ms: number) {
    const chegada = 1 - (1 - entre(ms, 150, 1150)) ** 3
    const falta = (largura / 2 + raio * 1.3) * (1 - chegada)
    const giro = falta / raio + (1 - suave(entre(ms, 150, 1500))) * 5
    arcos.style.transform = `translateX(calc(-50% + ${falta}px)) rotate(${giro}rad)`
    // Em números, e não com calc(): o Firefox não anima o tracejado de outro
    // jeito.
    const sobra = 0.21 * (1 - suave(entre(ms, 1250, 1700)))
    arcos.style.strokeDasharray = `${(0.5 + 2 * sobra).toFixed(4)} ${(0.5 - 2 * sobra).toFixed(4)}`
    arcos.style.strokeDashoffset = sobra.toFixed(4)

    const queda = entre(ms, 1600, 2350)
    bola.style.transform = `translate(${falta + ateOCentro.x * (1 - queda)}px, ${ateOCentro.y * alturaDoSelo(queda)}px)`
    ;[disco, teca].forEach((palavra, i) => {
      const chegou = suave(entre(ms, 2130 + i * 130, 2520 + i * 130))
      palavra.style.opacity = String(chegou)
      palavra.style.transform = `translateY(${(1 - chegou) * 0.42}em)`
    })

    if (!revelou) {
      const aberto = entre(ms, 2850, 3350) ** 2
      azul.style.clipPath = `circle(${aberto * Math.hypot(largura, altura) * 0.75}px at ${largura / 2 + meio.x}px ${inicio.y + meio.y}px)`
    }
    const subida = suave(entre(ms, 3100, 3650))
    const escala = 1 + (PEQUENA / GRANDE - 1) * subida
    marca.style.transform = `translate(${inicio.x + (POUSO.x - inicio.x) * subida}px, ${inicio.y + (POUSO.y - inicio.y) * subida}px) scale(${escala})`
  }

  let comeco: number | undefined
  let quadro = 0
  function passo(agora: number) {
    comeco ??= agora
    const ms = agora - comeco
    desenhar(ms)
    if (ms >= REVELA_MS && !revelou) {
      revelou = true
      aoRevelar()
    }
    if (ms < FIM_MS) quadro = requestAnimationFrame(passo)
    else pousarAMarca(cena)
  }
  desenhar(0)
  quadro = requestAnimationFrame(passo)
  return () => cancelAnimationFrame(quadro)
}
