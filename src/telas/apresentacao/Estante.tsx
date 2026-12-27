import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { enderecoDaCapa } from '../../componentes/busca/resultados'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { anoDe } from '../../dominio/datas'
import { AnoDeExemplo } from './AnoDeExemplo'
import { TRILHAS_DA_ESTANTE } from './exemplos'
import { CapaDoExemplo, PeDoTrecho } from './partes'
import {
  aparecerEmFila,
  entre,
  trazerAoFocar,
  trocarFalas,
  useAoAparecer,
  useTrechoPreso,
} from './rolagem'

/** Até onde a cena tira os discos da trilha; depois dela vem o ano. */
const FIM_DA_TRILHA = 0.62
/** Onde a trilha dá lugar ao ano. */
const CORTES = [0.69]

const CORES = [
  '#8f3323',
  '#1d4e4a',
  '#1f3a5f',
  '#5a2a55',
  '#7a4a12',
  '#28374f',
  '#4d5a2c',
  '#8a3a4e',
  '#26423d',
]

/** A mesma cor sempre para o mesmo título. */
function corDaLombada(titulo: string): string {
  const soma = [...titulo].reduce(
    (s, letra) => (s * 31 + letra.charCodeAt(0)) >>> 0,
    7,
  )
  return CORES[soma % CORES.length]
}

/**
 * Uma trilha de gênero em lombadas, e a rolagem tira um disco por vez. No fim,
 * a estante da trilha dá lugar à de quem ouviu: um ano de discos.
 */
export const Estante = memo(function Estante({
  semMovimento,
}: {
  semMovimento: boolean
}) {
  const trecho = useRef<HTMLDivElement>(null)
  const lombadas = useRef<HTMLDivElement>(null)
  const [qual, setQual] = useState(0)
  const [vez, setVez] = useState(0)
  const [noAno, setNoAno] = useState(false)
  const { id, discos } = TRILHAS_DA_ESTANTE[qual]
  const total = discos.length
  const disco = discos[vez]

  const { irAte } = useTrechoPreso(
    trecho,
    (p) => {
      const cena = trecho.current!
      const naTrilha = entre(p, 0, FIM_DA_TRILHA)
      setVez(Math.min(total - 1, Math.floor(naTrilha * total)))
      setNoAno(p >= CORTES[0])
      trocarFalas([...cena.querySelectorAll<HTMLElement>('.painel')], CORTES, p)
      const capas = cena.querySelectorAll<HTMLElement>('.ano-de-exemplo .capa')
      aparecerEmFila(capas, entre(p, 0.68, 0.95) * (capas.length + 8), 8)
    },
    semMovimento,
  )

  // As capas chegam antes da estante, para nenhuma faltar quando o disco sai.
  const [perto, setPerto] = useState(false)
  useAoAparecer(trecho, () => setPerto(true), true, '100%')
  useEffect(() => {
    if (!perto) return
    for (const d of discos) new Image().src = enderecoDaCapa(d.albumId)
  }, [perto, discos])

  // No celular, a estante é mais larga que a tela: o disco da vez fica no meio.
  useEffect(() => {
    const estante = lombadas.current!
    const lombada = estante.children[vez] as HTMLElement
    estante.scrollLeft =
      lombada.offsetLeft - (estante.clientWidth - lombada.offsetWidth) / 2
  }, [qual, vez])

  /** O ponto da cena em que o disco i está fora da estante. */
  const pontoDoDisco = (i: number, de = total) =>
    ((i + 0.5) / de) * FIM_DA_TRILHA

  function tirar(i: number, de = total) {
    setVez(i)
    // A rolagem acompanha, para continuar dali.
    if (!semMovimento) irAte(pontoDoDisco(i, de))
  }

  function teclar(evento: KeyboardEvent) {
    const destino = {
      ArrowRight: vez + 1,
      ArrowLeft: vez - 1,
      Home: 0,
      End: total - 1,
    }[evento.key]
    if (destino === undefined) return
    evento.preventDefault()
    const i = Math.max(0, Math.min(total - 1, destino))
    tirar(i)
    ;(lombadas.current!.children[i] as HTMLElement).focus({
      preventScroll: true,
    })
  }

  return (
    <div
      ref={trecho}
      id="trilhas"
      className="preso"
      style={{ '--curso': '210svh' } as React.CSSProperties}
    >
      <div className="fixo">
        <PeDoTrecho passos={2} vez={noAno ? 1 : 0} para="comunidade" />
        <div className="paineis conteudo">
          <div
            className="painel"
            onFocus={(evento) =>
              trazerAoFocar(evento, irAte, pontoDoDisco(vez))
            }
          >
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3.5">
              <div>
                <h2 tabIndex={-1}>A história de um gênero numa estante</h2>
                <p className="subtitulo mt-2!">
                  Em ordem de lançamento, com o motivo de cada disco estar ali.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {TRILHAS_DA_ESTANTE.map((trilha, i) => (
                  <button
                    key={trilha.id}
                    type="button"
                    aria-pressed={i === qual}
                    onClick={() => {
                      setQual(i)
                      tirar(0, trilha.discos.length)
                    }}
                    className={`${BOTAO_SECUNDARIO} whitespace-nowrap max-[900px]:px-3 max-[900px]:text-sm aria-pressed:border-destaque aria-pressed:text-destaque aria-pressed:shadow-[inset_0_0_0_1px_var(--destaque)]`}
                  >
                    {trilha.nome}, {trilha.discos.length} discos
                  </button>
                ))}
              </div>
            </div>
            <div className="estante">
              <div
                ref={lombadas}
                role="group"
                aria-label="Discos da trilha, use as setas para andar"
                onKeyDown={teclar}
                className="lombadas"
              >
                {discos.map((d, i) => (
                  <button
                    key={d.albumId}
                    type="button"
                    aria-pressed={i === vez}
                    aria-label={`${d.titulo}, ${d.artista}, ${anoDe(d.data)}`}
                    tabIndex={i === vez ? 0 : -1}
                    onClick={() => tirar(i)}
                    style={{ background: corDaLombada(d.titulo) }}
                  >
                    {/* O apóstrofo curvo sai torto na letra deitada. */}
                    <span>{d.titulo.replaceAll('’', "'")}</span>
                    <em>{anoDe(d.data)}</em>
                  </button>
                ))}
              </div>
              <div className="tirado">
                <CapaDoExemplo
                  key={disco.albumId}
                  disco={{ id: disco.albumId, titulo: disco.titulo }}
                />
                <div>
                  <div className="ano">{anoDe(disco.data)}</div>
                  <h3>{disco.titulo}</h3>
                  <small className="block text-sm text-tinta-suave">
                    {disco.artista}
                  </small>
                </div>
                <p>{disco.porque}</p>
                <Link
                  to={`/trilhas/${id}`}
                  className={`justify-center no-underline ${BOTAO_SECUNDARIO}`}
                >
                  Começar esta trilha
                </Link>
              </div>
            </div>
          </div>
          <div className="painel">
            <AnoDeExemplo />
          </div>
        </div>
      </div>
    </div>
  )
})
