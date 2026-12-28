// As peças comuns a adicionar músicas e discos (decisão 0090).

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Capa } from '../../../componentes/Capa'
import { TentarDeNovo } from '../../../componentes/busca/BotaoDaBusca'
import { CAMPO } from '../../../componentes/estilos'
import { IconeMais, IconeVisto } from '../../../componentes/icones'

/** O campo da busca; no computador ele já abre com o foco. */
export function CampoDeBusca({
  rotulo,
  texto,
  aoMudar,
}: {
  rotulo: string
  texto: string
  aoMudar: (texto: string) => void
}) {
  const campo = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // Depois do foco no título da tela, que o Layout dá ao trocar de rota. Na
    // folha do celular, quem recebe o foco é o título dela.
    const quadro = setTimeout(() => {
      if (!campo.current?.closest('dialog')) campo.current?.focus()
    })
    return () => clearTimeout(quadro)
  }, [])
  return (
    <input
      ref={campo}
      type="search"
      autoComplete="off"
      aria-label={rotulo}
      placeholder={rotulo}
      value={texto}
      onChange={(evento) => aoMudar(evento.target.value)}
      onKeyDown={(evento) => {
        // Com texto, o Esc só limpa a busca; vazio, fecha o painel.
        if (evento.key !== 'Escape' || !texto) return
        evento.preventDefault()
        aoMudar('')
      }}
      className={`flex-none ${CAMPO}`}
    />
  )
}

/** A parte que rola, com o que dizer enquanto não há linhas. */
export function Resultados({
  rotulo,
  status,
  tentarDeNovo,
  children,
}: {
  rotulo: string
  status: string
  /** Só depois de uma busca que falhou. */
  tentarDeNovo?: () => void
  children: ReactNode
}) {
  return (
    <>
      <p
        role="status"
        className="mt-2 flex-none text-sm text-tinta-suave empty:hidden"
      >
        {status}
      </p>
      {tentarDeNovo && (
        <TentarDeNovo
          aoTocar={tentarDeNovo}
          className="mt-3 flex-none self-start"
        />
      )}
      <ul
        aria-label={rotulo}
        className="-mx-2 mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4"
      >
        {children}
      </ul>
    </>
  )
}

const LINHA =
  'flex min-h-[60px] items-center gap-3 border-linha/60 py-2 not-first:border-t'

function CapaEDados({
  titulo,
  meta,
  albumId,
  disco,
}: {
  titulo: string
  meta: string
  albumId: string
  disco: string
}) {
  return (
    <>
      <Capa titulo={disco} releaseGroup={albumId} className="size-11" />
      <span className="min-w-0 flex-1 text-left">
        <span className="line-clamp-2 leading-snug font-semibold break-words">
          {titulo}
        </span>{' '}
        <span className="block truncate text-sm text-tinta-suave">{meta}</span>
      </span>
    </>
  )
}

/** Uma música ou um disco, com o botão que põe e tira. */
export function LinhaDeAdicionar({
  nela,
  aoAlternar,
  ...dados
}: {
  titulo: string
  meta: string
  albumId: string
  /** O nome do disco, para a capa gerada. */
  disco: string
  nela: boolean
  aoAlternar: () => Promise<void>
}) {
  const [ocupada, setOcupada] = useState(false)
  async function alternar() {
    if (ocupada) return
    setOcupada(true)
    await aoAlternar()
    setOcupada(false)
  }
  return (
    <li className={LINHA}>
      <CapaEDados {...dados} />
      <button
        type="button"
        aria-pressed={nela}
        aria-busy={ocupada}
        aria-label={`${dados.titulo} na lista`}
        title={nela ? 'Tirar da lista' : 'Adicionar à lista'}
        onClick={() => void alternar()}
        className="group flex size-11 flex-none items-center justify-center rounded-full"
      >
        <span
          className={`flex size-9 items-center justify-center rounded-full border transition-colors ${
            nela
              ? 'border-destaque bg-destaque text-fundo'
              : 'border-contorno group-hover:border-tinta group-hover:bg-superficie-elevada'
          } ${ocupada ? 'animate-pulse opacity-60' : ''}`}
        >
          {nela ? (
            <IconeVisto className="size-[18px]" />
          ) : (
            <IconeMais className="size-[18px]" />
          )}
        </span>
      </button>
    </li>
  )
}

/** Um disco que abre as faixas dele. */
export function LinhaQueAbre({
  aoAbrir,
  children,
  ...dados
}: {
  titulo: string
  meta: string
  albumId: string
  disco: string
  aoAbrir: () => void
  children: ReactNode
}) {
  return (
    <li className="border-linha/60 not-first:border-t">
      <button
        type="button"
        onClick={aoAbrir}
        className="flex min-h-[60px] w-full items-center gap-3 rounded-sm py-2 -outline-offset-2 hover:bg-superficie-elevada"
      >
        <CapaEDados {...dados} />
        {children}
      </button>
    </li>
  )
}
