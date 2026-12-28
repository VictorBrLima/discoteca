import { memo, useRef, type ReactNode } from 'react'
import { PeDoTrecho } from './partes'
import { entre, misturar, suave, useTrechoPreso } from './rolagem'

/** Cada palavra acende sozinha com a rolagem. */
function Palavras({ children }: { children: string }) {
  return children.split(' ').map((palavra, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span className="palavra">{palavra}</span>
    </span>
  ))
}

const Linha = ({ children }: { children: ReactNode }) => (
  <span className="linha">{children}</span>
)

/**
 * "Toda música carrega histórias": as palavras acendem, e um disco rola até o
 * fim da frase, larga o selo e vira o logotipo.
 */
export const Frase = memo(function Frase({
  semMovimento,
}: {
  semMovimento: boolean
}) {
  const trecho = useRef<HTMLDivElement>(null)
  const marca = useRef<HTMLSpanElement>(null)

  useTrechoPreso(
    trecho,
    (p) => {
      const palavras = trecho.current!.querySelectorAll<HTMLElement>('.palavra')
      palavras.forEach((palavra, i) =>
        palavra.style.setProperty(
          '--o',
          String(
            misturar(0.16, 1, entre((p / 0.5) * palavras.length - i, 0, 2)),
          ),
        ),
      )
      if (marca.current) rolarAMarca(marca.current, p)
    },
    semMovimento,
  )

  return (
    <div
      ref={trecho}
      className="preso"
      style={{ '--curso': '150svh' } as React.CSSProperties}
    >
      <div className="fixo">
        <PeDoTrecho para="obra" />
        <div className="conteudo">
          <div className="frase">
            <p>
              <Linha>
                <Palavras>Toda música carrega histórias.</Palavras>
              </Linha>{' '}
              <Linha>
                <Palavras>A de quem gravou.</Palavras>
              </Linha>{' '}
              <Linha>
                <Palavras>A de quem ouviu.</Palavras>
              </Linha>{' '}
              <Linha>
                <Palavras>A sua começa</Palavras>{' '}
                <span className="palavra">
                  <span className="text-destaque">aqui</span>,
                </span>
              </Linha>{' '}
              <span className="linha fecho">
                <span className="palavra">na</span>{' '}
                <span
                  ref={marca}
                  role="img"
                  aria-label="Discoteca"
                  className="marca"
                >
                  <svg
                    viewBox="0 0 100 52"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path
                      pathLength="1"
                      d="M3 50A47 47 0 0 1 97 50A47 47 0 0 1 3 50"
                      strokeWidth="4"
                    />
                    <path
                      pathLength="1"
                      d="M17 50A33 33 0 0 1 83 50A33 33 0 0 1 17 50"
                      strokeWidth="2.8"
                    />
                    <path
                      pathLength="1"
                      d="M30 50A20 20 0 0 1 70 50A20 20 0 0 1 30 50"
                      strokeWidth="2.8"
                    />
                  </svg>
                  <span>Disco</span>
                  <i />
                  <span>Teca</span>
                </span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
})

/** A altura do selo, de 1 (no centro do disco) a 0: cai e pinga duas vezes. */
function alturaDoSelo(t: number): number {
  const pingo = (inicio: number, fim: number, altura: number) =>
    altura * (1 - ((2 * (t - inicio)) / (fim - inicio) - 1) ** 2)
  if (t < 0.46) return 1 - (t / 0.46) ** 2
  if (t < 0.78) return pingo(0.46, 0.78, 0.3)
  return pingo(0.78, 1, 0.1)
}

/**
 * Uma coisa de cada vez: o disco vem rolando, para no lugar, se fecha em
 * semicírculo, larga o selo, que pinga, e as palavras sobem.
 */
function rolarAMarca(marca: HTMLElement, p: number) {
  const [arcos, disco, selo, teca] = [...marca.children] as HTMLElement[]
  const raio = parseFloat(getComputedStyle(marca).fontSize) * 2.07 * 0.47
  const lugar = marca.getBoundingClientRect()
  // Vem de fora da janela.
  const falta =
    (window.innerWidth - (lugar.left + lugar.right) / 2 + raio * 1.3) *
    (1 - suave(entre(p, 0.42, 0.64)))
  const queda = entre(p, 0.72, 0.9)
  const visivel = p > 0.42 ? '' : 'hidden'

  arcos.style.visibility = visivel
  arcos.style.transform = `translateX(calc(-50% + ${falta}px)) rotate(${falta / raio}rad)`
  // O traço vai em números prontos: o Firefox recusa calc() sem unidade aqui,
  // e os círculos ficariam inteiros. A fresta também deixa ver o giro.
  const sobra = 0.21 * (1 - suave(entre(p, 0.63, 0.75)))
  arcos.style.strokeDasharray = `${(0.5 + 2 * sobra).toFixed(4)} ${(0.5 - 2 * sobra).toFixed(4)}`
  arcos.style.strokeDashoffset = sobra.toFixed(4)

  // O selo cai do centro do disco: é o ponto do logotipo.
  selo.style.visibility = visivel
  selo.style.transform = `translate(calc(${falta}px - ${0.17 * (1 - queda)}em), ${-0.72 * alturaDoSelo(queda)}em)`
  ;[disco, teca].forEach((palavra, i) => {
    const chegou = suave(entre(p, 0.81 + i * 0.04, 0.91 + i * 0.04))
    palavra.style.opacity = String(chegou)
    palavra.style.transform = `translateY(${(1 - chegou) * 0.42}em)`
  })
}
