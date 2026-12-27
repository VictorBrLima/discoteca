import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { EstrelasInterativas } from '../../componentes/Estrelas'
import { textoDaMedia } from '../../dominio/registro'
import { OK_COMPUTER, RESENHA_DE_EXEMPLO } from './exemplos'
import { irParaAParte } from './irPara'
import { CapaDoExemplo, PeDoTrecho } from './partes'
import {
  entre,
  misturar,
  suave,
  trazerAoFocar,
  trocarFalas,
  useTrechoPreso,
} from './rolagem'
import type { Experiencia } from './useExperiencia'

/** Onde uma fala dá lugar à outra. */
const CORTES = [0.27, 0.5, 0.74]
/** O ponto da cena em que as estrelas estão à vista. */
const PONTO_DA_NOTA = 0.55

/** O disco sai da capa, toca, recebe a nota e a resenha. */
export function CenaDoDisco({
  experiencia,
  semMovimento,
  aoIrANota,
}: {
  experiencia: Experiencia
  semMovimento: boolean
  /** Recebe como levar à fala da nota, para o botão da parte seguinte. */
  aoIrANota: (ir: () => void) => void
}) {
  const trecho = useRef<HTMLDivElement>(null)
  const estrelas = useRef<HTMLDivElement>(null)
  const [vez, setVez] = useState(0)
  const { nota, notaPropria, resenha, resenhaPropria } = experiencia
  const textoDaNota = nota === undefined ? '–' : textoDaMedia(nota)

  const { irAte } = useTrechoPreso(
    trecho,
    (p) => {
      const cena = trecho.current!
      desenharOPalco(cena, p)
      trocarFalas([...cena.querySelectorAll<HTMLElement>('.fala')], CORTES, p)
      setVez(CORTES.filter((corte) => p >= corte).length)
      experiencia.passarOExemplo(p)
    },
    semMovimento,
  )
  // Parada, a cena mostra o fim: o disco na mesa, com a agulha.
  useLayoutEffect(() => {
    if (semMovimento) desenharOPalco(trecho.current!, 1)
  }, [semMovimento])

  const irANota = () => {
    if (semMovimento) estrelas.current?.scrollIntoView({ block: 'center' })
    else irAte(PONTO_DA_NOTA)
    // A fala da nota só recebe o foco depois de desenhada.
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        estrelas.current
          ?.querySelector<HTMLElement>('[role=slider]')
          ?.focus({ preventScroll: true }),
      ),
    )
  }
  useEffect(() => aoIrANota(irANota))

  return (
    <div
      ref={trecho}
      id="cena-do-disco"
      className="preso chao"
      style={{ '--curso': '290svh' } as React.CSSProperties}
    >
      <div className="fixo">
        <PeDoTrecho passos={4} vez={vez} para="abre" />
        <div className="cena conteudo">
          <div className="falas">
            <div className="fala">
              <h2>Tire o disco da capa</h2>
              <p className="subtitulo">
                Agora é a vez de OK Computer, o terceiro da fila do Radiohead.
              </p>
            </div>
            <div
              className="fala"
              onFocus={(evento) => trazerAoFocar(evento, irAte, 0.4)}
            >
              <h2>Ouça do começo ao fim</h2>
              <p className="subtitulo">
                Um toque abre o disco no Spotify. A crítica espera a sua
                opinião.
              </p>
              <a
                href={OK_COMPUTER.spotify}
                target="_blank"
                rel="noreferrer"
                className={`mt-4 no-underline ${BOTAO_SECUNDARIO}`}
              >
                Abrir no Spotify
              </a>
            </div>
            <div
              className="fala"
              onFocus={(evento) => trazerAoFocar(evento, irAte, PONTO_DA_NOTA)}
            >
              <h2>Dê a sua nota</h2>
              <p id="nota-de-experiencia" className="subtitulo">
                Quanto vale OK Computer para você? Toque nas estrelas.
              </p>
              <div
                ref={estrelas}
                className="mt-2 flex flex-wrap items-center gap-x-[18px]"
              >
                <EstrelasInterativas
                  valor={nota}
                  // Tocar na nota de exemplo a faz sua, em vez de tirá-la.
                  aoMudar={(nova) =>
                    experiencia.darNota(
                      nova ?? (notaPropria ? undefined : nota),
                    )
                  }
                  rotuladoPor="nota-de-experiencia"
                  tamanho={48}
                />
                <span
                  aria-hidden="true"
                  className="min-w-[1.6em] font-cartaz text-[44px] leading-none font-bold"
                >
                  {textoDaNota}
                </span>
              </div>
              {notaPropria ? (
                <button
                  type="button"
                  onClick={() => irParaAParte('abre')}
                  className={`mt-4 ${BOTAO_SECUNDARIO}`}
                >
                  Ver a crítica
                </button>
              ) : (
                <small className="mt-2.5 block text-sm text-tinta-suave">
                  {nota === undefined
                    ? 'Só para experimentar: nada fica guardado aqui.'
                    : 'Exemplo. Toque nas estrelas para dar a sua.'}
                </small>
              )}
            </div>
            <div
              className="fala"
              onFocus={(evento) => trazerAoFocar(evento, irAte, 1)}
            >
              <h2>Escreva o que ficou</h2>
              <p id="resenha-de-experiencia" className="subtitulo">
                Uma frase ou uma página inteira, só sua. Você decide se publica.
              </p>
              <textarea
                aria-labelledby="resenha-de-experiencia"
                placeholder={`Por exemplo: ${RESENHA_DE_EXEMPLO}`}
                value={resenha}
                onFocus={() => {
                  if (!resenhaPropria) experiencia.escrever('')
                }}
                onChange={(e) => experiencia.escrever(e.target.value)}
                onBlur={() => {
                  if (!resenha.trim()) experiencia.escrever(null)
                }}
                className="mt-[18px] block h-[116px] w-full max-w-[30em] resize-none rounded-md border border-contorno bg-superficie p-3.5 text-[17px] max-[900px]:mt-3 max-[900px]:h-[104px]"
              />
              <div className="mt-1.5 flex max-w-[32em] justify-between text-sm text-tinta-suave">
                <span>
                  {notaPropria || nota === undefined
                    ? 'Sua nota: '
                    : 'Nota de exemplo: '}
                  {textoDaNota}
                </span>
                <span>
                  {!resenhaPropria && resenha
                    ? 'Resenha de exemplo'
                    : `${resenha.length} ${resenha.length === 1 ? 'caractere' : 'caracteres'}`}
                </span>
              </div>
            </div>
          </div>
          <Palco />
        </div>
      </div>
    </div>
  )
}

/** A capa sai, o disco pousa na mesa, a agulha desce e ele gira. */
function desenharOPalco(cena: HTMLElement, p: number) {
  const peca = (classe: string) => cena.querySelector<HTMLElement>(classe)!
  const sai = suave(entre(p, 0.04, 0.2))
  const pousa = suave(entre(p, 0.22, 0.36))
  const agulha = suave(entre(p, 0.36, 0.44))

  const capa = peca('.palco .estojo')
  capa.style.transform = `translateX(${misturar(0, -20, sai) - pousa * 70}%) rotate(${-8 * pousa}deg) scale(${misturar(0.92, 0.84, sai)})`
  capa.style.opacity = String(1 - entre(pousa, 0.5, 1))
  const vinil = peca('.palco .vinil')
  vinil.style.transform = `translateX(${misturar(0, 17, sai) * (1 - pousa)}%) rotate(${sai * 200}deg) scale(${misturar(0.8, 1.06, pousa)})`
  vinil.classList.toggle('tocando', p > 0.44 && p < 1)
  const mesa = peca('.palco .mesa')
  mesa.style.opacity = String(pousa)
  mesa.style.transform = `scale(${misturar(0.9, 1, pousa)})`
  peca('.palco .agulha').style.opacity = String(entre(pousa, 0.4, 1))
  peca('.palco .braco').style.transform =
    `rotate(${misturar(0, 24, agulha)}deg)`
}

function Palco() {
  return (
    <div className="palco" aria-hidden="true">
      <div className="mesa" />
      <div className="vinil">
        <svg viewBox="0 0 400 400">
          <circle cx="200" cy="200" r="200" fill="#0c0a08" />
          <g fill="none" stroke="#4a4338" strokeWidth="1.5">
            {[184, 168, 152, 136, 120, 104].map((r) => (
              <circle key={r} cx="200" cy="200" r={r} />
            ))}
          </g>
          <path
            d="M200 200L119 17A200 200 0 0 1 166 3ZM200 200L281 383A200 200 0 0 1 234 397Z"
            fill="#f2efe8"
            opacity=".1"
          />
          <circle cx="200" cy="200" r="68" fill="#e3b23c" />
          <path
            d="M154 200a46 46 0 0 1 92 0M168 200a32 32 0 0 1 64 0"
            fill="none"
            stroke="#16130f"
            strokeWidth="3.5"
          />
          <circle cx="200" cy="200" r="6" fill="#16130f" />
        </svg>
      </div>
      <div className="estojo">
        <CapaDoExemplo disco={OK_COMPUTER} grande />
      </div>
      <div className="agulha">
        <svg viewBox="0 0 400 400">
          <g className="braco">
            <path
              d="M372 36V252"
              stroke="#f2efe8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <rect
              x="363"
              y="240"
              width="18"
              height="34"
              rx="3"
              fill="#f2efe8"
            />
          </g>
          <circle cx="372" cy="36" r="16" fill="#e3b23c" />
        </svg>
      </div>
    </div>
  )
}
