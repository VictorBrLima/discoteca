import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { BOTAO_PRIMARIO } from '../../componentes/estilos'
import { PartesDaMarca } from '../apresentacao/PartesDaMarca'
import { useSemMovimento } from '../apresentacao/rolagem'
import { pousarAMarca, tocar, type Cena } from './animacao'
import { EscolherArtistas } from './EscolherArtistas'
import type { ArtistaEscolhido } from './estado'
import { FINAL, TELAS, type Tela } from './conteudo'

/** Quanto do aparelho desenhado fica sobre o azul. */
const PARTE_NO_AZUL = 0.74

interface Props {
  /** Já com a conta: só a última tela, sem os pontos nem o Entrar. */
  soEscolha: boolean
  animar: boolean
  /** A animação acabou, ou a pessoa a passou. */
  aoAbrir: () => void
  tela: number
  aoTrocarDeTela: (tela: number) => void
  artistas: readonly ArtistaEscolhido[]
  aoAlternar: (artista: ArtistaEscolhido) => void
  aoVerJornadas: () => void
  aoCriarConta: () => void
  aoEntrar: () => void
  aoFechar: () => void
}

export function Telas({
  soEscolha,
  animar,
  aoAbrir,
  tela,
  aoTrocarDeTela,
  artistas,
  aoAlternar,
  aoVerJornadas,
  aoCriarConta,
  aoEntrar,
  aoFechar,
}: Props) {
  const semMovimento = useSemMovimento()
  const palco = useRef<HTMLElement>(null)
  const azul = useRef<HTMLDivElement>(null)
  const marca = useRef<HTMLSpanElement>(null)
  const trilho = useRef<HTMLDivElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const parar = useRef<() => void>(undefined)
  /** A tela pedida por um ponto: as do caminho não contam. */
  const destino = useRef<number>(undefined)

  /** O azul acompanha o dedo: alto atrás do aparelho, baixo na escolha. */
  const ajustarOAzul = useCallback(() => {
    if (!palco.current || !azul.current || !trilho.current) return
    const alto = palco.current.getBoundingClientRect().top
    const ate = (seletor: string, parte: number) => {
      const caixa = palco.current?.querySelector(seletor)
      if (!caixa) return 0
      const { top, height } = caixa.getBoundingClientRect()
      return top - alto + height * parte
    }
    const { scrollLeft, clientWidth } = trilho.current
    const posicao = soEscolha ? FINAL : scrollLeft / (clientWidth || 1)
    const noFinal = Math.max(0, posicao - FINAL + 1)
    const cheio = ate('.aparelho', PARTE_NO_AZUL)
    const curto = ate('.campo-da-busca', 0.5)
    azul.current.style.height = `${soEscolha ? curto : cheio + (curto - cheio) * noFinal}px`
  }, [soEscolha])

  function revelar() {
    if (azul.current && palco.current) {
      // Da tela toda até a faixa: a transição está no CSS.
      azul.current.style.clipPath = ''
      azul.current.style.height = `${palco.current.clientHeight}px`
      azul.current.dataset.recua = ''
      void azul.current.offsetHeight
      ajustarOAzul()
    }
    aoAbrir()
  }

  const comecar = useEffectEvent(() => {
    const cena = {
      palco: palco.current,
      azul: azul.current,
      marca: marca.current,
    } as Cena
    if (animar) {
      parar.current = tocar(cena, revelar)
      return
    }
    pousarAMarca(cena)
    if (trilho.current)
      trilho.current.scrollLeft = tela * trilho.current.clientWidth
    ajustarOAzul()
  })
  useLayoutEffect(() => {
    comecar()
    return () => parar.current?.()
  }, [])

  function passarAAnimacao() {
    parar.current?.()
    pousarAMarca({ marca: marca.current! } as Cena)
    revelar()
    titulo.current?.focus()
  }

  // Virar o aparelho, ou a letra maior, muda as medidas.
  const medir = useEffectEvent(() => {
    if (animar || !trilho.current) return
    delete azul.current?.dataset.recua
    if (!soEscolha)
      trilho.current.scrollLeft = tela * trilho.current.clientWidth
    ajustarOAzul()
  })
  useEffect(() => {
    if (!palco.current || typeof ResizeObserver === 'undefined') return
    let primeira = true
    const observador = new ResizeObserver(() => {
      if (!primeira) medir()
      primeira = false
    })
    observador.observe(palco.current)
    return () => observador.disconnect()
  }, [])

  function aoRolar() {
    if (animar || !trilho.current) return
    delete azul.current?.dataset.recua
    ajustarOAzul()
    const { scrollLeft, clientWidth } = trilho.current
    const nova = Math.round(scrollLeft / (clientWidth || 1))
    if (destino.current === nova) destino.current = undefined
    if (destino.current === undefined && nova !== tela) aoTrocarDeTela(nova)
  }

  function irPara(nova: number) {
    if (nova === tela) return
    destino.current = nova
    aoTrocarDeTela(nova)
    trilho.current?.scrollTo?.({
      left: nova * trilho.current.clientWidth,
      behavior: semMovimento ? 'instant' : 'smooth',
    })
  }

  const noFinal = tela === FINAL
  const escolha = (
    <EscolherArtistas
      ativa={noFinal && !animar}
      artistas={artistas}
      aoAlternar={aoAlternar}
    />
  )
  return (
    <main ref={palco} className="abertura" data-animando={animar || undefined}>
      <div ref={azul} className="azul" />
      <h1 ref={titulo} tabIndex={-1} className="sr-only">
        Boas-vindas à Discoteca
      </h1>
      <span ref={marca} aria-hidden="true" className="marca">
        <PartesDaMarca />
      </span>
      {/* Escondido durante a animação, e não ausente: as medidas já valem. */}
      <div className="conteudo-da-abertura" inert={animar}>
        <button type="button" onClick={aoFechar} className="pular">
          {soEscolha ? 'Agora não' : 'Pular'}
        </button>
        {soEscolha ? (
          <div ref={trilho} className="trilho">
            {escolha}
          </div>
        ) : (
          <div
            ref={trilho}
            className="trilho"
            onScroll={aoRolar}
            // O dedo interrompe a ida até a tela pedida.
            onPointerDown={() => {
              destino.current = undefined
            }}
          >
            {TELAS.map((t, i) => (
              <section
                key={t.titulo}
                aria-label={`Tela ${i + 1} de ${FINAL + 1}`}
                inert={i !== tela}
                className="tela"
              >
                <Aparelho
                  tela={t}
                  tocando={i === tela && !animar}
                  semMovimento={semMovimento}
                />
                <div className="frase">
                  <h2>{t.titulo}</h2>
                  <p>{t.texto}</p>
                </div>
              </section>
            ))}
            <section
              aria-label={`Tela ${FINAL + 1} de ${FINAL + 1}`}
              inert={!noFinal}
              className="tela"
            >
              {escolha}
            </section>
          </div>
        )}
        <div className="pe">
          {!soEscolha && (
            <div className="pontos">
              {Array.from({ length: FINAL + 1 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Tela ${i + 1} de ${FINAL + 1}`}
                  aria-current={i === tela ? 'true' : undefined}
                  onClick={() => irPara(i)}
                />
              ))}
            </div>
          )}
          {noFinal ? (
            <button
              type="button"
              disabled={artistas.length === 0}
              onClick={aoVerJornadas}
              className={`w-full ${BOTAO_PRIMARIO} disabled:cursor-default! disabled:bg-superficie-elevada! disabled:text-tinta-suave! disabled:opacity-100!`}
            >
              {artistas.length > 1
                ? `Ver as ${artistas.length} jornadas`
                : artistas.length === 1
                  ? 'Ver a jornada'
                  : 'Escolha um artista'}
            </button>
          ) : (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={aoCriarConta}
              className={`w-full ${BOTAO_PRIMARIO}`}
            >
              Criar conta grátis
            </button>
          )}
          {!soEscolha && (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={aoEntrar}
              className="entrar"
            >
              Já tem conta? <strong>Entrar</strong>
            </button>
          )}
        </div>
      </div>
      {animar && (
        <button
          type="button"
          aria-label="Passar a animação"
          onClick={passarAAnimacao}
          className="toque"
        />
      )}
    </main>
  )
}

/** O celular desenhado, com as capturas do app. Decorativo: o texto conta. */
function Aparelho({
  tela: { quadros, ritmo },
  tocando,
  semMovimento,
}: {
  tela: Tela
  tocando: boolean
  semMovimento: boolean
}) {
  const [quadro, setQuadro] = useState(0)
  const desce = !ritmo
  useEffect(() => {
    if (!tocando || !ritmo || semMovimento) return
    let espera = 0
    const relogios = ritmo.map((ms, i) => {
      espera += ms
      return setTimeout(() => setQuadro(i + 1), espera)
    })
    return () => {
      relogios.forEach(clearTimeout)
      setQuadro(0)
    }
  }, [tocando, ritmo, semMovimento])
  const aVista = semMovimento ? quadros.length - 1 : quadro
  return (
    <div
      aria-hidden="true"
      className="aparelho"
      data-desce={(desce && tocando && !semMovimento) || undefined}
    >
      {quadros.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          data-a-vista={i === aVista || undefined}
        />
      ))}
    </div>
  )
}
