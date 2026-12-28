import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import { useVisitante } from '../../conta/useVisitante'
import { useRegistro } from '../../dados/contextoBanco'
import type { BuscaAberta, RetratoDaBusca } from '../../dados/banco'
import { IconeFechar, IconeSemRede } from '../icones'
import { BotaoDaBusca, TentarDeNovo } from './BotaoDaBusca'
import { LinhaDeResultado } from './LinhaDeResultado'
import {
  enderecoDoResultado,
  type Aba,
  type ResultadoDaBusca,
} from './resultados'
import { useBusca } from './useBusca'
import { useBuscasRecentes } from './useBuscasRecentes'

/** O id do campo, para o Início levar o foco até ele (botão Buscar um artista). */
export const ID_DO_CAMPO_DA_BUSCA = 'campo-da-busca'

/** O menu embaixo do campo, com os resultados ou as sugestões. */
const MENU =
  'absolute top-full right-0 z-50 mt-2 max-h-[min(70vh,640px)] w-[min(calc(100vw-32px),520px)] overflow-y-auto rounded-md border border-linha bg-superficie shadow-menu max-[1100px]:left-0 max-[1100px]:right-auto max-[760px]:right-0 max-[760px]:w-auto'
/** Na página Buscar, os resultados ocupam o resto da tela. */
const MENU_NA_PAGINA =
  '-mx-4 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-[40dvh]'

const ABAS: Array<{ aba: Aba; rotulo: string; vazio: string }> = [
  {
    aba: 'artistas',
    rotulo: 'Artistas',
    vazio: 'Digite o nome de um artista.',
  },
  { aba: 'albuns', rotulo: 'Álbuns', vazio: 'Digite o nome de um disco.' },
  {
    aba: 'musicas',
    rotulo: 'Músicas',
    vazio: 'Digite o nome de uma música. O artista junto ajuda a achar.',
  },
]

const TIPO_ABERTO: Record<Aba, BuscaAberta['tipo']> = {
  artistas: 'artista',
  albuns: 'album',
  musicas: 'musica',
}

/** O que a linha mostrava, para listá-la de novo sem rede. */
function retratoDe(resultado: ResultadoDaBusca): RetratoDaBusca {
  const { nome, meta } = resultado
  switch (resultado.aba) {
    case 'artistas': {
      const { desambiguacao, foto } = resultado
      return {
        nome,
        meta,
        ...(desambiguacao && { desambiguacao }),
        ...(foto && { foto }),
      }
    }
    case 'albuns':
      return { nome, meta }
    case 'musicas':
      return {
        nome,
        meta,
        artistaId: resultado.artistaMbid,
        albumId: resultado.albumMbid,
        edicaoId: resultado.edicaoMbid,
      }
  }
}

/**
 * A busca da página Buscar, no celular, com as últimas aberturas ou, para quem
 * ainda não abriu nada, por onde começar.
 */
export function BuscaDaPagina({
  paraComecar,
}: {
  paraComecar: readonly ResultadoDaBusca[]
}) {
  const recentes = useBuscasRecentes()
  const temRecentes = recentes !== undefined && recentes.length > 0
  return (
    <Busca
      naPagina
      recentes={temRecentes}
      // Vazia até o banco responder: uma lista não pisca no lugar da outra.
      sugestoes={recentes ? (temRecentes ? recentes : paraComecar) : []}
    />
  )
}

/**
 * A busca do topo (DESIGN.md, Navigation e "Linha de resultado de busca"):
 * um combobox com o menu de resultados embaixo, em abas. Setas escolhem,
 * Enter abre o escolhido (ou o primeiro) e Esc fecha. No celular, ela mora na
 * página Buscar e, aberta, ocupa a tela (decisão 0093).
 */
export function Busca({
  sugestoes,
  recentes = false,
  aoMudar,
  aoLado,
  naPagina = false,
}: {
  /** O que aparece antes da primeira letra, no lugar das abas vazias. */
  sugestoes?: readonly ResultadoDaBusca[]
  /** As sugestões são as últimas aberturas, e não um convite. */
  recentes?: boolean
  /** O menu de resultados abriu ou fechou. */
  aoMudar?: (aberta: boolean) => void
  /** Um botão ao lado do campo; o foco nele não fecha o menu. */
  aoLado?: ReactNode
  /** A da página Buscar: aberta, ocupa a tela, e só fecha no X. */
  naPagina?: boolean
} = {}) {
  const navegar = useNavigate()
  const registro = useRegistro()
  const id = useId()
  const idDaLista = `${id}-lista`
  const caixa = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const abasRef = useRef<Array<HTMLButtonElement | null>>([])

  const [texto, setTexto] = useState('')
  const [aba, setAba] = useState<Aba>('artistas')
  const [aberto, setAberto] = useState(false)
  // O índice só é baixado depois que o campo recebe foco pela primeira vez.
  const [usada, setUsada] = useState(false)
  const [ativa, setAtiva] = useState(-1)

  const {
    resultados,
    buscandoRemotos,
    erroRemoto,
    demorando,
    semInternet,
    conferindoSalvos,
    tentarDeNovo,
    procurarOutros,
  } = useBusca(texto, aba, usada)

  // A barra leva à busca de qualquer tela, menos enquanto se escreve ou com um
  // diálogo aberto.
  useEffect(() => {
    function teclar(evento: globalThis.KeyboardEvent) {
      if (evento.key !== '/' || evento.defaultPrevented) return
      if (evento.ctrlKey || evento.metaKey || evento.altKey) return
      if (document.querySelector('dialog[open]')) return
      const alvo = evento.target
      if (
        alvo instanceof HTMLElement &&
        (alvo.isContentEditable || alvo.closest('input, textarea, select'))
      )
        return
      evento.preventDefault()
      campo.current?.focus()
      campo.current?.select()
    }
    document.addEventListener('keydown', teclar)
    return () => document.removeEventListener('keydown', teclar)
  }, [])

  const avisar = useRef(aoMudar)
  useEffect(() => {
    avisar.current = aoMudar
  })
  const estavaAberto = useRef(aberto)
  useEffect(() => {
    if (estavaAberto.current === aberto) return
    estavaAberto.current = aberto
    avisar.current?.(aberto)
  }, [aberto])

  const telaCheia = naPagina && aberto
  // Atrás da busca aberta, a página não rola nem recebe o foco. É layout para
  // o título já poder recebê-lo quando a busca fecha.
  useLayoutEffect(() => {
    if (!telaCheia) return
    const raiz = document.documentElement
    raiz.style.overflow = 'hidden'
    const atras: Element[] = []
    for (
      let dentro: Element | null = caixa.current;
      dentro?.parentElement && dentro !== document.body;
      dentro = dentro.parentElement
    )
      for (const irmao of dentro.parentElement.children)
        if (irmao !== dentro && !irmao.hasAttribute('inert')) atras.push(irmao)
    for (const elemento of atras) elemento.setAttribute('inert', '')
    return () => {
      raiz.style.overflow = ''
      for (const elemento of atras) elemento.removeAttribute('inert')
    }
  }, [telaCheia])

  function fecharATela() {
    flushSync(() => {
      setAberto(false)
      setAtiva(-1)
      setTexto('')
    })
    // Fora do campo, para o próximo toque nele abrir a busca de novo.
    document
      .querySelector<HTMLElement>('main h1')
      ?.focus({ preventScroll: true })
  }

  const idDaLinha = (i: number) => `${id}-linha-${i}`
  const temTexto = texto.trim() !== ''
  const mostrarLista = aberto && temTexto
  const sugerindo = aberto && !temTexto && sugestoes !== undefined
  /** As linhas à vista, na ordem das setas. */
  const linhas = sugerindo ? sugestoes : resultados

  function abrir(resultado: ResultadoDaBusca | undefined) {
    if (!resultado) return
    setAberto(false)
    setTexto('')
    // A busca lembra o resultado aberto; uma falha aqui não impede a ida.
    registro
      .guardarBuscaAberta(
        TIPO_ABERTO[resultado.aba],
        resultado.mbid,
        retratoDe(resultado),
      )
      .catch(() => {})
    navegar(enderecoDoResultado(resultado))
  }

  function trocarDeAba(nova: Aba) {
    setAba(nova)
    setAtiva(-1)
  }

  function aoTeclarNoCampo(evento: KeyboardEvent<HTMLInputElement>) {
    switch (evento.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        evento.preventDefault()
        setAberto(true)
        if (linhas.length === 0) return
        const passo = evento.key === 'ArrowDown' ? 1 : -1
        setAtiva((i) => {
          if (i < 0) return passo > 0 ? 0 : linhas.length - 1
          return (i + passo + linhas.length) % linhas.length
        })
        return
      }
      case 'Enter':
        // Uma sugestão só abre se foi escolhida.
        if (!mostrarLista && !(sugerindo && ativa >= 0)) return
        evento.preventDefault()
        abrir(linhas[ativa >= 0 ? ativa : 0])
        return
      case 'Escape':
        if (!aberto) return
        evento.preventDefault()
        if (naPagina) return fecharATela()
        setAberto(false)
        setAtiva(-1)
    }
  }

  function aoTeclarNasAbas(evento: KeyboardEvent<HTMLButtonElement>) {
    const atual = ABAS.findIndex((a) => a.aba === aba)
    const destino = {
      ArrowRight: (atual + 1) % ABAS.length,
      ArrowLeft: (atual - 1 + ABAS.length) % ABAS.length,
      Home: 0,
      End: ABAS.length - 1,
    }[evento.key]
    if (destino === undefined) return
    evento.preventDefault()
    trocarDeAba(ABAS[destino].aba)
    abasRef.current[destino]?.focus()
  }

  /** Nas abas e nos botões do menu; o campo trata o Esc dele. */
  function aoTeclarNoMenu(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key !== 'Escape' || evento.defaultPrevented) return
    if (naPagina) return fecharATela()
    // O foco no campo abre o menu: fechar vem depois.
    campo.current?.focus()
    setAberto(false)
  }

  // O menu fecha quando o foco sai da busca (campo, abas e lista). Na página,
  // guardar o teclado do celular também tira o foco, e os resultados ficam.
  function aoSairDaCaixa(evento: FocusEvent<HTMLDivElement>) {
    if (naPagina && !evento.relatedTarget) return
    if (!caixa.current?.contains(evento.relatedTarget)) setAberto(false)
  }

  function textoDoStatus(): string {
    if (buscandoRemotos) {
      if (!demorando) return 'Buscando…'
      return resultados.length > 0
        ? 'Está demorando. Os resultados locais continuam aqui.'
        : 'Está demorando. A busca continua.'
    }
    const n = resultados.length
    return `${n} ${n === 1 ? 'resultado' : 'resultados'}`
  }

  const abaAtual = ABAS.find((a) => a.aba === aba)!

  return (
    <div ref={caixa} onBlur={aoSairDaCaixa} className="contents">
      <div
        data-busca
        data-busca-aberta={telaCheia || undefined}
        className={
          telaCheia
            ? 'fixed inset-0 z-60 flex flex-col bg-fundo px-4 pt-[calc(0.5rem+env(safe-area-inset-top,0px))]'
            : 'relative w-full'
        }
      >
        <div
          className={telaCheia ? 'flex items-center gap-1 pb-2' : 'contents'}
        >
          <div className={naPagina ? 'relative w-full' : 'contents'}>
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
              className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 fill-none stroke-tinta-suave"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              ref={campo}
              id={ID_DO_CAMPO_DA_BUSCA}
              type="search"
              role="combobox"
              aria-label="Buscar artistas, álbuns e músicas"
              aria-expanded={mostrarLista || sugerindo}
              aria-controls={idDaLista}
              aria-autocomplete="list"
              aria-activedescendant={
                (mostrarLista || sugerindo) && ativa >= 0
                  ? idDaLinha(ativa)
                  : undefined
              }
              aria-keyshortcuts="/"
              placeholder="Buscar artistas, álbuns e músicas"
              autoComplete="off"
              spellCheck={false}
              value={texto}
              onChange={(evento) => {
                setTexto(evento.target.value)
                setAberto(true)
                // Texto novo: nenhuma linha escolhida.
                setAtiva(-1)
              }}
              onFocus={() => {
                setUsada(true)
                setAberto(true)
              }}
              onKeyDown={aoTeclarNoCampo}
              className={`peer w-full ${naPagina ? 'h-12' : 'h-10'} rounded-md border border-contorno bg-superficie pr-3.5 pl-10 text-ellipsis text-tinta placeholder:text-tinta-suave focus:border-destaque [&::-webkit-search-cancel-button]:hidden`}
            />

            {/* O atalho, só com o campo vazio e onde há teclado. */}
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-sm border border-contorno/60 px-1.5 font-sans text-xs leading-5 text-tinta-suave min-[1181px]:pointer-fine:peer-placeholder-shown:block peer-focus:hidden!"
            >
              /
            </kbd>
          </div>
          {telaCheia && (
            <button
              type="button"
              aria-label="Fechar a busca"
              // O foco fica no campo até o clique, que o tira de lá.
              onMouseDown={(evento) => evento.preventDefault()}
              onClick={fecharATela}
              className="-mr-2.5 grid size-11 flex-none place-items-center rounded-md"
            >
              <IconeFechar />
            </button>
          )}
        </div>

        {sugerindo && (
          <div
            data-menu-da-busca
            className={naPagina ? MENU_NA_PAGINA : `${MENU} p-2`}
          >
            <Sugestoes
              recentes={recentes}
              idDaLista={idDaLista}
              idDaLinha={idDaLinha}
              sugestoes={sugestoes}
              ativa={ativa}
              aoEscolher={abrir}
            />
          </div>
        )}

        {aberto && !sugerindo && (
          <div
            data-menu-da-busca
            onKeyDown={aoTeclarNoMenu}
            className={naPagina ? MENU_NA_PAGINA : MENU}
          >
            <div
              role="tablist"
              aria-label="Tipo de resultado"
              className={`sticky top-0 z-10 flex gap-6 border-b border-linha px-4 ${naPagina ? '-mx-1 bg-fundo' : 'bg-superficie'}`}
            >
              {ABAS.map((item, i) => (
                <button
                  key={item.aba}
                  ref={(botao) => {
                    abasRef.current[i] = botao
                  }}
                  type="button"
                  role="tab"
                  aria-selected={item.aba === aba}
                  aria-controls={idDaLista}
                  tabIndex={item.aba === aba ? 0 : -1}
                  onClick={() => trocarDeAba(item.aba)}
                  onKeyDown={aoTeclarNasAbas}
                  className={`-mb-px border-b-2 py-3 text-base font-semibold ${
                    item.aba === aba
                      ? 'border-destaque text-tinta'
                      : 'border-transparent text-tinta-suave hover:text-tinta'
                  }`}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>

            <div className="p-2">
              {semInternet && (
                <p
                  role="status"
                  className="flex items-center gap-2 px-3 py-2.5 tipo-pequeno whitespace-nowrap text-tinta-suave max-[360px]:text-[13px]"
                >
                  <IconeSemRede />
                  Sem internet: conecte-se para buscar
                </p>
              )}
              {!temTexto && (
                <p className="px-3 py-4 tipo-pequeno text-tinta-suave">
                  {abaAtual.vazio}
                </p>
              )}

              {mostrarLista && (
                <ul
                  id={idDaLista}
                  role="listbox"
                  aria-label={abaAtual.rotulo}
                  className="flex flex-col gap-0.5"
                >
                  {resultados.map((resultado, i) => (
                    <LinhaDeResultado
                      key={resultado.mbid}
                      id={idDaLinha(i)}
                      resultado={resultado}
                      ativa={i === ativa}
                      aoEscolher={() => abrir(resultado)}
                    />
                  ))}
                </ul>
              )}

              {/* Um só status, sempre na página: o texto muda e o leitor de tela
                o anuncia. Enquanto o MusicBrainz responde, fica visível. */}
              <p
                role="status"
                className={
                  mostrarLista && buscandoRemotos
                    ? 'px-3 pt-1 pb-2 tipo-pequeno text-tinta-suave'
                    : 'sr-only'
                }
              >
                {mostrarLista ? textoDoStatus() : ''}
              </p>

              {mostrarLista && buscandoRemotos && <Esqueleto />}

              {mostrarLista && erroRemoto && (
                <div className="m-1 mt-2 flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-md border border-erro px-3 py-2.5 tipo-pequeno">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                    className="size-5 flex-none fill-none stroke-erro"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7.5v5.5M12 16.5v.01" />
                  </svg>
                  <p role="status" className="min-w-0 flex-1 basis-48">
                    {erroRemoto.message}
                  </p>
                  <TentarDeNovo aoTocar={tentarDeNovo} />
                </div>
              )}

              {mostrarLista && procurarOutros && (
                <BotaoDaBusca aoTocar={procurarOutros} className="m-1 mt-2">
                  Procurar outros artistas
                </BotaoDaBusca>
              )}

              {mostrarLista &&
                !buscandoRemotos &&
                !erroRemoto &&
                !conferindoSalvos &&
                resultados.length === 0 && (
                  <p className="px-3 py-4 tipo-pequeno text-tinta-suave">
                    {semInternet
                      ? `Nada salvo neste aparelho para “${texto.trim()}”.`
                      : `Nada encontrado para “${texto.trim()}”.`}
                  </p>
                )}
            </div>
          </div>
        )}
      </div>
      {aoLado}
    </div>
  )
}

/** Por onde começar, para quem abriu a busca sem saber o quê. */
function Sugestoes({
  idDaLista,
  idDaLinha,
  sugestoes,
  recentes,
  ativa,
  aoEscolher,
}: {
  idDaLista: string
  idDaLinha: (i: number) => string
  sugestoes: readonly ResultadoDaBusca[]
  /** São as últimas aberturas, na ordem, e não um convite. */
  recentes: boolean
  ativa: number
  aoEscolher: (resultado: ResultadoDaBusca) => void
}) {
  const visitante = useVisitante()
  if (sugestoes.length === 0) return null
  if (recentes)
    return (
      <>
        <p className="px-3 pt-3 pb-1.5 font-semibold">Buscas recentes</p>
        <ul id={idDaLista} role="listbox" aria-label="Buscas recentes">
          {sugestoes.map((sugestao, i) => (
            <LinhaDeResultado
              key={sugestao.mbid}
              id={idDaLinha(i)}
              resultado={sugestao}
              ativa={i === ativa}
              aoEscolher={() => aoEscolher(sugestao)}
            />
          ))}
        </ul>
      </>
    )
  const grupos = ABAS.filter(({ aba }) => sugestoes.some((s) => s.aba === aba))
  return (
    <>
      <p className="px-3 pt-2 tipo-titulo">Por qual artista você começa?</p>
      {visitante && (
        <p className="px-3 pt-0.5 pb-1.5 text-[15px] text-tinta-suave">
          Grátis. A conta só é pedida na hora de guardar.
        </p>
      )}
      <div id={idDaLista} role="listbox" aria-label="Sugestões">
        {grupos.map(({ aba, rotulo }) => (
          <div key={aba} role="group" aria-label={rotulo}>
            {grupos.length > 1 && (
              <p
                aria-hidden="true"
                className="px-3 pt-2 pb-1 tipo-rotulo text-tinta-suave"
              >
                {rotulo}
              </p>
            )}
            <ul role="presentation">
              {sugestoes.map(
                (sugestao, i) =>
                  sugestao.aba === aba && (
                    <LinhaDeResultado
                      key={sugestao.mbid}
                      id={idDaLinha(i)}
                      resultado={sugestao}
                      ativa={i === ativa}
                      aoEscolher={() => aoEscolher(sugestao)}
                    />
                  ),
              )}
            </ul>
          </div>
        ))}
      </div>
    </>
  )
}

/** Linhas de esqueleto enquanto o MusicBrainz não responde. */
function Esqueleto() {
  return (
    <div
      data-testid="esqueleto"
      aria-hidden="true"
      className="flex flex-col gap-0.5"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex min-h-14 items-center gap-3 px-3 py-1.5">
          <span className="size-11 flex-none animate-pulse rounded-[2px] bg-superficie-elevada" />
          <span className="flex-1 space-y-2">
            <span className="block h-3 w-2/5 animate-pulse rounded-sm bg-superficie-elevada" />
            <span className="block h-2.5 w-1/4 animate-pulse rounded-sm bg-superficie-elevada" />
          </span>
        </div>
      ))}
    </div>
  )
}
