// Arrastar uma linha para outro lugar (decisão 0090), com o mouse ou o dedo.
// Durante o arrasto as linhas só se deslocam na tela; a ordem muda ao soltar.

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as EventoDeToque,
} from 'react'

/** Menos que isto é um toque, e não um arrasto. */
const FOLGA = 6
/** Perto da borda da janela, a página rola sozinha. */
const BORDA = 96
const PASSO = 9
/** Quanto a ordem nova pode levar do banco à tela. */
const ESPERA_MS = 500

/** O lugar de uma linha que andou `desvio`, pelo meio das outras. */
export function lugarDepoisDe(
  meios: readonly number[],
  de: number,
  desvio: number,
): number {
  const meio = meios[de] + desvio
  let lugar = de
  while (lugar < meios.length - 1 && meio > meios[lugar + 1]) lugar++
  while (lugar > 0 && meio < meios[lugar - 1]) lugar--
  return lugar
}

export function usePuxarLinha(
  /** Os ids na ordem da tela: quando ela muda, as linhas voltam ao normal. */
  ordem: readonly string[],
  mover: (de: number, para: number) => Promise<void>,
) {
  const lista = useRef<HTMLOListElement>(null)
  const puxou = useRef(false)
  /** Desiste do arrasto em curso; null quando não há nenhum. */
  const desistir = useRef<(() => void) | null>(null)

  const linhas = () =>
    [...(lista.current?.children ?? [])].filter(
      (l): l is HTMLElement => l instanceof HTMLElement,
    )
  const soltar = () => {
    for (const { style } of linhas()) {
      style.transform = ''
      style.position = ''
      style.zIndex = ''
      style.background = ''
    }
  }
  const chave = ordem.join()
  // A lista mudou por outro caminho no meio do arrasto: as medidas já não valem.
  useLayoutEffect(() => {
    desistir.current?.()
    soltar()
  }, [chave])
  useEffect(() => () => desistir.current?.(), [])

  function pegar(de: number, evento: EventoDeToque<HTMLButtonElement>) {
    // Um segundo dedo não começa outro arrasto.
    if (evento.button !== 0 || desistir.current) return
    puxou.current = false
    const alca = evento.currentTarget
    const todas = linhas()
    const meios = todas.map((l) => {
      const caixa = l.getBoundingClientRect()
      return caixa.top + caixa.height / 2
    })
    const altura = todas[de].offsetHeight
    const inicio = evento.clientY + window.scrollY
    let y = evento.clientY
    let para = de
    let quadro = 0

    function desenhar() {
      const desvio = y + window.scrollY - inicio
      para = lugarDepoisDe(meios, de, desvio)
      todas.forEach((linha, i) => {
        const casa =
          i > de && i <= para ? -altura : i < de && i >= para ? altura : 0
        linha.style.transform = `translateY(${i === de ? desvio : casa}px)`
      })
    }
    function rolar() {
      const passo =
        y < BORDA ? -PASSO : y > window.innerHeight - BORDA ? PASSO : 0
      if (passo !== 0) {
        window.scrollBy(0, passo)
        desenhar()
      }
      quadro = requestAnimationFrame(rolar)
    }
    function andar(e: PointerEvent) {
      y = e.clientY
      if (!puxou.current) {
        if (Math.abs(y + window.scrollY - inicio) < FOLGA) return
        puxou.current = true
        const { style } = todas[de]
        style.position = 'relative'
        style.zIndex = '10'
        style.background = 'var(--superficie-elevada)'
        quadro = requestAnimationFrame(rolar)
      }
      desenhar()
    }
    function parar() {
      desistir.current = null
      cancelAnimationFrame(quadro)
      alca.removeEventListener('pointermove', andar)
      alca.removeEventListener('pointerup', terminar)
      alca.removeEventListener('pointercancel', cancelar)
      alca.removeEventListener('lostpointercapture', cancelar)
    }
    function terminar() {
      parar()
      if (!puxou.current || para === de) soltar()
      // As linhas ficam onde estão até a ordem nova chegar do banco. Se ela não
      // mudar, voltam ao lugar.
      else
        void mover(de, para).then(
          () => setTimeout(() => !desistir.current && soltar(), ESPERA_MS),
          soltar,
        )
    }
    function cancelar() {
      parar()
      // Sem o clique que o zeraria, o próximo Enter na alça não abriria o menu.
      puxou.current = false
      soltar()
    }
    // Com a captura, o dedo pode sair da alça sem soltar a linha.
    alca.setPointerCapture?.(evento.pointerId)
    alca.addEventListener('pointermove', andar)
    alca.addEventListener('pointerup', terminar)
    alca.addEventListener('pointercancel', cancelar)
    alca.addEventListener('lostpointercapture', cancelar)
    desistir.current = cancelar
  }

  return {
    lista,
    pegar,
    /** Vale uma vez: o clique que vem do arrasto não abre o menu. */
    arrastou() {
      const foi = puxou.current
      puxou.current = false
      return foi
    },
  }
}
