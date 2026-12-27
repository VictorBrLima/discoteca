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
      style={{ '--curso': '250svh' } as React.CSSProperties}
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

function rolarAMarca(marca: HTMLElement, p: number) {
  const [arcos, disco, selo, teca] = [...marca.children] as HTMLElement[]
  const raio = parseFloat(getComputedStyle(marca).fontSize) * 2.07 * 0.47
  const lugar = marca.getBoundingClientRect()
  // Vem de fora da janela, rolando, e abre em arcos ao chegar.
  const falta =
    (window.innerWidth - (lugar.left + lugar.right) / 2 + raio * 1.3) *
    (1 - suave(entre(p, 0.46, 0.72)))
  const abre = suave(entre(p, 0.7, 0.84))
  const queda = entre(p, 0.74, 0.88)
  const visivel = p > 0.46 ? '' : 'hidden'

  arcos.style.visibility = visivel
  arcos.style.transform = `translateX(calc(-50% + ${falta}px)) rotate(${falta / raio}rad)`
  arcos.style.setProperty('--e', String(0.21 * (1 - abre)))

  // O selo cai do centro do disco e quica: é o ponto do logotipo.
  const caiu =
    queda < 0.7
      ? (queda / 0.7) ** 2
      : 1 - 0.12 * Math.sin(((queda - 0.7) / 0.3) * Math.PI)
  selo.style.visibility = visivel
  selo.style.transform = `translate(calc(${falta}px - ${0.17 * (1 - queda)}em), ${-0.72 * (1 - caiu)}em)`
  ;[disco, teca].forEach((palavra, i) => {
    const chegou = suave(entre(p, 0.72 + i * 0.05, 0.84 + i * 0.05))
    palavra.style.opacity = String(chegou)
    palavra.style.transform = `translateY(${(1 - chegou) * 0.42}em)`
  })
}
