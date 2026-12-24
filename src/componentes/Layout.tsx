import { useEffect, useRef, type ReactNode } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useMatches,
  type Params,
} from 'react-router'
import { useAmbiente } from '../contextoAmbiente'
import { useConferenciaAoAbrir } from '../dados/useConferenciaAoAbrir'
import { Busca } from './busca/Busca'
import { ContextoCaminho, useCaminhoPercorrido } from './caminho'
import {
  IconeBiblioteca,
  IconeDiario,
  IconeEngrenagem,
  IconeMusica,
  IconePessoa,
} from './icones'
import { FaixasDoApp } from './FaixasDoApp'
import { Logotipo } from './Logotipo'

// Topo fixo do DESIGN.md, com a busca (F1-5), a Biblioteca (F1-10), Minhas
// Músicas (F1-9b) e as Configurações (F1-7). O Diário e a troca de tema
// entram com as entregas deles.
/** O que cada rota diz ao Layout pelo `handle`. */
export interface ManejoDaRota {
  /** A tela desenha a faixa de largura total; o contêiner fica com ela. */
  larguraTotal?: boolean
  /**
   * Qual tela é esta, para o foco: endereços diferentes da mesma tela (as
   * abas do Artista) não levam o foco ao título. Sem ela, vale o endereço.
   */
  tela?: (params: Params) => string
}

export function Layout() {
  const { faixaQA } = useAmbiente()
  const { pathname } = useLocation()
  const rota = useMatches().at(-1)
  const manejo = rota?.handle as ManejoDaRota | undefined
  const tela = manejo?.tela?.(rota?.params ?? {}) ?? pathname
  const caminho = useCaminhoPercorrido()
  const conteudo = useRef<HTMLElement>(null)
  const primeiraTela = useRef(true)
  useConferenciaAoAbrir()

  // Ao trocar de tela, o foco vai para o título dela: quem usa leitor de tela
  // ouve onde chegou, e o Tab recomeça do conteúdo novo. Na primeira tela o
  // foco fica onde o navegador o pôs.
  useEffect(() => {
    if (primeiraTela.current) {
      primeiraTela.current = false
      return
    }
    conteudo.current?.querySelector<HTMLElement>('h1')?.focus()
  }, [tela])

  return (
    <ContextoCaminho value={caminho}>
      <div className="min-h-dvh">
        <a
          href="#conteudo"
          onClick={(evento) => {
            // As rotas usam o #, então o atalho move o foco em vez de navegar.
            evento.preventDefault()
            conteudo.current?.focus()
          }}
          className="sr-only z-[60] rounded-md bg-primario tipo-rotulo text-primario-tinta focus:not-sr-only focus:px-4 focus:py-2 focus:fixed focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </a>
        {faixaQA && (
          <div className="border-b border-cobalto bg-faixa-qa">
            <p className="conteudo flex items-center gap-3 py-2.5 tipo-pequeno">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
                className="size-5 flex-none fill-none stroke-destaque"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 3h6M10 3v6l-5 9.5A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3M7.5 15h9" />
              </svg>
              QA: ambiente de testes. Os dados daqui não se misturam com os
              reais.
            </p>
          </div>
        )}
        <FaixasDoApp />
        <header className="sticky top-0 z-50 border-b border-linha bg-fundo">
          <div className="conteudo flex min-h-[68px] items-center gap-x-4 max-[760px]:flex-wrap gap-y-3 py-3.5">
            <Link
              to="/"
              aria-label="Discoteca, Início"
              className="inline-flex rounded-sm py-1"
            >
              <Logotipo />
            </Link>
            {faixaQA && (
              // A faixa some ao rolar; a etiqueta fica no topo fixo.
              <abbr
                title="Ambiente de testes"
                className="rounded-sm border border-cobalto bg-faixa-qa px-2 py-0.5 text-[13px] leading-5 font-semibold no-underline"
              >
                QA
              </abbr>
            )}
            {/* No celular, a busca desce para uma segunda linha, de largura total. */}
            <div className="ml-auto w-full max-w-[460px] max-[760px]:order-last max-[760px]:max-w-none">
              <Busca />
            </div>
            {/* Na tela larga, o Início também tem nome no topo; abaixo de
                1000px ele tiraria espaço da busca, e o logotipo leva ao Início. */}
            <LinkDoTopo
              para="/"
              nome="Início"
              ativo={pathname === '/'}
              icone={null}
              className="max-[1000px]:hidden"
            />
            {/* No celular, os quatro ficam na primeira linha, à direita. */}
            <LinkDoTopo
              para="/biblioteca"
              nome="Biblioteca"
              ativo={pathname === '/biblioteca'}
              icone={<IconeBiblioteca />}
              className="max-[760px]:ml-auto"
            />
            <LinkDoTopo
              para="/diario"
              nome="Diário"
              ativo={pathname === '/diario'}
              icone={<IconeDiario />}
              className="-ml-3 max-[340px]:-ml-4"
            />
            {/* Um link só para as Favoritas e as Listas (decisão 0025). */}
            <LinkDoTopo
              para="/minhas-musicas"
              nome="Minhas Músicas"
              ativo={
                pathname === '/minhas-musicas' ||
                /^\/listas(\/|$)/.test(pathname)
              }
              icone={<IconeMusica />}
              className="-ml-3 max-[340px]:-ml-4"
            />
            {/* O Perfil (Fase 2) fica num ícone, como as Configurações, para não
                apertar os links de texto (decisão 0033). */}
            <NavLink
              to="/perfil"
              aria-label="Perfil"
              title="Perfil"
              className={({ isActive }) =>
                `relative inline-flex size-11 flex-none items-center justify-center rounded-md transition-colors hover:bg-superficie hover:text-tinta max-[760px]:-ml-3 max-[340px]:-ml-4 ${isActive ? 'text-tinta after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:bg-destaque' : 'text-tinta-suave'}`
              }
            >
              <IconePessoa />
            </NavLink>
            <NavLink
              to="/configuracoes"
              aria-label="Configurações"
              title="Configurações"
              className={({ isActive }) =>
                `relative inline-flex size-11 flex-none items-center justify-center rounded-md transition-colors hover:bg-superficie hover:text-tinta max-[760px]:-ml-3 max-[340px]:-ml-4 ${isActive ? 'text-tinta after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:bg-destaque' : 'text-tinta-suave'}`
              }
            >
              <IconeEngrenagem />
            </NavLink>
          </div>
        </header>
        {/* No celular, o espaço no fim deixa a última linha subir acima de
            dois avisos, que ocupam a largura toda. */}
        <main
          ref={conteudo}
          id="conteudo"
          tabIndex={-1}
          className={
            manejo?.larguraTotal
              ? 'pb-16 outline-none max-[760px]:pb-44'
              : 'conteudo pt-12 pb-16 outline-none max-[760px]:pt-8 max-[760px]:pb-44'
          }
        >
          <Outlet />
        </main>
      </div>
    </ContextoCaminho>
  )
}

/**
 * Um link do topo. No celular vira um ícone de 44px; até 340px os ícones se
 * encostam, para caberem na linha do logotipo com a etiqueta do QA.
 */
function LinkDoTopo({
  para,
  nome,
  ativo,
  icone,
  className = '',
}: {
  para: string
  nome: string
  ativo: boolean
  icone: ReactNode
  className?: string
}) {
  return (
    <Link
      to={para}
      aria-label={nome}
      aria-current={ativo ? 'page' : undefined}
      className={`relative inline-flex min-h-11 flex-none items-center justify-center rounded-md px-3 tipo-rotulo no-underline transition-colors hover:bg-superficie hover:text-tinta max-[760px]:w-11 max-[760px]:px-0 ${ativo ? 'text-tinta after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:bg-destaque' : 'text-tinta-suave'} ${className}`}
    >
      <span className="max-[760px]:hidden">{nome}</span>
      <span className="min-[760px]:hidden">{icone}</span>
    </Link>
  )
}
