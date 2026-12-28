// A rolagem conta a história da página inicial (decisão 0069): cada trecho
// preso à janela recebe de 0 a 1 quanto já passou, e desenha a cena daquele
// ponto direto nos elementos, sem passar pelo estado do React.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from 'react'

/** A altura do topo fixo; a mesma de `--topo` no apresentacao.css. */
export const TOPO = 72

/** Onde x está entre a e b, de 0 a 1. */
export const entre = (x: number, a = 0, b = 1): number =>
  Math.min(1, Math.max(0, (x - a) / (b - a)))

/** Começa e termina devagar. */
export const suave = (x: number): number => x * x * (3 - 2 * x)

export const misturar = (a: number, b: number, t: number): number =>
  a + (b - a) * t

const MENOS_MOVIMENTO = '(prefers-reduced-motion: reduce)'

/** A pessoa pediu menos movimento, ou o navegador não sabe dizer. */
export function useSemMovimento(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia?.(MENOS_MOVIMENTO)
      consulta?.addEventListener('change', avisar)
      return () => consulta?.removeEventListener('change', avisar)
    },
    () => window.matchMedia?.(MENOS_MOVIMENTO).matches ?? true,
  )
}

/**
 * Chama `desenhar` a cada quadro com rolagem; enquanto ele devolver true,
 * chama de novo no quadro seguinte. Devolve como pedir um quadro à parte.
 */
function useQuadro(desenhar: () => boolean, parado: boolean): () => void {
  const atual = useRef(desenhar)
  const pedir = useRef(() => {})
  useLayoutEffect(() => {
    atual.current = desenhar
  })
  // Antes da primeira pintura: nada aparece pronto para depois sumir.
  useLayoutEffect(() => {
    if (parado) return
    let pedido = 0
    const quadro = () => {
      pedido = 0
      if (atual.current()) rolou()
    }
    const rolou = () => {
      pedido ||= requestAnimationFrame(quadro)
    }
    pedir.current = rolou
    quadro()
    window.addEventListener('scroll', rolou, { passive: true })
    window.addEventListener('resize', rolou)
    return () => {
      pedir.current = () => {}
      cancelAnimationFrame(pedido)
      window.removeEventListener('scroll', rolou)
      window.removeEventListener('resize', rolou)
    }
  }, [parado])
  return useCallback(() => pedir.current(), [])
}

/**
 * Um trecho preso: `pintar` recebe o progresso, que alcança a rolagem aos
 * poucos. `irAte` rola até um ponto dele e já o desenha, sem o caminho.
 */
export function useTrechoPreso(
  trecho: RefObject<HTMLElement | null>,
  pintar: (progresso: number) => void,
  parado: boolean,
): { irAte: (ponto: number, comportamento?: ScrollBehavior) => void } {
  const progresso = useRef<number | undefined>(undefined)
  /** Quanto a página rola com o trecho preso; nunca 0, para dividir. */
  const curso = (elemento: HTMLElement) =>
    Math.max(
      1,
      elemento.offsetHeight -
        (elemento.firstElementChild as HTMLElement).offsetHeight,
    )

  const pedir = useQuadro(() => {
    const elemento = trecho.current
    if (!elemento) return false
    const alvo = entre(
      (TOPO - elemento.getBoundingClientRect().top) / curso(elemento),
    )
    const antes = progresso.current ?? alvo
    const agora =
      Math.abs(alvo - antes) < 0.0006 ? alvo : antes + (alvo - antes) * 0.22
    if (agora !== progresso.current) {
      progresso.current = agora
      pintar(agora)
    }
    return agora !== alvo
  }, parado)

  const irAte = useCallback(
    (ponto: number, comportamento: ScrollBehavior = 'instant') => {
      const elemento = trecho.current
      if (!elemento) return
      const topo = elemento.getBoundingClientRect().top + window.scrollY
      window.scrollTo({
        top: topo - TOPO + curso(elemento) * ponto,
        behavior: comportamento,
      })
      if (comportamento === 'instant') progresso.current = undefined
      pedir()
    },
    [trecho, pedir],
  )
  return { irAte }
}

/** O que entra em cena ao aparecer na janela: `pintar` mede e desenha. */
export function useEntrada(
  elemento: RefObject<HTMLElement | null>,
  pintar: (elemento: HTMLElement) => void,
  parado: boolean,
) {
  useQuadro(() => {
    if (elemento.current) pintar(elemento.current)
    return false
  }, parado)
}

/** Quanto do alto do elemento já subiu na janela, entre as frações a e b. */
export function subida(elemento: Element, a: number, b: number): number {
  const altura = window.innerHeight
  return entre(
    altura - elemento.getBoundingClientRect().top,
    altura * a,
    altura * b,
  )
}

/** Põe `--o`, a presença de cada item, um depois do outro. */
export function aparecerEmFila(
  itens: Iterable<HTMLElement>,
  posicao: number,
  duracao: number,
) {
  let i = 0
  for (const item of itens)
    item.style.setProperty(
      '--o',
      String(suave(entre(posicao - i++, 0, duracao))),
    )
}

/**
 * O que está fora da vez não recebe o toque, mas continua na página para o
 * teclado e o leitor de tela: ao receber o foco, `trazerAoFocar` o mostra.
 */
export function aceitarToque(elemento: HTMLElement, aceita: boolean) {
  elemento.style.pointerEvents = aceita ? '' : 'none'
}

/** No `onFocus` do que troca na cena: leva a rolagem ao ponto dele. */
export function trazerAoFocar(
  { currentTarget }: { currentTarget: HTMLElement },
  irAte: (ponto: number) => void,
  ponto: number,
) {
  if (currentTarget.style.pointerEvents === 'none') irAte(ponto)
}

/** As falas de uma cena, uma no lugar da outra; `cortes`, onde trocam. */
export function trocarFalas(
  falas: readonly HTMLElement[],
  cortes: readonly number[],
  progresso: number,
) {
  falas.forEach((fala, i) => {
    const entra =
      i === 0 ? 1 : entre(progresso, cortes[i - 1] - 0.02, cortes[i - 1] + 0.03)
    const sai =
      i < cortes.length
        ? entre(progresso, cortes[i] - 0.05, cortes[i] - 0.01)
        : 0
    const presenca = entra * (1 - sai)
    fala.style.opacity = String(presenca)
    fala.style.transform = `translateY(${(1 - entra) * 36 - sai * 36}px)`
    aceitarToque(fala, presenca > 0.5)
  })
}

/**
 * Aciona uma vez, quando o elemento aparece na janela; `antes`, a distância
 * em que já conta ("100%", uma janela).
 */
export function useAoAparecer(
  elemento: RefObject<Element | null>,
  acao: () => void,
  ligado: boolean,
  antes = '0px',
) {
  const atual = useRef(acao)
  useLayoutEffect(() => {
    atual.current = acao
  })
  useEffect(() => {
    if (!ligado || !elemento.current || !('IntersectionObserver' in window))
      return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return
        observador.disconnect()
        atual.current()
      },
      { rootMargin: antes },
    )
    observador.observe(elemento.current)
    return () => observador.disconnect()
  }, [elemento, ligado, antes])
}
