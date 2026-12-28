// Compartilhar um disco (decisões 0062 e 0094): uma folha com até três modelos
// de imagem, que deslizam, a cor do fundo e para onde mandar. Nada sai daqui
// sem um toque; a prévia é a própria imagem.

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useAvisar } from '../../componentes/avisos'
import { baixarBlob } from '../../componentes/baixarArquivo'
import {
  IconeBaixar,
  IconeCompartilhar,
  IconeFechar,
  IconeLink,
  IconeWhatsApp,
} from '../../componentes/icones'
import { useAmbiente } from '../../contextoAmbiente'
import type { Nota, RetratoDeAlbum } from '../../dados/banco'
import { nomeDoArquivo } from '../../dominio/cartaz'
import { textoDasEstrelas } from '../../dominio/registro'
import { enderecoDaRota } from '../../enderecos'
import {
  ALTURA,
  carregarCapa,
  coresDaCapa,
  fundoEmCss,
  gerarPng,
  LARGURA,
  pintarCartaz,
  type Fundo,
  type Modelo,
} from './desenharCartaz'

const NOMES: Record<Modelo, string> = {
  capa: 'Capa',
  nota: 'Nota',
  resenha: 'Resenha',
}
const FUNDOS: readonly (readonly [Fundo, string])[] = [
  ['cor', 'Cor da capa'],
  ['degrade', 'Cor da capa em degradê'],
  ['cobalto', 'Azul da Discoteca'],
  ['vinil', 'Preto'],
]
/** Puxar a alça para baixo mais que isto fecha a folha. */
const PUXAR_PARA_FECHAR = 70

/**
 * O que o navegador sabe mandar: a imagem; só texto, como o Firefox do
 * Android; ou nada, como o navegador de dentro de outros apps, onde sobra o
 * link do WhatsApp.
 */
function oQueManda(): 'imagem' | 'link' | 'whatsapp' {
  // Com conteúdo, porque um arquivo vazio pode ser recusado.
  const teste = new File(['disco'], 'disco.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [teste] })) return 'imagem'
  return typeof navigator.share === 'function' ? 'link' : 'whatsapp'
}

/** Montado = aberto. */
export function CompartilharDisco({
  retrato,
  edicao,
  nota,
  resenha: comEspacos,
  aoFechar,
}: {
  retrato: RetratoDeAlbum
  /** A edição do endereço, que vai junto no link. */
  edicao: string | null
  nota?: Nota
  /** A da escuta mais recente. */
  resenha?: string
  aoFechar: () => void
}) {
  const { albumId, titulo, artista, ano } = retrato
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const fila = useRef<HTMLDivElement>(null)
  const telas = useRef<Partial<Record<Modelo, HTMLCanvasElement | null>>>({})
  /** O modelo para onde a fila está rolando, depois de um toque no nome. */
  const destino = useRef<Modelo>(undefined)
  const puxada = useRef<{ x: number; y: number }>(undefined)
  /** Puxar pouco e soltar não é um toque na alça. */
  const arrastou = useRef(false)
  /** O toque que fecha começa e acaba no fundo escuro. */
  const noFundo = useRef(false)
  const ambiente = useAmbiente()
  const avisar = useAvisar()

  const resenha = comEspacos?.trim()
  const modelos = useMemo(() => {
    const lista: Modelo[] = ['capa']
    if (nota !== undefined) lista.push('nota')
    if (resenha) lista.push('resenha')
    return lista
  }, [nota, resenha])
  // A nota é o modelo do meio; sem ela, vale a resenha, e depois a capa.
  const [escolhido, setModelo] = useState<Modelo>(modelos[1] ?? 'capa')
  const modelo = modelos.includes(escolhido) ? escolhido : 'capa'
  const [fundo, setFundo] = useState<Fundo>('cor')
  /** undefined enquanto não chega; null quando o disco não tem. */
  const [capa, setCapa] = useState<HTMLImageElement | null>()
  const [pintura, setPintura] = useState<{ fundo: Fundo }>()
  const [pronta, setPronta] = useState<{ chave: string; arquivo: File }>()
  const [falhou, setFalhou] = useState(false)

  const site = `${location.host}${ambiente.base}`.replace(/\/$/, '')
  const link =
    location.origin +
    enderecoDaRota(
      ambiente,
      `/album/${albumId}${edicao ? `?edicao=${encodeURIComponent(edicao)}` : ''}`,
    )
  const cores = useMemo(
    () => (capa === undefined ? undefined : coresDaCapa(capa, titulo)),
    [capa, titulo],
  )

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
    // Abre no modelo escolhido, sem rolar à vista.
    const cartao = telas.current[modelo]?.parentElement
    if (fila.current && cartao) fila.current.scrollLeft = lugarDo(cartao)
    // Só ao abrir.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A capa pequena aparece logo; a grande a troca quando chega.
  useEffect(() => {
    let vale = true
    void carregarCapa(albumId, 500).then(async (pequena) => {
      if (!vale) return
      setCapa(pequena)
      const grande = pequena && (await carregarCapa(albumId, 1200))
      if (vale && grande) setCapa(grande)
    })
    return () => {
      vale = false
    }
  }, [albumId])

  useEffect(() => {
    if (capa === undefined || !cores) return
    let vale = true
    const dados = { albumId, titulo, artista, ano, nota, resenha, site }
    Promise.all(
      modelos.map((m) => {
        const tela = telas.current[m]
        return tela && pintarCartaz(tela, m, dados, capa, fundo, cores)
      }),
    )
      .then(() => {
        if (!vale) return
        setFalhou(false)
        setPintura({ fundo })
      })
      .catch(() => {
        if (vale) setFalhou(true)
      })
    return () => {
      vale = false
    }
  }, [
    albumId,
    titulo,
    artista,
    ano,
    nota,
    resenha,
    site,
    modelos,
    capa,
    cores,
    fundo,
  ])

  // O arquivo fica pronto antes do toque: o "Compartilhar" do aparelho só abre
  // logo depois dele.
  useEffect(() => {
    const tela = telas.current[modelo]
    if (!pintura || !tela) return
    let vale = true
    gerarPng(tela)
      .then((png) => {
        if (!vale) return
        const nome = nomeDoArquivo(titulo)
        const arquivo = new File([png], nome, { type: 'image/png' })
        setPronta({ chave: `${modelo}/${pintura.fundo}`, arquivo })
      })
      .catch(() => {
        if (vale) setFalhou(true)
      })
    return () => {
      vale = false
    }
  }, [pintura, modelo, titulo])

  const arquivo =
    pronta?.chave === `${modelo}/${fundo}` ? pronta.arquivo : undefined
  const [manda] = useState(oQueManda)

  function lugarDo(cartao: HTMLElement): number {
    const largura = fila.current?.clientWidth ?? 0
    return cartao.offsetLeft - (largura - cartao.offsetWidth) / 2
  }

  function irPara(novo: Modelo) {
    const cartao = telas.current[novo]?.parentElement
    if (!cartao) return
    setModelo(novo)
    destino.current = novo
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
    fila.current?.scrollTo({
      left: lugarDo(cartao),
      behavior: parado ? 'auto' : 'smooth',
    })
  }

  function aoRolar() {
    const posicao = fila.current?.scrollLeft ?? 0
    const distancia = (m: Modelo) => {
      const cartao = telas.current[m]?.parentElement
      return cartao ? Math.abs(lugarDo(cartao) - posicao) : Infinity
    }
    const perto = modelos.reduce((a, b) =>
      distancia(b) < distancia(a) ? b : a,
    )
    if (destino.current && destino.current !== perto) return
    destino.current = undefined
    setModelo(perto)
  }

  /** Por posição, porque a barra de rolagem também é do próprio dialog. */
  function foraDaFolha({ clientX, clientY }: MouseEvent): boolean {
    const folha = dialogo.current?.getBoundingClientRect()
    if (!folha) return false
    return (
      clientX < folha.left ||
      clientX > folha.right ||
      clientY < folha.top ||
      clientY > folha.bottom
    )
  }

  function baixar() {
    if (arquivo) baixarBlob(arquivo.name, arquivo)
  }

  async function enviar() {
    if (!arquivo) return
    try {
      await navigator.share({ files: [arquivo], text: link })
    } catch (erro) {
      // Fechar o "Compartilhar" do aparelho não é uma falha.
      if ((erro as Error).name === 'AbortError') return
      baixar()
    }
  }

  async function enviarLink() {
    try {
      await navigator.share({ title: titulo, url: link })
    } catch (erro) {
      if ((erro as Error).name !== 'AbortError') await copiarLink()
    }
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(link)
      avisar({ texto: 'Link copiado.' })
      dialogo.current?.close()
    } catch {
      avisar({ texto: 'Não deu para copiar o link. Tente de novo.' })
    }
  }

  /** A alça acompanha o dedo; largada longe, fecha. */
  function aoPuxar(evento: PointerEvent, largou = false) {
    if (puxada.current === undefined || !dialogo.current) return
    const { x, y } = puxada.current
    if (Math.hypot(evento.clientX - x, evento.clientY - y) > 6)
      arrastou.current = true
    const dy = Math.max(0, evento.clientY - y)
    if (!largou) {
      dialogo.current.style.transform = `translateY(${dy}px)`
      return
    }
    puxada.current = undefined
    dialogo.current.style.transform = ''
    if (dy > PUXAR_PARA_FECHAR) dialogo.current.close()
  }

  const descricao = (m: Modelo) =>
    [
      `${titulo}, de ${artista}${ano === null ? '' : `, ${ano}`}`,
      m !== 'capa' && nota !== undefined && textoDasEstrelas(nota),
      m === 'resenha' && 'com a sua resenha',
    ]
      .filter(Boolean)
      .join(', ')

  // Fora da faixa cobalto, que troca as cores do que está dentro dela.
  return createPortal(
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      onPointerDown={(evento) => {
        noFundo.current = foraDaFolha(evento)
      }}
      onClick={(evento) => {
        if (noFundo.current && foraDaFolha(evento)) dialogo.current?.close()
      }}
      className="mx-0 mt-auto mb-0 max-h-[94dvh] w-full max-w-none overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-md border-t border-linha bg-superficie text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] min-[760px]:m-auto min-[760px]:w-[460px] min-[760px]:rounded-md min-[760px]:border"
    >
      <div className="pb-[max(20px,env(safe-area-inset-bottom))]">
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => {
            if (!arrastou.current) dialogo.current?.close()
            arrastou.current = false
          }}
          onPointerDown={(evento) => {
            puxada.current = { x: evento.clientX, y: evento.clientY }
            arrastou.current = false
            evento.currentTarget.setPointerCapture(evento.pointerId)
          }}
          onPointerMove={(evento) => aoPuxar(evento)}
          onPointerUp={(evento) => aoPuxar(evento, true)}
          onPointerCancel={() => {
            puxada.current = undefined
            arrastou.current = false
            if (dialogo.current) dialogo.current.style.transform = ''
          }}
          className="mx-auto flex h-8 w-28 touch-none items-center justify-center rounded-md -outline-offset-4 min-[760px]:hidden"
        >
          <span className="h-1 w-9 rounded-full bg-contorno" />
        </button>
        <div className="flex items-center gap-3 pt-4 pr-4 pb-3 pl-6 max-[760px]:contents">
          <h2
            id={`${id}-titulo`}
            className="tipo-titulo min-w-0 flex-1 break-words max-[760px]:sr-only"
          >
            Compartilhar {titulo}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => dialogo.current?.close()}
            className="inline-flex size-11 flex-none items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta max-[760px]:hidden"
          >
            <IconeFechar />
          </button>
        </div>

        {falhou && (
          <p
            role="status"
            className="px-6 py-10 text-center text-tinta-suave [text-wrap:balance]"
          >
            Não deu para fazer a imagem. O link continua valendo.
          </p>
        )}
        {/* Escondidas, e não tiradas: a pintura seguinte precisa das telas. */}
        <div hidden={falhou}>
          <div
            ref={fila}
            aria-busy={!arquivo}
            onScroll={aoRolar}
            onScrollEnd={() => {
              // Interrompida no caminho, vale onde a fila parou.
              destino.current = undefined
              aoRolar()
            }}
            onPointerDown={() => (destino.current = undefined)}
            onWheel={() => (destino.current = undefined)}
            style={{ '--altura': 'min(360px, 44dvh)' } as object}
            className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-[calc(50%-var(--altura)*9/32)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {modelos.map((m) => (
              <div
                key={m}
                aria-hidden={m !== modelo}
                onClick={() => m !== modelo && irPara(m)}
                className={`h-(--altura) flex-none snap-center overflow-hidden rounded-md bg-superficie-elevada transition-opacity ${m === modelo ? '' : 'cursor-pointer opacity-50'}`}
                style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}
              >
                <canvas
                  ref={(tela) => {
                    telas.current[m] = tela
                  }}
                  width={LARGURA}
                  height={ALTURA}
                  role="img"
                  aria-label={`Imagem para compartilhar: ${descricao(m)}`}
                  className="size-full"
                />
              </div>
            ))}
          </div>
          {modelos.length > 1 && (
            <fieldset className="mt-1 flex justify-center gap-2">
              <legend className="sr-only">O que mostrar na imagem</legend>
              {modelos.map((m) => (
                <label
                  key={m}
                  className="group flex min-h-11 cursor-pointer items-center rounded-md px-3 text-tinta-suave transition-colors hover:text-tinta has-checked:text-tinta has-focus-visible:outline-2 has-focus-visible:outline-destaque"
                >
                  <input
                    type="radio"
                    name={`${id}-modelo`}
                    checked={m === modelo}
                    onChange={() => irPara(m)}
                    className="sr-only"
                  />
                  <span className="border-b-2 border-transparent py-1 tipo-rotulo group-has-checked:border-destaque">
                    {NOMES[m]}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          <fieldset
            className={`mb-3 flex justify-center gap-2 ${modelos.length > 1 ? '' : 'mt-3'}`}
          >
            <legend className="sr-only">Cor do fundo</legend>
            {FUNDOS.map(([valor, nome]) => (
              <label
                key={valor}
                title={nome}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-transparent transition-colors hover:border-contorno has-checked:border-destaque has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-destaque"
              >
                <input
                  type="radio"
                  name={`${id}-fundo`}
                  aria-label={nome}
                  checked={valor === fundo}
                  onChange={() => setFundo(valor)}
                  className="sr-only"
                />
                <span
                  style={{
                    background: cores && fundoEmCss(valor, cores),
                  }}
                  className="size-8 rounded-full border border-contorno"
                />
              </label>
            ))}
          </fieldset>
        </div>

        <div className="flex gap-1 border-t border-linha px-2 pt-4">
          {manda === 'imagem' && (
            <Destino
              icone={<IconeCompartilhar />}
              principal
              esperando={!arquivo}
              aoTocar={() => void enviar()}
            >
              Enviar para…
            </Destino>
          )}
          <Destino
            icone={<IconeBaixar />}
            principal={manda !== 'imagem'}
            esperando={!arquivo}
            aoTocar={baixar}
          >
            Baixar imagem
          </Destino>
          {manda === 'link' && (
            <Destino
              icone={<IconeCompartilhar />}
              aoTocar={() => void enviarLink()}
            >
              Enviar link…
            </Destino>
          )}
          {manda === 'whatsapp' && (
            <Destino
              icone={<IconeWhatsApp />}
              para={`https://wa.me/?text=${encodeURIComponent(`${titulo}, de ${artista}: ${link}`)}`}
            >
              Link no WhatsApp
            </Destino>
          )}
          <Destino icone={<IconeLink />} aoTocar={() => void copiarLink()}>
            Copiar link
          </Destino>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}

/** Um botão redondo, ou um link para outro app, com o nome embaixo. */
function Destino({
  icone,
  principal = false,
  esperando = false,
  aoTocar,
  para,
  children,
}: {
  icone: ReactNode
  principal?: boolean
  esperando?: boolean
  aoTocar?: () => void
  para?: string
  children: ReactNode
}) {
  const classe =
    'group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-md py-1 text-center text-sm disabled:cursor-wait disabled:opacity-60'
  const conteudo = (
    <>
      <span
        className={`flex size-13 items-center justify-center rounded-full transition-colors ${principal ? 'bg-primario text-primario-tinta group-hover:bg-primario-hover' : 'border border-contorno bg-superficie-elevada group-hover:border-tinta'}`}
      >
        {icone}
      </span>
      {children}
    </>
  )
  if (para)
    return (
      <a href={para} target="_blank" rel="noreferrer" className={classe}>
        {conteudo}
      </a>
    )
  return (
    <button
      type="button"
      disabled={esperando}
      onClick={aoTocar}
      className={classe}
    >
      {conteudo}
    </button>
  )
}
