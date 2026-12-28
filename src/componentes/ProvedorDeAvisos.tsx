// Avisos com Desfazer (DESIGN.md): no canto inferior esquerdo, invertidos,
// por 6 segundos, com o tempo parado enquanto o mouse ou o foco estão neles.
// Até dois, o mais novo embaixo. Ctrl+Z (Cmd+Z no Mac) desfaz o mais recente,
// porque pelo Tab o botão fica longe da linha que o chamou. Ficam numa região
// que o leitor de tela anuncia.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ContextoAvisos, DURACAO_DO_AVISO, type Aviso } from './avisos'
import { useLivrarDoAviso } from './useLivrarDoAviso'

/** Quantos avisos cabem na tela ao mesmo tempo. */
const LIMITE_DE_AVISOS = 2

interface AvisoNaTela extends Aviso {
  /** Único por aviso: recomeça o tempo e a animação de entrada. */
  numero: number
}

/** O novo muda tudo o que o antigo mudou: o Desfazer do antigo perde o valor. */
const substitui = (novo: Aviso, antigo: Aviso) =>
  !!antigo.muda?.length && antigo.muda.every((m) => novo.muda?.includes(m))

/**
 * Põe o aviso novo. Sem lugar, sai um sem botão nenhum ou, se não há, o mais
 * antigo com Desfazer; o que tem link só aparece uma vez, e fica.
 */
function comNovo(atuais: AvisoNaTela[], novo: AvisoNaTela): AvisoNaTela[] {
  const ficam = atuais.filter((a) => !substitui(novo, a))
  while (ficam.length >= LIMITE_DE_AVISOS) {
    const simples = ficam.findIndex((a) => !a.desfazer && !a.link)
    const semLink = ficam.findIndex((a) => !a.link)
    ficam.splice(Math.max(0, simples >= 0 ? simples : semLink), 1)
  }
  return [...ficam, novo]
}

/** Onde Ctrl+Z já tem dono: o texto de um campo, ou um diálogo modal aberto. */
function desfazerTemDono(alvo: EventTarget | null): boolean {
  return (
    (alvo instanceof Element &&
      alvo.closest(
        'input:not([type=radio], [type=checkbox]), textarea, select, [contenteditable]',
      ) !== null) ||
    document.querySelector('dialog[open]') !== null
  )
}

const NO_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export function ProvedorDeAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<AvisoNaTela[]>([])
  const contador = useRef(0)
  // Um Desfazer de cada vez por aviso, mesmo com a tecla repetida.
  const desfazendo = useRef(new Set<number>())

  const avisar = useCallback((aviso: Aviso) => {
    const novo = { ...aviso, numero: ++contador.current }
    setAvisos((atuais) => comNovo(atuais, novo))
  }, [])

  const tirar = useCallback((numero: number) => {
    setAvisos((atuais) => atuais.filter((a) => a.numero !== numero))
  }, [])

  const desfazer = useCallback(async (aviso: AvisoNaTela) => {
    if (!aviso.desfazer || desfazendo.current.has(aviso.numero)) return
    desfazendo.current.add(aviso.numero)
    let resposta: Aviso
    try {
      await aviso.desfazer()
      resposta = { texto: 'Desfeito.' }
    } catch {
      resposta = { ...aviso, texto: 'Não deu para desfazer. Tente de novo.' }
    }
    desfazendo.current.delete(aviso.numero)
    const novo = { ...resposta, numero: ++contador.current }
    // A resposta fica no lugar do aviso, sem tirar o outro da tela.
    setAvisos((atuais) =>
      atuais.some((a) => a.numero === aviso.numero)
        ? atuais.map((a) => (a.numero === aviso.numero ? novo : a))
        : comNovo(atuais, novo),
    )
  }, [])

  const regiao = useRef<HTMLDivElement>(null)
  useLivrarDoAviso(regiao, avisos.at(-1)?.numero)

  const maisRecente = avisos.findLast((a) => a.desfazer)

  useEffect(() => {
    if (!maisRecente) return
    const teclar = (evento: KeyboardEvent) => {
      if (evento.key.toLowerCase() !== 'z' || evento.repeat) return
      if (!(evento.ctrlKey || evento.metaKey)) return
      if (evento.shiftKey || evento.altKey) return
      if (desfazerTemDono(evento.target)) return
      evento.preventDefault()
      void desfazer(maisRecente)
    }
    document.addEventListener('keydown', teclar)
    return () => document.removeEventListener('keydown', teclar)
  }, [maisRecente, desfazer])

  return (
    <ContextoAvisos value={avisar}>
      {children}
      <div
        ref={regiao}
        role="status"
        // Com dois avisos, o leitor de tela lê só o que entrou.
        aria-atomic="false"
        className="fixed bottom-6 left-6 z-60 flex flex-col items-start gap-2 max-[760px]:inset-x-4 max-[760px]:bottom-[calc(var(--barra)+1rem)] max-[760px]:items-stretch"
      >
        {avisos.map((aviso) => (
          <AvisoComTempo
            key={aviso.numero}
            aviso={aviso}
            comAtalho={aviso === maisRecente}
            aoDesfazer={() => void desfazer(aviso)}
            aoAcabar={tirar}
          />
        ))}
      </div>
    </ContextoAvisos>
  )
}

const ESTILO_DA_ACAO =
  'rounded-sm px-2.5 py-2 font-bold whitespace-nowrap text-desfazer underline underline-offset-3 hover:bg-desfazer-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desfazer'

/** Um aviso e o relógio dele: parar um não para o outro. */
function AvisoComTempo({
  aviso: { numero, texto, desfazer, link, duracao },
  comAtalho,
  aoDesfazer,
  aoAcabar,
}: {
  aviso: AvisoNaTela
  comAtalho: boolean
  aoDesfazer: () => void
  aoAcabar: (numero: number) => void
}) {
  // O mouse e o foco param o tempo separados: só volta a contar sem os dois.
  const [mouse, setMouse] = useState(false)
  const [foco, setFoco] = useState(false)
  const restante = useRef(duracao ?? DURACAO_DO_AVISO)
  const parado = mouse || foco

  useEffect(() => {
    if (parado) return
    const inicio = Date.now()
    const timer = window.setTimeout(() => aoAcabar(numero), restante.current)
    return () => {
      window.clearTimeout(timer)
      restante.current -= Date.now() - inicio
    }
  }, [parado, numero, aoAcabar])

  return (
    <div
      onMouseEnter={() => setMouse(true)}
      onMouseLeave={() => setMouse(false)}
      onFocus={() => setFoco(true)}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setFoco(false)
      }}
      className="flex max-w-[min(640px,calc(100vw-48px))] items-center gap-4 rounded-md bg-tinta py-2.5 pr-2.5 pl-4 font-medium text-fundo shadow-aviso motion-safe:animate-aviso max-[760px]:max-w-none"
    >
      <p className="min-w-0 py-2 break-words">{texto}</p>
      {link && (
        // Fora do roteador: quem avisa troca de tela; o href serve para abrir
        // em outra aba.
        <a
          href={link.href}
          onClick={(evento) => {
            aoAcabar(numero)
            if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return
            evento.preventDefault()
            link.aoAbrir()
          }}
          className={`ml-auto ${ESTILO_DA_ACAO}`}
        >
          {link.texto}
        </a>
      )}
      {desfazer && (
        <span className="ml-auto flex flex-none items-center gap-2">
          {comAtalho && (
            <kbd className="font-sans text-xs font-medium whitespace-nowrap opacity-75 max-[760px]:hidden">
              {NO_MAC ? '⌘Z' : 'Ctrl+Z'}
            </kbd>
          )}
          <button
            type="button"
            aria-keyshortcuts={
              comAtalho ? (NO_MAC ? 'Meta+Z' : 'Control+Z') : undefined
            }
            onClick={aoDesfazer}
            className={ESTILO_DA_ACAO}
          >
            Desfazer
          </button>
        </span>
      )}
    </div>
  )
}
