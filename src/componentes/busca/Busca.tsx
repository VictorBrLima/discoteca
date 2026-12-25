import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import { useNavigate } from 'react-router'
import { useRegistro } from '../../dados/contextoBanco'
import type { BuscaAberta, RetratoDaBusca } from '../../dados/banco'
import { LinhaDeResultado } from './LinhaDeResultado'
import {
  enderecoDoResultado,
  type Aba,
  type ResultadoDaBusca,
} from './resultados'
import { useBusca } from './useBusca'

/** O id do campo, para o Início levar o foco até ele (botão Buscar um artista). */
export const ID_DO_CAMPO_DA_BUSCA = 'campo-da-busca'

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
 * A busca do topo (DESIGN.md, Navigation e "Linha de resultado de busca"):
 * um combobox com o menu de resultados embaixo, em abas. Setas escolhem,
 * Enter abre o escolhido (ou o primeiro) e Esc fecha.
 */
export function Busca() {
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

  const { resultados, buscandoRemotos, erroRemoto, demorando } = useBusca(
    texto,
    aba,
    usada,
  )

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

  const idDaLinha = (i: number) => `${id}-linha-${i}`
  const temTexto = texto.trim() !== ''
  const mostrarLista = aberto && temTexto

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
        if (resultados.length === 0) return
        const passo = evento.key === 'ArrowDown' ? 1 : -1
        setAtiva((i) => {
          if (i < 0) return passo > 0 ? 0 : resultados.length - 1
          return (i + passo + resultados.length) % resultados.length
        })
        return
      }
      case 'Enter':
        if (!mostrarLista) return
        evento.preventDefault()
        abrir(resultados[ativa >= 0 ? ativa : 0])
        return
      case 'Escape':
        if (!aberto) return
        evento.preventDefault()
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
    if (destino === undefined) {
      if (evento.key === 'Escape') {
        setAberto(false)
        campo.current?.focus()
      }
      return
    }
    evento.preventDefault()
    trocarDeAba(ABAS[destino].aba)
    abasRef.current[destino]?.focus()
  }

  // O menu fecha quando o foco sai da busca (campo, abas e lista).
  function aoSairDaCaixa(evento: FocusEvent<HTMLDivElement>) {
    if (!caixa.current?.contains(evento.relatedTarget)) setAberto(false)
  }

  function textoDoStatus(): string {
    if (buscandoRemotos) {
      if (!demorando) return 'Buscando no MusicBrainz…'
      return resultados.length > 0
        ? 'Está demorando. Os resultados locais continuam aqui.'
        : 'Está demorando. A busca no MusicBrainz continua.'
    }
    const n = resultados.length
    return `${n} ${n === 1 ? 'resultado' : 'resultados'}`
  }

  const abaAtual = ABAS.find((a) => a.aba === aba)!

  return (
    <div ref={caixa} onBlur={aoSairDaCaixa} className="relative w-full">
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
        aria-expanded={mostrarLista}
        aria-controls={idDaLista}
        aria-autocomplete="list"
        aria-activedescendant={
          mostrarLista && ativa >= 0 ? idDaLinha(ativa) : undefined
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
        className="peer h-10 w-full rounded-md border border-contorno bg-superficie pr-3.5 pl-10 text-tinta placeholder:text-tinta-suave focus:border-destaque [&::-webkit-search-cancel-button]:hidden"
      />

      {/* O atalho, só com o campo vazio e onde há teclado. */}
      <kbd
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-sm border border-contorno/60 px-1.5 font-sans text-xs leading-5 text-tinta-suave min-[1181px]:pointer-fine:peer-placeholder-shown:block peer-focus:hidden!"
      >
        /
      </kbd>

      {aberto && (
        <div className="absolute top-full right-0 z-50 mt-2 max-h-[min(70vh,640px)] w-[min(calc(100vw-32px),520px)] overflow-y-auto rounded-md border border-linha bg-superficie shadow-menu max-[1100px]:left-0 max-[1100px]:right-auto max-[760px]:right-0 max-[760px]:w-auto">
          <div
            role="tablist"
            aria-label="Tipo de resultado"
            className="sticky top-0 z-10 flex gap-6 border-b border-linha bg-superficie px-4"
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
              <p
                role="status"
                className="m-1 mt-2 flex items-center gap-3 rounded-md border border-erro px-3 py-2.5 tipo-pequeno"
              >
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
                {erroRemoto.message}
              </p>
            )}

            {mostrarLista &&
              !buscandoRemotos &&
              !erroRemoto &&
              resultados.length === 0 && (
                <p className="px-3 py-4 tipo-pequeno text-tinta-suave">
                  Nada encontrado para “{texto.trim()}”.
                </p>
              )}
          </div>
        </div>
      )}
    </div>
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
