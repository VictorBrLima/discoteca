import { useRef, useState, type FocusEventHandler } from 'react'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeCoracao } from '../../componentes/icones'
import { textoDaMedia } from '../../dominio/registro'
import { OK_COMPUTER, PUBLICACOES } from './exemplos'
import { CapaDoExemplo, PeDoTrecho } from './partes'
import {
  aceitarToque,
  entre,
  suave,
  trazerAoFocar,
  trocarFalas,
  useTrechoPreso,
} from './rolagem'
import type { Experiencia } from './useExperiencia'

const CORTES = [0.7]
/** As publicações e, por cima, a de quem visita. */
const CARTAS = PUBLICACOES.length + 1
/** O ponto da cena em que a carta i é a da vez. */
const pontoDaCarta = (i: number) => Math.min(1, (i + 0.2) / (CARTAS - 0.4))

/** Descobrir pelos outros e publicar; a última carta é a de quem visita. */
export function Comunidade({
  experiencia,
  semMovimento,
}: {
  experiencia: Experiencia
  semMovimento: boolean
}) {
  const trecho = useRef<HTMLDivElement>(null)
  const [vez, setVez] = useState(0)

  const { irAte } = useTrechoPreso(
    trecho,
    (p) => {
      const cena = trecho.current!
      empilhar([...cena.querySelectorAll<HTMLElement>('.carta')], p)
      trocarFalas([...cena.querySelectorAll<HTMLElement>('.fala')], CORTES, p)
      setVez(CORTES.filter((corte) => p >= corte).length)
    },
    semMovimento,
  )

  return (
    <div
      ref={trecho}
      id="comunidade"
      className="preso chao"
      style={{ '--curso': '150svh' } as React.CSSProperties}
    >
      <div className="fixo">
        <PeDoTrecho passos={2} vez={vez} para="perguntas" />
        <div className="cena cena-da-comunidade conteudo">
          <div className="falas">
            <div className="fala">
              <h2 tabIndex={-1}>Disco bom a gente conta para alguém</h2>
              <p className="subtitulo">
                Siga quem escuta como você, ou quem escuta tudo ao contrário, e
                descubra discos pelas resenhas e pelas listas.
              </p>
            </div>
            <div className="fala">
              <h2>Publique só o que quiser</h2>
              <p className="subtitulo">
                Suas notas, resenhas e listas começam privadas. Em cada uma,
                você escolhe: só você, quem você segue ou todos.
              </p>
            </div>
          </div>
          <div>
            <p className="mb-3.5 text-sm text-tinta-suave max-[900px]:mb-8">
              Exemplo: pessoas e resenhas inventadas.
            </p>
            <div className="pilha">
              {PUBLICACOES.map((publicacao, i) => (
                <Carta
                  key={publicacao.titulo}
                  publicacao={publicacao}
                  aoFocar={(evento) =>
                    trazerAoFocar(evento, irAte, pontoDaCarta(i))
                  }
                />
              ))}
              <SuaCarta
                experiencia={experiencia}
                aoFocar={(evento) =>
                  trazerAoFocar(evento, irAte, pontoDaCarta(CARTAS - 1))
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Cada carta cai por cima das anteriores; só a da vez aceita o toque. */
function empilhar(cartas: readonly HTMLElement[], p: number) {
  const posicao = p * (CARTAS - 0.4)
  cartas.forEach((carta, i) => {
    const passou = posicao - i + 0.0001
    const chegou = i === 0 ? 1 : suave(entre(passou, -0.75, -0.1))
    const atras = Math.max(0, passou - 0.25)
    const inclina =
      (1 - chegou) * 14 + (i % 2 ? 1 : -1) * Math.min(atras, 1) * 1.5
    carta.style.transform = `translate(${(1 - chegou) * 70}%,${(1 - chegou) * 60 - Math.min(atras, 3) * 7}%) rotate(${inclina}deg) scale(${1 - Math.min(atras, 3) * 0.05})`
    carta.style.opacity = String(Math.min(chegou * 8, 1))
    aceitarToque(
      carta,
      i === Math.max(0, Math.min(cartas.length - 1, Math.round(posicao - 0.2))),
    )
  })
}

function Carta({
  publicacao,
  aoFocar,
}: {
  publicacao: (typeof PUBLICACOES)[number]
  aoFocar: FocusEventHandler<HTMLElement>
}) {
  const { quem, fez, titulo, nota, texto, capas } = publicacao
  const [curtida, setCurtida] = useState(false)
  return (
    <article className="carta" onFocus={aoFocar}>
      <div className={capas.length > 1 ? 'quatro' : undefined}>
        {capas.map((disco) => (
          <CapaDoExemplo key={disco.id} disco={disco} />
        ))}
      </div>
      <div>
        <small>
          {quem} {fez}
        </small>
        <h3>
          {titulo}
          {nota !== undefined && (
            <>
              {' '}
              <b>{textoDaMedia(nota)}</b>
            </>
          )}
        </h3>
        <p>{texto}</p>
      </div>
      <button
        type="button"
        aria-pressed={curtida}
        aria-label={`Curtir ${titulo}, de ${quem}`}
        onClick={() => setCurtida(!curtida)}
        className="-mt-2 -mr-2 grid size-11 place-items-center rounded-md text-tinta-suave hover:bg-superficie aria-pressed:text-coracao"
      >
        <IconeCoracao marcado={curtida} />
      </button>
    </article>
  )
}

/** O que a pessoa escreveu, como ficaria na comunidade. */
function SuaCarta({
  experiencia,
  aoFocar,
}: {
  experiencia: Experiencia
  aoFocar: FocusEventHandler<HTMLElement>
}) {
  const { nota, notaPropria, resenha, resenhaPropria } = experiencia
  const [publicada, setPublicada] = useState(false)
  const propria = notaPropria || (resenhaPropria && resenha.trim() !== '')
  return (
    <article
      className={`carta ${propria ? 'com-publicar' : ''}`}
      onFocus={aoFocar}
    >
      <CapaDoExemplo disco={OK_COMPUTER} />
      <div>
        <small>{propria ? 'Você ouviu' : 'Exemplo da sua resenha'}</small>
        <h3>
          {OK_COMPUTER.titulo}
          {nota !== undefined && (
            <>
              {' '}
              <b>{textoDaMedia(nota)}</b>
            </>
          )}
        </h3>
        <p>{resenha.trim() ? `“${resenha}”` : 'A sua resenha aparece aqui.'}</p>
        {propria && (
          <>
            <button
              type="button"
              onClick={() => setPublicada(!publicada)}
              className={`mt-4 mb-2 ${BOTAO_SECUNDARIO}`}
            >
              {publicada ? 'Tirar da comunidade' : 'Publicar'}
            </button>
            <small role="status">
              {publicada ? 'Publicada, só neste exemplo.' : 'Só você vê.'}
            </small>
          </>
        )}
      </div>
    </article>
  )
}
