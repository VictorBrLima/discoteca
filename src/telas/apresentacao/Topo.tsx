import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Busca, ID_DO_CAMPO_DA_BUSCA } from '../../componentes/busca/Busca'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeFechar } from '../../componentes/icones'
import { Logotipo } from '../../componentes/Logotipo'
import { SUGESTOES } from './exemplos'
import { abrirABusca, irParaAParte, type Parte } from './irPara'

const PARTES: readonly [Parte, string][] = [
  ['trilhas', 'Trilhas'],
  ['comunidade', 'Comunidade'],
  ['diario', 'Diário'],
  ['spotify', 'Spotify'],
]

/**
 * O topo da página inicial sem conta: as partes dela, a busca do app, que
 * sugere por onde começar, e a conta. No celular, a busca e o menu abrem por
 * botões.
 */
export function TopoDaApresentacao({
  aoEntrar,
  aoCriarConta,
  etiqueta,
}: {
  aoEntrar: () => void
  aoCriarConta: () => void
  /** O nome do ambiente de testes. */
  etiqueta?: ReactNode
}) {
  const idDoMenu = useId()
  const topo = useRef<HTMLElement>(null)
  const botaoDoMenu = useRef<HTMLButtonElement>(null)
  /** Quem abriu a busca, para o foco voltar a ele. */
  const abridor = useRef<HTMLElement | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    if (!menu) return
    function teclar(evento: KeyboardEvent) {
      if (evento.key !== 'Escape') return
      setMenu(false)
      botaoDoMenu.current?.focus()
    }
    function tocar(evento: PointerEvent) {
      if (!topo.current?.contains(evento.target as Node)) setMenu(false)
    }
    document.addEventListener('keydown', teclar)
    document.addEventListener('pointerdown', tocar)
    return () => {
      document.removeEventListener('keydown', teclar)
      document.removeEventListener('pointerdown', tocar)
    }
  }, [menu])

  // Fechada com o foco ainda nela (Esc ou Fechar), a busca o devolve.
  function aoMudarABusca(aberta: boolean) {
    setBuscando(aberta)
    if (aberta) return setMenu(false)
    const campo = document.getElementById(ID_DO_CAMPO_DA_BUSCA)
    if (document.activeElement === campo) devolverOFoco()
  }

  function devolverOFoco() {
    if (abridor.current?.isConnected)
      abridor.current.focus({ preventScroll: true })
    else (document.activeElement as HTMLElement | null)?.blur()
  }

  function linkDaParte(
    [parte, nome]: readonly [Parte, string],
    classe: string,
  ) {
    return (
      <a
        key={parte}
        href={`#${parte}`}
        onClick={(evento) => {
          evento.preventDefault()
          setMenu(false)
          irParaAParte(parte, 'smooth')
        }}
        className={`no-underline ${classe}`}
      >
        {nome}
      </a>
    )
  }

  return (
    <>
      <header
        ref={topo}
        className={`topo-da-apresentacao sticky top-0 z-50 border-b border-linha bg-fundo ${buscando ? 'buscando' : ''}`}
      >
        <div className="conteudo flex h-[71px] items-center gap-[26px] max-[900px]:gap-2 max-[360px]:gap-1.5">
          <Link
            to="/"
            aria-label="Discoteca, Início"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex flex-none rounded-sm py-1"
          >
            <Logotipo className="text-[22px]! max-[360px]:text-[18px]!" />
          </Link>
          {etiqueta}
          <nav
            aria-label="Principal"
            className="flex gap-[26px] max-[1000px]:gap-4 max-[900px]:hidden"
          >
            {PARTES.map((parte) =>
              linkDaParte(
                parte,
                'leading-[44px] tipo-rotulo text-tinta-suave hover:text-tinta',
              ),
            )}
          </nav>
          <div
            className="campo-da-busca"
            onFocus={(evento) => {
              const antes = evento.relatedTarget
              if (
                antes instanceof HTMLElement &&
                !evento.currentTarget.contains(antes)
              )
                abridor.current = antes
              else if (!antes) abridor.current = null
            }}
          >
            <Busca
              sugestoes={SUGESTOES}
              aoMudar={aoMudarABusca}
              aoLado={
                <button
                  type="button"
                  // O foco fica no campo até o clique, que o devolve.
                  onMouseDown={(evento) => evento.preventDefault()}
                  onClick={devolverOFoco}
                  className={`fechar-a-busca ${BOTAO_SECUNDARIO} hidden`}
                >
                  Fechar
                </button>
              }
            />
          </div>
          <button
            type="button"
            onClick={abrirABusca}
            aria-label="Buscar"
            className="ml-auto grid size-11 flex-none place-items-center rounded-md border border-contorno min-[901px]:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-[22px] fill-none stroke-current"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 5 5" />
            </svg>
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={aoEntrar}
            className={`${BOTAO_SECUNDARIO} flex-none max-[900px]:hidden`}
          >
            Entrar
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={aoCriarConta}
            className={`${BOTAO_PRIMARIO} flex-none max-[900px]:px-3.5 max-[360px]:px-2.5`}
          >
            Criar conta
          </button>
          <button
            ref={botaoDoMenu}
            type="button"
            aria-label="Menu"
            aria-expanded={menu}
            aria-controls={idDoMenu}
            onClick={() => setMenu(!menu)}
            className="grid size-11 flex-none place-items-center rounded-md border border-contorno min-[901px]:hidden"
          >
            {menu ? (
              <IconeFechar />
            ) : (
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-[22px] fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
        <nav
          id={idDoMenu}
          hidden={!menu}
          aria-label="Partes da página"
          className="absolute inset-x-0 top-full grid border-b border-contorno bg-fundo px-4 pt-2 pb-4 shadow-menu hidden:hidden min-[901px]:hidden"
        >
          {[...PARTES, ['perguntas', 'Perguntas'] as const].map((parte) =>
            linkDaParte(
              parte,
              'border-b border-linha text-[17px] leading-[52px] font-semibold',
            ),
          )}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              // O diálogo devolve o foco a quem o abriu, e este botão some.
              botaoDoMenu.current?.focus()
              setMenu(false)
              aoEntrar()
            }}
            className="text-left text-[17px] leading-[52px] font-semibold"
          >
            Entrar
          </button>
        </nav>
      </header>
      {/* Só escurece: o toque fora já fecha a busca, que perde o foco. */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-[rgb(12_10_8/0.72)] transition-opacity duration-200 ${buscando ? '' : 'pointer-events-none opacity-0'}`}
      />
    </>
  )
}
