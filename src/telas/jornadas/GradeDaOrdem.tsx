// A ordem dos discos de uma jornada (decisão 0089): cada capa tem o número do
// lugar dela. Arrastar a capa, digitar o número e as setas do teclado fazem a
// mesma coisa.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Capa } from '../../componentes/Capa'
import { IconePegar } from '../../componentes/icones'
import type { DiscoDaJornadaPropria } from '../../dados/banco'
import { levarAoLugar } from '../../dominio/jornadasProprias'
import { MotivoDoDisco } from './MotivoDoDisco'

/** Com o dedo, quanto segurar a capa: menos que isso é rolar a página. */
const SEGURAR_MS = 220
/** Perto da borda da janela, com as barras dela, a página rola sozinha. */
const BORDA = 140
const ROLAGEM = 9

const semMovimento = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true

const animar = (
  elemento: HTMLElement,
  quadros: Keyframe[],
  duracao: number,
) => {
  if (!semMovimento())
    elemento.animate?.(quadros, {
      duration: duracao,
      easing: 'cubic-bezier(.16,1,.3,1)',
    })
}

interface Arrasto {
  id: string
  /** Os ids na ordem que a tela mostra enquanto o dedo não solta. */
  ordem: string[]
}

export function GradeDaOrdem({
  discos,
  aoMudar,
  aoEscrever,
}: {
  discos: readonly DiscoDaJornadaPropria[]
  aoMudar: (discos: DiscoDaJornadaPropria[]) => void
  aoEscrever: (albumId: string, motivo: string) => void
}) {
  const itens = useRef(new Map<string, HTMLLIElement>())
  const lugares = useRef(new Map<string, { x: number; y: number }>())
  const ordemVista = useRef('')
  /** Os discos de agora: um número ou um motivo pode mudar com o dedo na capa. */
  const atuais = useRef(discos)
  /** Põe a capa presa embaixo do dedo; só existe durante o arrasto. */
  const seguir = useRef<(() => void) | undefined>(undefined)
  const encerrar = useRef<(() => void) | undefined>(undefined)
  /** Quem mudou de lugar pelo número ou pelas setas. */
  const chegou = useRef<{ id: string; focar: boolean } | undefined>(undefined)
  const [arrasto, setArrasto] = useState<Arrasto>()
  const [andou, setAndou] = useState('')

  const ordem = arrasto?.ordem ?? discos.map((d) => d.albumId)

  // Cada capa desliza do lugar antigo ao novo. offsetLeft não conta o
  // transform, então a capa presa ao dedo não atrapalha a medida.
  useLayoutEffect(() => {
    const vista = ordem.join()
    atuais.current = discos
    // Só aqui, e não na ref do item, que o React solta a cada desenho.
    for (const id of lugares.current.keys())
      if (!itens.current.has(id)) lugares.current.delete(id)
    const mudou = ordemVista.current !== '' && ordemVista.current !== vista
    ordemVista.current = vista
    for (const [id, item] of itens.current) {
      const antes = lugares.current.get(id)
      const agora = { x: item.offsetLeft, y: item.offsetTop }
      lugares.current.set(id, agora)
      if (!mudou || !antes || id === arrasto?.id) continue
      const [x, y] = [antes.x - agora.x, antes.y - agora.y]
      if (x || y)
        animar(
          item,
          [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }],
          260,
        )
    }
    seguir.current?.()
    const { current: quem } = chegou
    if (!mudou || !quem) return
    chegou.current = undefined
    const item = itens.current.get(quem.id)
    const capa = item?.querySelector<HTMLElement>('[data-capa]')
    if (!item || !capa) return
    // O React pode ter movido o elemento, e o foco cai.
    if (quem.focar) item.querySelector('button')?.focus()
    item.scrollIntoView?.({ block: 'nearest' })
    animar(
      capa,
      [
        { boxShadow: '0 0 0 4px var(--destaque)' },
        { boxShadow: '0 0 0 4px transparent' },
      ],
      1200,
    )
  })

  useEffect(() => () => encerrar.current?.(), [])

  function levar(id: string, lugar: number, focar: boolean) {
    const de = discos.findIndex((d) => d.albumId === id)
    const para = Math.max(0, Math.min(discos.length - 1, lugar))
    if (de === para) return
    chegou.current = { id, focar }
    aoMudar(levarAoLugar(discos, de, para))
    setAndou(`${discos[de].titulo} agora é o ${para + 1}º de ${discos.length}.`)
  }

  function pegar(evento: React.PointerEvent, id: string) {
    const item = itens.current.get(id)
    if (evento.button !== 0 || !item || seguir.current || discos.length < 2)
      return
    const toque = evento.pointerType !== 'mouse'
    const { pointerId } = evento
    const inicio = { x: evento.clientX, y: evento.clientY }
    let dedo = inicio
    let ids: string[] = []
    let folga = { x: 0, y: 0 }
    let ativo = false
    let quadro = 0
    // O número que estava sendo digitado vale antes do arrasto.
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur()

    const acompanhar = () => {
      item.style.transform = 'none'
      const { left, top } = item.getBoundingClientRect()
      item.style.transform = `translate(${dedo.x - folga.x - left}px,${dedo.y - folga.y - top}px)`
    }
    const trocarComQuemEstaEmbaixo = () => {
      const alvo = [...itens.current].find(([outro, elemento]) => {
        if (outro === id || elemento.getAnimations?.().length) return false
        const r = elemento.getBoundingClientRect()
        return (
          dedo.x > r.left &&
          dedo.x < r.right &&
          dedo.y > r.top &&
          dedo.y < r.bottom
        )
      })
      if (!alvo) return
      ids = levarAoLugar(ids, ids.indexOf(id), ids.indexOf(alvo[0]))
      setArrasto({ id, ordem: ids })
    }
    // A cada quadro, e não só quando o dedo anda: parado na borda, ele rola.
    const rodar = () => {
      if (dedo.y < BORDA) window.scrollBy(0, -ROLAGEM)
      else if (dedo.y > window.innerHeight - BORDA) window.scrollBy(0, ROLAGEM)
      trocarComQuemEstaEmbaixo()
      acompanhar()
      quadro = requestAnimationFrame(rodar)
    }
    const comecar = () => {
      ativo = true
      ids = atuais.current.map((d) => d.albumId)
      const { left, top } = item.getBoundingClientRect()
      folga = { x: inicio.x - left, y: inicio.y - top }
      seguir.current = acompanhar
      setArrasto({ id, ordem: ids })
      if (toque) navigator.vibrate?.(12)
      rodar()
    }
    const espera = toque ? setTimeout(comecar, SEGURAR_MS) : undefined

    const mover = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      dedo = { x: e.clientX, y: e.clientY }
      if (ativo) return
      const andou = Math.hypot(dedo.x - inicio.x, dedo.y - inicio.y)
      if (toque) {
        if (andou > 8) limpar()
      } else if (andou > 3) comecar()
    }
    const segurarRolagem = (e: TouchEvent) => {
      if (ativo && e.cancelable) e.preventDefault()
    }
    const limpar = () => {
      clearTimeout(espera)
      cancelAnimationFrame(quadro)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', desistir)
      window.removeEventListener('touchmove', segurarRolagem)
      seguir.current = undefined
      encerrar.current = undefined
      const de = item.style.transform
      item.style.transform = ''
      if (de) animar(item, [{ transform: de }, { transform: 'none' }], 200)
    }
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      const arrastou = ativo
      limpar()
      if (!arrastou) return
      setArrasto(undefined)
      const lugar = ids.indexOf(id)
      const { current: discos } = atuais
      const de = discos.findIndex((d) => d.albumId === id)
      if (lugar === de) return
      const porId = new Map(discos.map((d) => [d.albumId, d]))
      aoMudar(ids.map((um) => porId.get(um)!))
      setAndou(
        `${discos[de].titulo} agora é o ${lugar + 1}º de ${discos.length}.`,
      )
    }
    /** O sistema tomou o gesto: a ordem fica como estava. */
    const desistir = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      limpar()
      setArrasto(undefined)
    }
    encerrar.current?.()
    encerrar.current = limpar
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', desistir)
    window.addEventListener('touchmove', segurarRolagem, { passive: false })
  }

  return (
    <>
      <p role="status" className="sr-only">
        {andou}
      </p>
      <ol
        aria-label="Ordem dos discos"
        className={`relative grid grid-cols-4 gap-x-6 gap-y-8 max-[1000px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-x-3.5 max-[760px]:gap-y-6 ${arrasto ? 'cursor-grabbing select-none' : ''}`}
      >
        {discos.map((disco) => {
          const { albumId, titulo } = disco
          const lugar = ordem.indexOf(albumId)
          const preso = arrasto?.id === albumId
          return (
            <li
              key={albumId}
              ref={(elemento) => {
                if (elemento) itens.current.set(albumId, elemento)
                else itens.current.delete(albumId)
              }}
              // Só a ordem visual muda durante o arrasto: tirar do lugar o
              // elemento preso ao dedo faria o navegador soltar o gesto.
              style={arrasto && { order: lugar }}
              className={`min-w-0 ${preso ? 'relative z-10' : ''}`}
            >
              <div
                data-capa
                className={`relative rounded-sm ${preso ? 'shadow-dialogo outline-3 outline-destaque' : ''}`}
              >
                <Capa
                  titulo={titulo}
                  releaseGroup={albumId}
                  grande
                  className="w-full"
                />
                <button
                  type="button"
                  aria-label={`Mover ${titulo}`}
                  aria-description="Arraste, ou use as setas do teclado."
                  onPointerDown={(e) => pegar(e, albumId)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    const passo = {
                      ArrowUp: -1,
                      ArrowLeft: -1,
                      ArrowDown: 1,
                      ArrowRight: 1,
                    }[e.key]
                    if (!passo) return
                    e.preventDefault()
                    levar(albumId, lugar + passo, true)
                  }}
                  className="absolute inset-0 flex cursor-grab items-end justify-end rounded-sm p-2 [-webkit-touch-callout:none] select-none active:cursor-grabbing"
                >
                  <span className="grid size-9 place-items-center rounded-sm bg-vinil/80 text-papel">
                    <IconePegar className="size-5" />
                  </span>
                </button>
                <NumeroDoLugar
                  titulo={titulo}
                  lugar={lugar + 1}
                  aoMudar={(n) => levar(albumId, n - 1, false)}
                />
              </div>
              <p className="mt-2.5 line-clamp-2 leading-snug font-semibold break-words">
                {titulo}
              </p>
              <p className="mt-0.5 line-clamp-2 text-sm break-words text-tinta-suave">
                {disco.artista}
                {disco.ano !== null && ` · ${disco.ano}`}
              </p>
              <MotivoDoDisco
                titulo={titulo}
                motivo={disco.motivo ?? ''}
                aoEscrever={(motivo) => aoEscrever(albumId, motivo)}
              />
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** O número sobre a capa: tocar e digitar leva o disco para o lugar. */
function NumeroDoLugar({
  titulo,
  lugar,
  aoMudar,
}: {
  titulo: string
  /** A partir de 1. */
  lugar: number
  aoMudar: (lugar: number) => void
}) {
  // Só existe enquanto a pessoa digita.
  const [texto, setTexto] = useState<string>()

  function terminar() {
    const numero = Number.parseInt(texto ?? '', 10)
    setTexto(undefined)
    if (!Number.isNaN(numero)) aoMudar(numero)
  }

  return (
    <input
      inputMode="numeric"
      autoComplete="off"
      maxLength={3}
      aria-label={`Lugar de ${titulo}`}
      value={texto ?? lugar}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
      onBlur={terminar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          terminar()
        } else if (e.key === 'Escape') setTexto(undefined)
      }}
      className="absolute bottom-2 left-2 size-[52px] rounded-sm bg-mostarda text-center font-cartaz text-[28px] leading-none font-extrabold text-vinil tabular-nums focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-tinta"
    />
  )
}
