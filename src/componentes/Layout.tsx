import {
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useMatches,
  useNavigation,
  useNavigationType,
  type Params,
} from 'react-router'
import { ContextoDaIntencao } from '../conta/useAoEntrar'
import { useVisitante } from '../conta/useVisitante'
import { useAmbiente } from '../contextoAmbiente'
import { useConferenciaAoAbrir } from '../dados/useConferenciaAoAbrir'
import { usePushAoAbrir } from '../pwa/usePushAoAbrir'
import { useSpotifyAoAbrir } from '../dados/useSpotifyAoAbrir'
import { contar } from '../dominio/numeros'
import { PARA_COMECAR_O_DIARIO } from '../telas/apresentacao/irPara'
import { TopoDaApresentacao } from '../telas/apresentacao/porDemanda'
import { prenderNoEscuro } from '../tema'
import { Chegando } from '../telas/NaoAbriu'
import { useAvisosNovos } from '../telas/comunidade/useComunidade'
import { useDepoisDoLogin } from '../telas/conta/useDepoisDoLogin'
import { AvisoDeArmazenamento } from './AvisoDeArmazenamento'
import type { ABRIR_A_BUSCA } from './busca/abrirABusca'
import { Busca, ID_DO_CAMPO_DA_BUSCA } from './busca/Busca'
import { ID_DA_BARRA } from './posicaoFlutuante'
import { useTopoEscondido } from './useTopoEscondido'
import { ContextoCaminho, useCaminhoPercorrido } from './caminho'
import {
  IconeBiblioteca,
  IconeBuscar,
  IconeDiario,
  IconeEngrenagem,
  IconeInicio,
  IconeLista,
  IconeMusica,
  IconePessoa,
  IconeRegistrar,
} from './icones'
import { BOTAO_PRIMARIO } from './estilos'
import { FaixaQA } from './FaixaQA'
import { FaixasDoApp } from './FaixasDoApp'
import { Logotipo } from './Logotipo'
import { useRegistroDeEscuta } from './registroDeEscuta'
import { ProvedorDoRegistroDeEscuta } from './RegistrarUmDisco'
import { useAtalhoDoIcone } from './useAtalhoDoIcone'
import { useCelular } from './useCelular'

// Topo fixo do DESIGN.md, com a busca (F1-5), as telas principais e as
// Configurações (F1-7). No celular, as telas principais ficam numa barra no pé
// da janela, com nome, e o topo some ao rolar para baixo (decisão 0053).
/** O que cada rota diz ao Layout pelo `handle`. */
export interface ManejoDaRota {
  /** A tela desenha a faixa de largura total; o contêiner fica com ela. */
  larguraTotal?: boolean
  /** A tela cabe na janela, e só as listas dela rolam (decisão 0048). */
  telaFixa?: boolean
  /**
   * Qual tela é esta, para o foco: endereços diferentes da mesma tela (as
   * abas do Artista) não levam o foco ao título. Sem ela, vale o endereço. No
   * celular, a Biblioteca junta telas que no computador são separadas.
   */
  tela?: (params: Params, celular: boolean) => string
}

export function Layout() {
  const { faixaQA } = useAmbiente()
  const { pathname, state } = useLocation()
  const tipoDeNavegacao = useNavigationType()
  const celular = useCelular()
  const visitante = useVisitante()
  // O Início sem conta tem o topo dele e só existe no escuro (decisão 0069).
  const apresentacao = pathname === '/' ? visitante : null
  const naApresentacao = apresentacao !== null
  useLayoutEffect(
    () => (naApresentacao ? prenderNoEscuro() : undefined),
    [naApresentacao],
  )
  const rota = useMatches().at(-1)
  const manejo = rota?.handle as ManejoDaRota | undefined
  const tela = manejo?.tela?.(rota?.params ?? {}, celular) ?? pathname
  const caminho = useCaminhoPercorrido()
  const conteudo = useRef<HTMLElement>(null)
  const primeiraTela = useRef(true)
  const topo = useRef<HTMLElement>(null)
  const topoEscondido = useTopoEscondido(topo, tela)
  useConferenciaAoAbrir()
  usePushAoAbrir()
  useSpotifyAoAbrir()
  const pendente = useDepoisDoLogin()
  const abrindo = useNavigation().state !== 'idle'

  // Ao trocar de tela, o foco vai para o título dela: quem usa leitor de tela
  // ouve onde chegou, e o Tab recomeça do conteúdo novo. Na primeira tela o
  // foco fica onde o navegador o pôs. O "Buscar um artista" do celular leva até
  // o campo, que se abre; o Voltar não o abre de novo.
  const focarATela = useEffectEvent(() => {
    conteudo.current?.querySelector<HTMLElement>('h1')?.focus()
    if (
      tipoDeNavegacao !== 'POP' &&
      (state as Partial<typeof ABRIR_A_BUSCA> | null)?.abrirABusca
    )
      document.getElementById(ID_DO_CAMPO_DA_BUSCA)?.focus()
  })
  // Virar o aparelho troca a navegação, mas a pessoa não saiu de onde estava.
  const eraCelular = useRef(celular)
  useEffect(() => {
    const virou = eraCelular.current !== celular
    eraCelular.current = celular
    if (primeiraTela.current) {
      primeiraTela.current = false
      return
    }
    if (!virou) focarATela()
  }, [tela, celular])

  return (
    <ContextoCaminho value={caminho}>
      <ContextoDaIntencao value={pendente}>
        <ProvedorDoRegistroDeEscuta>
          <AtalhoDoIcone />
          <div
            // Sem o topo à vista, o que fica preso embaixo dele sobe (`--topo`).
            className={`min-h-dvh ${topoEscondido ? 'max-[760px]:not-has-[[data-no-topo]:focus-within]:[--topo:0px]' : ''} ${manejo?.telaFixa ? 'tela-fixa:flex tela-fixa:h-dvh tela-fixa:flex-col tela-fixa:overflow-hidden' : ''}`}
          >
            <a
              href="#conteudo"
              onClick={(evento) => {
                // Só o foco muda: o endereço e o Voltar ficam como estavam.
                evento.preventDefault()
                conteudo.current?.focus()
              }}
              className="sr-only z-[60] rounded-md bg-primario tipo-rotulo text-primario-tinta focus:not-sr-only focus:px-4 focus:py-2 focus:fixed focus:top-3 focus:left-3"
            >
              Pular para o conteúdo
            </a>
            {abrindo && <Chegando />}
            <FaixaQA />
            <FaixasDoApp />
            {apresentacao ? (
              // O lugar do topo já fica guardado.
              <Suspense fallback={<div className="h-[72px]" />}>
                <TopoDaApresentacao
                  aoEntrar={() => apresentacao.pedirConta()}
                  aoCriarConta={() =>
                    apresentacao.pedirConta(PARA_COMECAR_O_DIARIO)
                  }
                  etiqueta={faixaQA && <EtiquetaQA />}
                />
              </Suspense>
            ) : (
              <header
                ref={topo}
                // Pelo `top`, e não por transform, que prenderia a barra do pé a ele.
                // Com o foco dentro, na busca, ele volta.
                className={`sticky top-0 z-50 border-b border-linha bg-fundo transition-[top] duration-200 motion-reduce:transition-none ${topoEscondido ? 'max-[760px]:not-has-[[data-no-topo]:focus-within]:-top-40' : ''}`}
              >
                <div className="conteudo flex min-h-[68px] items-center gap-x-4 py-3.5 max-[760px]:min-h-0 max-[760px]:py-2">
                  <Link
                    to="/"
                    aria-label="Discoteca, Início"
                    data-no-topo
                    className="inline-flex rounded-sm py-1"
                  >
                    <Logotipo />
                  </Link>
                  {faixaQA && <EtiquetaQA />}
                  {/* No celular, a busca é a página Buscar (decisão 0093). */}
                  {!celular && (
                    <div data-no-topo className="ml-auto w-full max-w-[460px]">
                      <Busca />
                    </div>
                  )}
                  <nav
                    id={ID_DA_BARRA}
                    aria-label="Principal"
                    className="flex flex-none items-center gap-1 max-[760px]:fixed max-[760px]:inset-x-0 max-[760px]:bottom-0 max-[760px]:z-50 max-[760px]:grid max-[760px]:h-(--barra) max-[760px]:grid-cols-5 max-[760px]:items-stretch max-[760px]:gap-0 max-[760px]:border-t max-[760px]:border-linha max-[760px]:bg-fundo max-[760px]:px-1 max-[760px]:pb-[env(safe-area-inset-bottom,0px)]"
                  >
                    {celular ? (
                      <LinksDaBarra
                        pathname={pathname}
                        visitante={visitante !== null}
                      />
                    ) : (
                      <>
                        <LinksDoTopo
                          pathname={pathname}
                          visitante={visitante !== null}
                        />
                        <RegistrarNoTopo />
                      </>
                    )}
                  </nav>
                  {/* O Perfil (Fase 2) e as Configurações, com o nome embaixo do
                ícone (decisões 0084 e 0096). */}
                  <div
                    data-no-topo
                    className="-mr-1.5 -ml-2 flex flex-none max-[760px]:ml-auto"
                  >
                    {visitante ? (
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => visitante.pedirConta()}
                        className={`mr-1.5 ml-2 ${BOTAO_PRIMARIO}`}
                      >
                        Entrar
                      </button>
                    ) : (
                      <>
                        <AtalhoDoTopo
                          para="/perfil"
                          nome="Perfil"
                          icone={<IconePessoa />}
                        />
                        <AtalhoDoTopo
                          para="/configuracoes"
                          nome="Configurações"
                          icone={<IconeEngrenagem />}
                        />
                      </>
                    )}
                  </div>
                </div>
              </header>
            )}
            {/* No celular, o espaço no fim deixa a última linha subir acima de
            dois avisos, que ocupam a largura toda. */}
            <main
              ref={conteudo}
              id="conteudo"
              tabIndex={-1}
              className={
                naApresentacao
                  ? 'outline-none'
                  : `outline-none max-[760px]:pb-[calc(11rem+var(--barra))] ${
                      manejo?.larguraTotal
                        ? 'pb-16'
                        : `conteudo pt-12 pb-16 max-[760px]:pt-8 ${manejo?.telaFixa ? 'tela-fixa:min-h-0 tela-fixa:w-full tela-fixa:flex-1 tela-fixa:overflow-y-auto tela-fixa:pt-6 tela-fixa:pb-0' : ''}`
                    }`
              }
            >
              <Outlet />
              <AvisoDeArmazenamento />
            </main>
          </div>
        </ProvedorDoRegistroDeEscuta>
      </ContextoDaIntencao>
    </ContextoCaminho>
  )
}

/** Dentro do provedor, que abre o registro de escuta. */
function AtalhoDoIcone() {
  useAtalhoDoIcone()
  return null
}

/** A faixa do QA some ao rolar; a etiqueta fica no topo fixo. */
function EtiquetaQA() {
  return (
    <abbr
      title="Ambiente de testes"
      className="rounded-sm border border-cobalto bg-faixa-qa px-2 py-0.5 text-xs leading-5 font-semibold no-underline"
    >
      QA
    </abbr>
  )
}

/**
 * O Registrar do topo do computador (decisão 0096): o mesmo da barra do
 * celular, no amarelo cheio, para se achar em qualquer tela. Até 1100px,
 * o nome desce para baixo do ícone, e a busca ganha o espaço.
 */
function RegistrarNoTopo() {
  const registro = useRegistroDeEscuta()
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      title="Registrar escuta"
      onClick={() => registro?.registrar()}
      className="mx-1 inline-flex min-h-11 flex-none items-center gap-2 rounded-md bg-primario px-3.5 tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover max-[1100px]:flex-col max-[1100px]:justify-center max-[1100px]:gap-0.5 max-[1100px]:px-2"
    >
      <IconeRegistrar />
      <span className="max-[1100px]:text-xs max-[1100px]:leading-none">
        Registrar
      </span>
    </button>
  )
}

/**
 * O Perfil e as Configurações, no canto do topo. De 760 a 900px, onde o nome
 * tiraria a busca da tela, é só o ícone.
 */
function AtalhoDoTopo({
  para,
  nome,
  icone,
}: {
  para: string
  nome: string
  icone: ReactNode
}) {
  return (
    <NavLink
      to={para}
      title={nome}
      className={({ isActive }) =>
        `relative inline-flex h-11 min-w-11 flex-none flex-col items-center justify-center gap-1 rounded-md px-1.5 no-underline transition-colors hover:bg-superficie hover:text-tinta ${isActive ? 'text-tinta after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:bg-destaque' : 'text-tinta-suave'}`
      }
    >
      {icone}
      <span className="text-xs leading-none font-semibold min-[760px]:max-[900px]:sr-only">
        {nome}
      </span>
    </NavLink>
  )
}

interface PropsDosLinks {
  pathname: string
  visitante: boolean
}

/** A Biblioteca do celular junta as músicas, as listas e as trilhas. */
const NA_BIBLIOTECA = /^\/(biblioteca|minhas-musicas|listas|jornadas)(\/|$)/

/** A barra do celular (decisão 0093): o Registrar no centro. */
function LinksDaBarra({ pathname, visitante }: PropsDosLinks) {
  const registro = useRegistroDeEscuta()
  const novos = useAvisosNovos()
  const noBuscar = visitante
    ? /^\/(explorar|genero|decada)(\/|$)/
    : /^\/(explorar|genero|decada|trilhas|novidades|comunidade|correcoes)(\/|$)/

  // Na própria página, a lupa abre o campo, como o toque nele.
  function tocarNaLupa(evento: MouseEvent) {
    if (pathname !== '/explorar') return
    evento.preventDefault()
    document.getElementById(ID_DO_CAMPO_DA_BUSCA)?.focus()
  }

  return (
    <>
      <LinkDoTopo
        para="/"
        nome="Início"
        ativo={pathname === '/'}
        icone={<IconeInicio className="size-[22px]" />}
      />
      <LinkDoTopo
        para="/explorar"
        nome="Buscar"
        ativo={noBuscar.test(pathname)}
        icone={<IconeBuscar className="size-7" />}
        novos={visitante ? 0 : novos}
        aoTocar={tocarNaLupa}
      />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Registrar escuta"
        onClick={() => registro?.registrar()}
        className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-md tipo-rotulo text-destaque"
      >
        <IconeRegistrar className="size-7" />
        <span className="text-xs leading-none">Registrar</span>
      </button>
      {visitante ? (
        <>
          <LinkDoTopo
            para="/trilhas"
            nome="Trilhas"
            ativo={/^\/trilhas(\/|$)/.test(pathname)}
            icone={<IconeLista className="size-[22px]" />}
          />
          <LinkDoTopo
            para="/novidades"
            nome="Novidades"
            ativo={pathname === '/novidades'}
            icone={<IconeMusica className="size-[22px]" />}
          />
        </>
      ) : (
        <>
          <LinkDoTopo
            para="/diario"
            nome="Diário"
            ativo={pathname === '/diario'}
            icone={<IconeDiario className="size-[22px]" />}
          />
          <LinkDoTopo
            para="/biblioteca"
            nome="Biblioteca"
            ativo={NA_BIBLIOTECA.test(pathname)}
            icone={<IconeBiblioteca className="size-[22px]" />}
          />
        </>
      )}
    </>
  )
}

/** As telas principais no topo do computador. */
function LinksDoTopo({ pathname, visitante }: PropsDosLinks) {
  const novos = useAvisosNovos()
  return (
    <>
      {/* Até a tela larga, o nome tiraria espaço da busca, e o logotipo leva ao
          Início. */}
      <LinkDoTopo
        para="/"
        nome="Início"
        ativo={pathname === '/'}
        className="max-[1000px]:hidden"
      />
      {/* As trilhas, as Novidades e a Comunidade, com o número dos avisos novos
          dela (decisão 0058). */}
      <LinkDoTopo
        para="/explorar"
        nome="Explorar"
        ativo={(visitante
          ? /^\/(explorar|genero|decada)(\/|$)/
          : /^\/(explorar|genero|decada|trilhas|novidades|comunidade|correcoes|jornadas)(\/|$)/
        ).test(pathname)}
        novos={visitante ? 0 : novos}
      />
      {visitante ? (
        <>
          <LinkDoTopo
            para="/trilhas"
            nome="Trilhas"
            ativo={/^\/trilhas(\/|$)/.test(pathname)}
          />
          <LinkDoTopo
            para="/novidades"
            nome="Novidades"
            ativo={pathname === '/novidades'}
          />
        </>
      ) : (
        <>
          <LinkDoTopo
            para="/biblioteca"
            nome="Biblioteca"
            ativo={/^\/biblioteca(\/|$)/.test(pathname)}
          />
          <LinkDoTopo
            para="/diario"
            nome="Diário"
            ativo={pathname === '/diario'}
          />
          {/* Um link só para as Favoritas e as Listas (decisão 0025). */}
          <LinkDoTopo
            para="/minhas-musicas"
            nome="Minhas Músicas"
            curto="Músicas"
            ativo={
              pathname === '/minhas-musicas' || /^\/listas(\/|$)/.test(pathname)
            }
          />
        </>
      )}
    </>
  )
}

/** Uma tela principal: no topo, o nome; na barra do celular, ícone e nome. */
function LinkDoTopo({
  para,
  nome,
  curto = nome,
  ativo,
  icone,
  novos = 0,
  aoTocar,
  className = '',
}: {
  para: string
  nome: string
  /** O nome que cabe na barra do celular e no topo estreito. */
  curto?: string
  ativo: boolean
  /** Só na barra do celular. */
  icone?: ReactNode
  /** Quantos avisos novos esperam lá dentro. */
  novos?: number
  aoTocar?: (evento: MouseEvent) => void
  className?: string
}) {
  return (
    <Link
      to={para}
      onClick={aoTocar}
      aria-label={
        novos > 0
          ? `${nome}, ${contar(novos, 'aviso novo', 'avisos novos')}`
          : nome
      }
      aria-current={ativo ? 'page' : undefined}
      className={`relative inline-flex min-h-11 flex-none items-center justify-center rounded-md tipo-rotulo no-underline transition-colors hover:bg-superficie hover:text-tinta max-[760px]:min-w-0 max-[760px]:flex-col max-[760px]:gap-1 min-[760px]:px-3 ${ativo ? 'text-tinta after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:bg-destaque max-[760px]:after:top-0 max-[760px]:after:bottom-auto' : 'text-tinta-suave'} ${className}`}
    >
      {/* A mesma altura para todos: os nomes ficam na mesma linha. */}
      {icone && <span className="flex h-7 items-center">{icone}</span>}
      <span className="max-[1000px]:hidden">{nome}</span>
      <span className="min-[1000px]:hidden max-[760px]:text-xs max-[760px]:leading-none">
        {curto}
      </span>
      {novos > 0 && (
        // No celular, no canto do ícone; no topo, depois do nome.
        <span className="min-w-5 rounded-full bg-primario px-1.5 text-center text-xs leading-5 font-semibold text-primario-tinta tabular-nums max-[760px]:absolute max-[760px]:top-1 max-[760px]:left-[calc(50%+6px)] max-[760px]:min-w-[18px] max-[760px]:px-1 max-[760px]:leading-[18px] min-[760px]:ml-1.5">
          {novos > 9 ? '9+' : novos}
        </span>
      )}
    </Link>
  )
}
