// A nota e a anotação de uma faixa (decisão 0047): o botão da linha em Ouvindo
// agora (lápis; com nota, a estrela e o número), o resumo no Álbum e a janela que ele abre, ao
// lado da lista no computador e no pé da tela no celular. As listas, que
// salvam no toque, ficam embaixo, fora do que o Salvar guarda.

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type RefObject,
} from 'react'
import type {
  AnotacaoDaFaixa as Anotacao,
  ItemDeLista,
  Lista,
} from '../dados/banco'
import { useRegistro } from '../dados/contextoBanco'
import { textoDaFalha, type FaixaParaGuardar } from '../dados/registro'
import { formatarData } from '../dominio/datas'
import {
  LIMITE_DA_ANOTACAO,
  hojeLocal,
  textoDaNota,
  textoDasEstrelas,
} from '../dominio/registro'
import { useAvisar } from './avisos'
import { EstrelasInterativas } from './Estrelas'
import { BOTAO_FANTASMA, BOTAO_PRIMARIO } from './estilos'
import {
  CAMINHO_DA_ESTRELA,
  IconeEditar,
  IconeFechar,
  IconeMais,
} from './icones'
import { ListasDoMenu } from './MenuDeListas'

interface Props {
  faixa: FaixaParaGuardar
  /** "Faixa 1" ou, com mais de um disco, "Disco 2, faixa 1". */
  onde: string
  /** As que caem nesta faixa, da mais nova à mais antiga; vale a primeira. */
  guardadas: readonly Anotacao[]
  listas: readonly Lista[]
  /** Os itens desta faixa, em todas as listas. */
  itens: readonly ItemDeLista[]
}

const estadoDe = (guardada: Anotacao | undefined) =>
  guardada
    ? [textoDasEstrelas(guardada.nota), guardada.texto && 'com anotação']
        .filter(Boolean)
        .join(', ')
    : 'vazias'

function NotaCurta({ nota }: { nota: number }) {
  return (
    <span className="inline-flex flex-none items-center gap-1 font-semibold text-tinta">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className="size-4 fill-estrela stroke-estrela-contorno"
        strokeWidth="1.4"
        strokeLinejoin="round"
      >
        <path d={CAMINHO_DA_ESTRELA} />
      </svg>
      {textoDaNota(nota)}
    </span>
  )
}

/** O botão no fim da linha, em Ouvindo agora. */
export function AnotacaoDaFaixa(props: Props) {
  const [aberta, setAberta] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const [guardada] = props.guardadas

  return (
    <>
      <button
        ref={botao}
        type="button"
        aria-haspopup="dialog"
        aria-label={`Nota e anotação de ${props.faixa.retrato.titulo}: ${estadoDe(guardada)}`}
        onClick={() => setAberta(true)}
        className={`inline-flex h-11 w-14 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada max-[340px]:w-12 ${guardada ? '' : 'text-tinta-suave hover:text-tinta'}`}
      >
        {guardada?.nota !== undefined ? (
          <NotaCurta nota={guardada.nota} />
        ) : (
          <IconeEditar
            className={`size-[18px] ${guardada ? 'text-destaque' : ''}`}
          />
        )}
      </button>
      {aberta && (
        <Janela {...props} gatilho={botao} aoFechar={() => setAberta(false)} />
      )}
    </>
  )
}

/**
 * No Álbum, embaixo do título: a nota e o começo do texto, só nas faixas que
 * os têm. O toque abre a mesma janela.
 */
export function AnotacaoSobOTitulo(props: Props) {
  const [aberta, setAberta] = useState(false)
  const lugar = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const [guardada] = props.guardadas
  const tem = guardada !== undefined
  const tinha = useRef(tem)

  // Apagada, o botão some: o foco vai ao ♥ da mesma faixa.
  useEffect(() => {
    if (aberta) return
    if (tinha.current && !tem && document.activeElement === document.body)
      lugar.current?.closest('li')?.querySelector('button')?.focus()
    tinha.current = tem
  }, [tem, aberta])

  return (
    <div ref={lugar}>
      {guardada && (
        <button
          ref={botao}
          type="button"
          aria-haspopup="dialog"
          aria-label={`Nota e anotação de ${props.faixa.retrato.titulo}: ${estadoDe(guardada)}`}
          onClick={() => setAberta(true)}
          // O alvo de 44px sobe por cima do título, que não é clicável.
          className="relative -mt-1 flex min-h-8 max-w-full items-center gap-2 rounded-sm pb-1.5 text-left text-sm text-tinta-suave transition-colors after:absolute after:inset-x-0 after:-top-3 after:bottom-0 hover:text-tinta"
        >
          {guardada.nota !== undefined && <NotaCurta nota={guardada.nota} />}
          {guardada.texto && (
            <span className="min-w-0 truncate">{guardada.texto}</span>
          )}
        </button>
      )}
      {aberta && (
        <Janela {...props} gatilho={botao} aoFechar={() => setAberta(false)} />
      )}
    </div>
  )
}

const FOLGA = 12

/**
 * Ao lado do botão, dentro da tela; até 760px, sem posição: o CSS a prende no
 * pé. O fundo não rola com a janela aberta, então basta medir ao abrir e
 * quando a tela muda de tamanho.
 */
function useAoLado(
  gatilho: RefObject<HTMLElement | null>,
  janela: RefObject<HTMLElement | null>,
): CSSProperties | undefined {
  const [posicao, setPosicao] = useState<CSSProperties>()
  useLayoutEffect(() => {
    function medir() {
      const botao = gatilho.current?.getBoundingClientRect()
      const caixa = janela.current
      if (!botao || !caixa) return
      const { clientWidth: largura } = document.documentElement
      if (largura <= 760) return setPosicao(undefined)
      const noLimite = (valor: number, maximo: number) =>
        Math.max(FOLGA, Math.min(valor, maximo - FOLGA))
      setPosicao({
        left: noLimite(botao.right + FOLGA, largura - caixa.offsetWidth),
        top: noLimite(botao.top, window.innerHeight - caixa.offsetHeight),
      })
    }
    medir()
    window.addEventListener('resize', medir)
    // As listas abertas a fazem crescer.
    const tamanho =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    if (janela.current) tamanho?.observe(janela.current)
    return () => {
      window.removeEventListener('resize', medir)
      tamanho?.disconnect()
    }
  }, [gatilho, janela])
  return posicao
}

function Janela({
  faixa,
  onde,
  guardadas,
  listas,
  itens,
  gatilho,
  aoFechar,
}: Props & {
  gatilho: RefObject<HTMLElement | null>
  aoFechar: () => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const noFundo = useRef(false)
  const { titulo } = faixa.retrato
  // Como estava ao abrir; o que muda por fora não troca o que se escreve.
  const [guardada] = useState(guardadas[0])
  const [nota, setNota] = useState(guardada?.nota)
  const [texto, setTexto] = useState(guardada?.texto ?? '')
  const [hoje] = useState(() => hojeLocal(new Date()))
  const [erro, setErro] = useState<string>()
  const [ocupado, setOcupado] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [comListas, setComListas] = useState(false)
  const mudou =
    nota !== guardada?.nota || texto.trim() !== (guardada?.texto ?? '')
  const caracteres = [...texto].length

  // Montada = aberta. Antes da medida: fechada, a janela não tem tamanho.
  useLayoutEffect(() => {
    if (dialogo.current && !dialogo.current.open) dialogo.current.showModal()
  }, [])
  const posicao = useAoLado(gatilho, dialogo)

  /** Com algo por salvar, avisa antes de fechar. */
  function fechar() {
    if (mudou && !saindo) setSaindo(true)
    else dialogo.current?.close()
  }

  async function executar(
    acao: () => Promise<() => Promise<void>>,
    feito: string,
  ) {
    setOcupado(true)
    setErro(undefined)
    try {
      const desfazer = await acao()
      avisar({
        texto: feito,
        desfazer,
        muda: [`anotacao:${faixa.gravacaoId}`],
      })
      dialogo.current?.close()
    } catch (falha) {
      setErro(
        textoDaFalha(falha, 'Não deu para guardar a mudança. Tente de novo.'),
      )
    } finally {
      setOcupado(false)
    }
  }

  const apagar = () =>
    void executar(
      () => registro.apagarAnotacao(guardadas.map((g) => g.gravacaoId)),
      `Nota e anotação de ${titulo} apagadas.`,
    )

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!mudou) return dialogo.current?.close()
    if (nota === undefined && !texto.trim()) return apagar()
    void executar(
      // Por cima da que apareceu aqui, mesmo que tenha vindo de outra edição.
      () => registro.anotarFaixa(guardada ?? faixa, { nota, texto }),
      `Anotação de ${titulo} salva.`,
    )
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-onde`}
      style={posicao}
      onClose={aoFechar}
      onCancel={(evento) => {
        // O cancel de um campo de dentro também sobe até aqui.
        if (evento.target !== dialogo.current) return
        evento.preventDefault()
        fechar()
      }}
      onPointerDown={(evento) => {
        noFundo.current = evento.target === dialogo.current
      }}
      onClick={(evento) => {
        // Só o fundo é o próprio dialog: o conteúdo o cobre inteiro. Quem
        // seleciona o texto e solta fora dele começou dentro.
        if (evento.target === dialogo.current && noFundo.current) fechar()
      }}
      className="m-0 max-h-[calc(100dvh-24px)] w-[304px] overflow-y-auto overscroll-contain rounded-md border border-linha bg-superficie text-tinta shadow-dialogo backdrop:bg-transparent max-[760px]:inset-x-0 max-[760px]:top-auto max-[760px]:bottom-0 max-[760px]:max-h-[85dvh] max-[760px]:w-full max-[760px]:max-w-none max-[760px]:rounded-b-none max-[760px]:border-x-0 max-[760px]:border-b-0 max-[760px]:backdrop:bg-[rgb(10_9_7/0.6)]"
    >
      <div className="p-5 max-[760px]:pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
              {titulo}
            </h2>
            <p id={`${id}-onde`} className="mt-1 text-sm text-tinta-suave">
              {onde} · {formatarData(hoje)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={fechar}
            className="-mt-2.5 -mr-2.5 inline-flex size-11 flex-none items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta"
          >
            <IconeFechar />
          </button>
        </div>

        <form onSubmit={salvar} noValidate className="mt-4">
          <span id={`${id}-nota`} className="font-semibold">
            Nota da faixa
          </span>
          <div className="mt-1.5 flex items-center gap-3">
            <EstrelasInterativas
              valor={nota}
              aoMudar={(nova) => {
                setNota(nova)
                setSaindo(false)
              }}
              rotuladoPor={`${id}-nota`}
            />
            <output
              aria-hidden="true"
              className={
                nota === undefined
                  ? 'text-tinta-suave'
                  : 'font-cartaz text-[28px] leading-none font-bold'
              }
            >
              {nota === undefined ? 'Sem nota' : textoDaNota(nota)}
            </output>
          </div>

          <label
            htmlFor={`${id}-texto`}
            className="mt-4 mb-1.5 block font-semibold"
          >
            Anotação
          </label>
          <textarea
            id={`${id}-texto`}
            value={texto}
            rows={4}
            placeholder="O que você ouviu nesta faixa?"
            onChange={(e) => {
              setTexto(e.target.value)
              // Escrever de novo desiste de sair.
              setSaindo(false)
            }}
            className="block w-full resize-y rounded-md border border-contorno bg-fundo px-3 py-2 focus:border-destaque"
          />
          {/* O limite só aparece quando chega perto. */}
          {caracteres > LIMITE_DA_ANOTACAO * 0.9 && (
            <p
              className={`mt-1 text-right text-sm tabular-nums ${caracteres > LIMITE_DA_ANOTACAO ? 'font-semibold text-erro' : 'text-tinta-suave'}`}
            >
              {caracteres.toLocaleString('pt-BR')}/
              {LIMITE_DA_ANOTACAO.toLocaleString('pt-BR')}
            </p>
          )}

          {erro && (
            <p role="alert" className="mt-3 font-semibold text-erro">
              {erro}
            </p>
          )}
          {saindo && (
            <p role="alert" className="mt-3 font-semibold">
              Você ainda não salvou o que mudou.
            </p>
          )}

          <div className="mt-3 flex items-center justify-between gap-3">
            {saindo ? (
              <button
                type="button"
                onClick={() => dialogo.current?.close()}
                className={BOTAO_FANTASMA}
              >
                Fechar sem salvar
              </button>
            ) : (
              guardada && (
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={apagar}
                  className={BOTAO_FANTASMA}
                >
                  Apagar
                </button>
              )
            )}
            <button
              type="submit"
              disabled={ocupado}
              className={`${BOTAO_PRIMARIO} ml-auto`}
            >
              Salvar
            </button>
          </div>
        </form>

        <div className="-mx-5 mt-4 -mb-3 border-t border-linha pt-2">
          {comListas ? (
            <div
              role="group"
              aria-label={`Listas de ${titulo}`}
              className="px-2"
            >
              <ListasDoMenu
                faixa={faixa}
                listas={listas}
                itens={itens}
                aoFalhar={setErro}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setComListas(true)}
              className="flex min-h-11 w-full items-center gap-3 px-5 text-left text-sm font-semibold -outline-offset-2 hover:bg-superficie-elevada"
            >
              <IconeMais className="size-[18px]" />
              Pôr numa lista
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}
