// A jornada lateral (DESIGN.md, Álbum; decisão 0024): os discos do modo em
// ordem, com o desta página destacado. Os números ficam na faixa, em Sua
// jornada. Até 1000px, uma fileira horizontal.

import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { SetasDoTrilho, useTrilho } from '../../componentes/Carrossel'
import { CAMINHO_DA_ESTRELA } from '../../componentes/icones'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import {
  useRegistroDosDiscos,
  type RegistroDoDisco,
} from '../../dados/consultasDoRegistro'
import type { DiscoDaDiscografia, ItemDaLinha } from '../../dominio/jornada'
import { NOMES_DAS_SITUACOES, textoDaNota } from '../../dominio/registro'
import { nomeDoTipo } from '../artista/nomesDosTipos'

export function JornadaLateral({
  jornada,
  albumId,
  aoPular,
}: {
  jornada: JornadaLida
  albumId: string
  /** Leva o foco ao conteúdo: a lista pode ter centenas de links. */
  aoPular: () => void
}) {
  const coluna = useRef<HTMLElement>(null)
  const aqui = useRef<HTMLLIElement>(null)
  const { linha, modo } = jornada
  // No celular, a fileira é um carrossel (DESIGN.md, Carrossel), com setas.
  const {
    trilho: lista,
    estado,
    medir,
    passar,
  } = useTrilho<HTMLOListElement>([linha.length])
  const doUsuario = useRegistroDosDiscos(linha.map((item) => item.disco.id))

  // Abre com o disco desta página à vista. Rola a coluna ou, na fileira, a
  // lista: só se mexe a que tem o que rolar. No celular, a barra do navegador
  // muda só a altura, e aí a fileira fica onde o usuário a deixou.
  useEffect(() => {
    function centralizar() {
      const item = aqui.current
      const fileira = lista.current
      if (!item || !fileira) return
      fileira.scrollTo({
        left: item.offsetLeft - (fileira.clientWidth - item.offsetWidth) / 2,
        behavior: 'instant',
      })
      medir()
      const { current: lateral } = coluna
      if (!lateral) return
      // Ao abrir, a faixa empurra a coluna para baixo: só parte dela aparece.
      const daJanela = window.innerHeight - lateral.getBoundingClientRect().top
      const visivel = Math.min(lateral.clientHeight, daJanela)
      const topo = fileira.offsetTop + item.offsetTop
      lateral.scrollTo({
        // Já à vista no começo da lista, a lista fica no começo.
        top:
          topo + item.offsetHeight <= visivel
            ? 0
            : topo - (visivel - item.offsetHeight) / 2,
        behavior: 'instant',
      })
    }
    centralizar()
    let largura = window.innerWidth
    const aoMudarATela = () => {
      if (window.innerWidth === largura) return
      largura = window.innerWidth
      centralizar()
    }
    window.addEventListener('resize', aoMudarATela)
    return () => window.removeEventListener('resize', aoMudarATela)
  }, [albumId, modo, linha.length])

  return (
    // 85px é a altura do topo fixo.
    <nav
      ref={coluna}
      aria-labelledby="jornada-lateral-titulo"
      className="sticky top-[85px] max-h-[calc(100dvh-85px)] overflow-y-auto border-r border-linha pr-5 pb-10 max-[1000px]:static max-[1000px]:max-h-none max-[1000px]:min-w-0 max-[1000px]:overflow-visible max-[1000px]:border-r-0 max-[1000px]:border-b max-[1000px]:pr-0 max-[1000px]:pb-4"
    >
      <div className="sticky top-0 z-10 mb-1 border-b border-linha bg-fundo pt-8 pb-3 max-[1000px]:static max-[1000px]:border-b-0 max-[1000px]:pt-6 max-[1000px]:pb-1">
        <button
          type="button"
          onClick={aoPular}
          className="sr-only rounded-md border border-contorno font-semibold focus:not-sr-only focus:mb-3 focus:px-4 focus:py-2"
        >
          Pular a jornada
        </button>
        <h2 id="jornada-lateral-titulo" className="tipo-titulo break-words">
          Jornada de {jornada.nome}
        </h2>
      </div>
      <div className="relative">
        <ol
          ref={lista}
          className="relative grid gap-0.5 p-1 max-[1000px]:auto-cols-[228px] max-[1000px]:grid-flow-col max-[1000px]:gap-2 max-[1000px]:[scrollbar-width:none] max-[1000px]:[&::-webkit-scrollbar]:hidden max-[1000px]:overflow-x-auto max-[1000px]:overscroll-x-contain max-[1000px]:pb-3"
        >
          {linha.map((item) => {
            const { id } = item.disco
            return (
              <li
                key={id}
                ref={id === albumId ? aqui : undefined}
                className="min-w-0"
              >
                <Disco
                  item={item}
                  destacado={id === albumId}
                  daVez={id === jornada.proximo?.id}
                  doUsuario={doUsuario?.get(id)}
                />
                {item.anosAteOProximo !== null && (
                  <p className="relative flex h-8 items-center pl-[62px] text-xs font-semibold text-tinta-suave tabular-nums before:absolute before:inset-y-1 before:left-[28px] before:border-l-[3px] before:border-dotted before:border-contorno max-[1000px]:hidden">
                    +{item.anosAteOProximo} anos
                    <span className="sr-only"> até o próximo disco</span>
                  </p>
                )}
              </li>
            )
          })}
        </ol>
        <SetasDoTrilho
          estado={estado}
          passar={passar}
          anterior="Discos anteriores"
          proximo="Próximos discos"
        />
      </div>
    </nav>
  )
}

function Disco({
  item: { disco, ano, estado },
  destacado,
  daVez,
  doUsuario,
}: {
  item: ItemDaLinha<DiscoDaDiscografia>
  /** O disco desta página. */
  destacado: boolean
  daVez: boolean
  doUsuario?: RegistroDoDisco
}) {
  const aceso = destacado || estado === 'ouvido'
  let embaixo: ReactNode = doUsuario && <Marca {...doUsuario} />
  if (estado === 'nao-lancado') embaixo = 'Ainda não lançado'
  if (daVez) embaixo = 'Próximo da jornada'
  if (destacado) embaixo = 'Você está aqui'
  return (
    <Link
      to={`/album/${disco.id}`}
      aria-current={destacado ? 'page' : undefined}
      className={`group grid grid-cols-[40px_40px_minmax(0,1fr)] items-center gap-3 rounded-md border-2 p-2 no-underline transition-colors hover:bg-superficie max-[1000px]:h-full ${destacado ? 'border-sulco-atual bg-superficie' : 'border-transparent'}`}
    >
      <span
        className={`font-cartaz text-lg leading-none font-bold tabular-nums ${aceso ? 'text-tinta' : 'text-tinta-suave'}`}
      >
        {ano ?? (
          <>
            <span aria-hidden="true">–</span>
            <span className="sr-only">Sem data</span>
          </>
        )}
      </span>{' '}
      <Capa
        titulo={disco.titulo}
        releaseGroup={disco.id}
        className={`w-full transition-opacity ${aceso ? '' : 'opacity-50 group-hover:opacity-100 group-focus-visible:opacity-100'}`}
      />
      <span className="min-w-0">
        <span className="line-clamp-2 text-sm leading-tight font-semibold break-words">
          {disco.titulo}
        </span>{' '}
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1 text-sm leading-snug text-tinta-suave">
          {disco.tipo !== 'estudio' && (
            <span className="w-full">{nomeDoTipo(disco.tipo)}</span>
          )}
          {embaixo}
        </span>
      </span>
    </Link>
  )
}

/** A situação do disco; no Ouvido com nota, a estrela e a nota. */
function Marca({ situacao, nota }: RegistroDoDisco) {
  if (!situacao) return 'Ainda não ouvido'
  if (situacao !== 'ouvido' || nota === undefined)
    return (
      <>
        <MarcaDaSituacao situacao={situacao} />
        {NOMES_DAS_SITUACOES[situacao]}
      </>
    )
  return (
    <>
      <MarcaDaSituacao situacao="ouvido" />
      <span className="sr-only">Ouvido, nota </span>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className="ml-1 size-3.5 fill-estrela stroke-estrela-contorno"
        strokeWidth="1.4"
      >
        <path d={CAMINHO_DA_ESTRELA} />
      </svg>
      {textoDaNota(nota)}
    </>
  )
}
