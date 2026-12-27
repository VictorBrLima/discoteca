import { useCallback, useEffect, useRef, useState } from 'react'
import { enderecoDaCapa } from '../../componentes/busca/resultados'
import { IconeTocar } from '../../componentes/icones'
import { iniciais, matiz } from '../../dominio/capa'
import { METEORA } from './exemplos'
import { CapaDoExemplo } from './partes'

const SEGUNDOS_POR_FAIXA = 5
/** Quanto a abertura espera a capa chegar antes de começar sem ela. */
const ESPERA_DA_CAPA_MS = 1500

const FAIXAS = METEORA.faixas.length
const CAPA = enderecoDaCapa(METEORA.id, 500)
const MATIZ = matiz(METEORA.titulo)
const raioDaFaixa = (i: number) => 200 - i * 10.5

/** O centro do disco, o eixo do braço e o comprimento dele, no desenho. */
const CENTRO = 215
const EIXO = { x: 478, y: 52 }
const BRACO = 282

/** O ângulo que põe a agulha no sulco da faixa. */
function anguloDoBraco(faixa: number): number {
  const dx = CENTRO - EIXO.x
  const dy = CENTRO - EIXO.y
  const distancia = Math.hypot(dx, dy)
  const raio = raioDaFaixa(faixa)
  const abertura = Math.acos(
    (distancia ** 2 + BRACO ** 2 - raio ** 2) / (2 * distancia * BRACO),
  )
  const graus = ((Math.atan2(dy, dx) - abertura) * 180) / Math.PI
  return ((graus + 540) % 360) - 360
}

const esperar = (ms: number) =>
  new Promise<void>((pronto) => setTimeout(pronto, ms))

function capaCarregada(): Promise<void> {
  return new Promise((pronto) => {
    const imagem = new Image()
    imagem.onload = imagem.onerror = () => pronto()
    imagem.src = CAPA
  })
}

/**
 * O toca-discos da abertura, sem som: a capa aparece, o disco sai dela, a
 * agulha desce e o disco passa de faixa sozinho. Decorativo, menos a pausa.
 */
export function TocaDiscos({ semMovimento }: { semMovimento: boolean }) {
  const toca = useRef<HTMLDivElement>(null)
  const barra = useRef<HTMLElement>(null)
  const jaAbriu = useRef(false)
  const passou = useRef(0)
  const [aberto, setAberto] = useState(semMovimento)
  const [girando, setGirando] = useState(!semMovimento)
  const [aVista, setAVista] = useState(false)
  const [faixa, setFaixa] = useState(0)
  // O <image> do SVG mostraria o ícone de imagem quebrada.
  const [semCapa, setSemCapa] = useState(false)
  const rodando = aberto && girando && aVista

  const abrir = useCallback(async (vale: () => boolean) => {
    await Promise.race([capaCarregada(), esperar(ESPERA_DA_CAPA_MS)])
    if (vale()) await animarAAbertura(toca.current!, vale, setAberto)
  }, [])

  // Só anda à vista. A abertura acontece uma vez, na primeira.
  useEffect(() => {
    const elemento = toca.current
    if (!elemento || !('IntersectionObserver' in window)) {
      setAberto(true)
      return
    }
    let montado = true
    const observador = new IntersectionObserver(
      ([entrada]) => {
        setAVista(entrada.isIntersecting)
        if (!entrada.isIntersecting || jaAbriu.current || semMovimento) return
        jaAbriu.current = true
        void abrir(() => montado)
      },
      { threshold: 0.3 },
    )
    observador.observe(elemento.querySelector('.lp')!)
    return () => {
      montado = false
      jaAbriu.current = false
      observador.disconnect()
    }
  }, [abrir, semMovimento])

  // O tempo da faixa. Numa aba escondida os quadros param, e ele também.
  useEffect(() => {
    if (!rodando) return
    let antes = performance.now()
    let pedido = requestAnimationFrame(function quadro(agora) {
      passou.current += Math.min(100, Math.max(0, agora - antes)) / 1000
      antes = agora
      if (passou.current >= SEGUNDOS_POR_FAIXA) {
        passou.current = 0
        setFaixa((f) => (f + 1) % FAIXAS)
      }
      if (barra.current)
        barra.current.style.transform = `scaleX(${passou.current / SEGUNDOS_POR_FAIXA})`
      pedido = requestAnimationFrame(quadro)
    })
    return () => cancelAnimationFrame(pedido)
  }, [rodando])

  return (
    <div
      ref={toca}
      role="group"
      aria-label={`${METEORA.titulo}, do ${METEORA.artista}`}
      className={`toca ${aberto ? '' : 'abrindo'} ${rodando ? 'girando' : ''}`}
    >
      <svg className="lp" viewBox="0 0 520 430" aria-hidden="true">
        <g className="disco">
          <circle cx={CENTRO} cy={CENTRO} r="212" fill="#16130f" />
          {METEORA.faixas.map((nome, i) => (
            <circle
              key={nome}
              className={`sulco ${i < faixa ? 'tocado' : i === faixa ? 'da-vez' : ''}`}
              cx={CENTRO}
              cy={CENTRO}
              r={raioDaFaixa(i)}
            />
          ))}
          <g className="gira">
            <path
              d="M215 215L128 24A210 210 0 0 1 178 8ZM215 215L302 406A210 210 0 0 1 252 422Z"
              fill="#f2efe8"
              opacity=".09"
            />
            <clipPath id="selo-da-abertura">
              <circle cx={CENTRO} cy={CENTRO} r="58" />
            </clipPath>
            <circle cx={CENTRO} cy={CENTRO} r="58" fill="#e3b23c" />
            {!semCapa && (
              <image
                href={CAPA}
                x="157"
                y="157"
                width="116"
                height="116"
                clipPath="url(#selo-da-abertura)"
                onError={() => setSemCapa(true)}
              />
            )}
          </g>
          <circle cx={CENTRO} cy={CENTRO} r="6" fill="#2f45b5" />
        </g>
        <g className="estojo">
          <rect x="1" y="1" width="428" height="428" rx="4" fill="#16130f" />
          {/* Por baixo da capa, a gerada com as iniciais, como em Iniciais. */}
          <linearGradient id="capa-da-abertura" x2="1" y2="1">
            <stop stopColor={`hsl(${MATIZ} 45% 20%)`} />
            <stop offset="1" stopColor={`hsl(${MATIZ + 50} 50% 28%)`} />
          </linearGradient>
          <rect
            x="3"
            y="3"
            width="424"
            height="424"
            fill="url(#capa-da-abertura)"
          />
          <text
            x="40"
            y="388"
            fontSize="144"
            className="fill-papel font-cartaz font-extrabold"
          >
            {iniciais(METEORA.titulo)}
          </text>
          {!semCapa && (
            <image
              href={CAPA}
              x="3"
              y="3"
              width="424"
              height="424"
              onError={() => setSemCapa(true)}
            />
          )}
          <path
            d="M12 3v424"
            stroke="#fff"
            strokeOpacity=".18"
            strokeWidth="2"
          />
        </g>
        <g className="mesa">
          <circle cx={EIXO.x} cy={EIXO.y} r="34" fill="#29241d" />
          <g
            className="braco"
            style={{ transform: `rotate(${anguloDoBraco(faixa)}deg)` }}
          >
            <path
              d="M478 52H200"
              stroke="#f2efe8"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <rect x="176" y="41" width="40" height="22" rx="4" fill="#f2efe8" />
            <rect x="494" y="38" width="30" height="28" rx="4" fill="#f2efe8" />
          </g>
          <circle cx={EIXO.x} cy={EIXO.y} r="11" fill="#e3b23c" />
        </g>
      </svg>
      <div className="info">
        <div className="agora">
          <div className="capa-da-abertura">
            <CapaDoExemplo disco={METEORA} grande />
          </div>
          <div className="faixa-da-vez">
            <small className="block text-sm text-tinta-suave">
              Faixa {faixa + 1} de {FAIXAS}
            </small>
            <strong className="block text-[18px] leading-tight font-semibold">
              {METEORA.faixas[faixa]}
            </strong>
            <span className="text-tinta-suave max-[900px]:text-sm">
              {METEORA.titulo}, {METEORA.artista}
              <span className="max-[900px]:hidden">, {METEORA.ano}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setGirando(!girando)}
            aria-label={girando ? 'Parar o disco' : 'Girar o disco'}
            className="pausa grid size-11 place-items-center rounded-md hover:bg-superficie"
          >
            {girando ? (
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-5 fill-current"
              >
                <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
              </svg>
            ) : (
              <IconeTocar className="size-5" />
            )}
          </button>
        </div>
        <div className="barra" aria-hidden="true">
          <i ref={barra} />
        </div>
      </div>
    </div>
  )
}

/**
 * A capa entra, o disco sai dela, ela vai para o lado do nome da faixa e a
 * agulha desce: cerca de 4,5 s. No fim, `aoAbrir(true)` põe tudo no lugar.
 */
async function animarAAbertura(
  toca: HTMLElement,
  vale: () => boolean,
  aoAbrir: (aberto: boolean) => void,
) {
  const ACELERA = 'cubic-bezier(.65,0,.35,1)'
  const CHEGA = 'cubic-bezier(.16,1,.3,1)'
  const parte = (classe: string) => toca.querySelector<SVGElement>(classe)!
  const [estojo, disco, mesa, braco] = [
    '.lp .estojo',
    '.lp .disco',
    '.lp .mesa',
    '.lp .braco',
  ].map(parte)
  const desenho = toca.querySelector<SVGSVGElement>('.lp')!
  const matriz = desenho.getScreenCTM?.()?.inverse()
  if (!matriz || !disco.animate) return aoAbrir(true)

  const animacoes: Animation[] = []
  const mover = (
    elemento: Element,
    quadros: Keyframe[],
    duration: number,
    delay: number,
    easing: string,
  ) =>
    animacoes.push(
      elemento.animate(quadros, { duration, delay, easing, fill: 'both' }),
    )
  const limpar = () => animacoes.forEach((animacao) => animacao.cancel())

  // A capa pequena, ao lado da faixa, nas medidas do desenho.
  const destino = toca
    .querySelector('.capa-da-abertura')!
    .getBoundingClientRect()
  const noDesenho = (x: number, y = 0) =>
    new DOMPoint(x, y).matrixTransform(matriz)
  const pousa = noDesenho(destino.left, destino.top)
  const escalaFinal = ((destino.width || 40) * matriz.a) / 428

  // A capa e o disco cabem na coluna: nada passa por cima do texto nem da
  // borda da janela.
  const escala = 0.8
  const lado = 428 * escala
  const inicio = (430 - lado) / 2
  const capaX = Math.max(
    noDesenho(toca.getBoundingClientRect().left).x,
    CENTRO - lado * 0.875,
  )
  const discoX =
    Math.min(
      capaX + lado * 0.75,
      noDesenho(document.documentElement.clientWidth - 8).x - lado,
    ) - inicio
  const noDisco = (x: number) => `translate(${x}px,0) scale(${escala})`
  const naCapa = (x: number, y: number, z: number) =>
    `translate(${x}px,${y}px) scale(${z})`

  estojo.style.transformOrigin = '0 0'
  disco.style.transformOrigin = `${CENTRO}px ${CENTRO}px`
  mover(
    estojo,
    [
      {
        opacity: 0,
        transform: naCapa(inicio + 20, inicio + 20, escala * 0.9),
      },
      { opacity: 1, transform: naCapa(inicio, inicio, escala) },
    ],
    600,
    100,
    CHEGA,
  )
  mover(
    disco,
    [
      { opacity: 0, transform: noDisco(0) },
      { opacity: 1, transform: noDisco(0) },
    ],
    1,
    700,
    'linear',
  )
  await esperar(1000)
  if (!vale()) return limpar()

  mover(
    estojo,
    [
      { transform: naCapa(inicio, inicio, escala) },
      { transform: naCapa(capaX, inicio, escala) },
    ],
    1000,
    0,
    ACELERA,
  )
  mover(
    disco,
    [{ transform: noDisco(0) }, { transform: noDisco(discoX) }],
    1000,
    0,
    ACELERA,
  )
  await esperar(1100)
  if (!vale()) return limpar()

  mover(
    estojo,
    [
      { transform: naCapa(capaX, inicio, escala) },
      destino.width
        ? { transform: naCapa(pousa.x, pousa.y, escalaFinal), opacity: 1 }
        : { transform: naCapa(capaX, 300, 0.1), opacity: 0 },
    ],
    900,
    0,
    ACELERA,
  )
  mover(
    disco,
    [
      { transform: noDisco(discoX) },
      { transform: 'translate(0px,0) scale(1)' },
    ],
    900,
    0,
    ACELERA,
  )
  mover(mesa, [{ opacity: 0 }, { opacity: 1 }], 500, 500, 'linear')
  mover(
    braco,
    [
      { transform: 'rotate(-92deg)' },
      { transform: 'rotate(-92deg)', offset: 0.45 },
      { transform: braco.style.transform },
    ],
    1900,
    500,
    ACELERA,
  )
  await esperar(2450)
  if (!vale()) return limpar()

  // O estado final é o do CSS; soltas, as animações não deixam nada para trás.
  braco.style.transition = 'none'
  aoAbrir(true)
  requestAnimationFrame(() => {
    limpar()
    braco.getBoundingClientRect()
    braco.style.transition = ''
    acelerarOGiro(toca.querySelector('.gira')!)
  })
}

/** O disco não começa a girar de uma vez: pega velocidade em 1,4 s. */
function acelerarOGiro(disco: Element) {
  const giro = disco.getAnimations()[0]
  if (!giro) return
  const inicio = performance.now()
  requestAnimationFrame(function quadro(agora) {
    const quanto = Math.min(1, Math.max(0.05, (agora - inicio) / 1400))
    giro.playbackRate = quanto
    if (quanto < 1) requestAnimationFrame(quadro)
  })
}
