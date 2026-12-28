// Quem vê um registro (decisão 0065): só a pessoa, quem ela segue ou todos os
// que têm conta. Um botão que diz como está e abre as três opções. São botões,
// e não rádios: passar pelas opções com as setas não pode publicar nada.

import { useEffect, useId } from 'react'
import { BOTAO_FANTASMA } from '../../componentes/estilos'
import { IconeAbrir, IconeVisto } from '../../componentes/icones'
import { usePainelFlutuante } from '../../componentes/posicaoFlutuante'
import type { QuemVe as Publico } from '../../conta/comunidade'

const OPCOES: {
  valor: Publico | undefined
  nome: string
  explicacao: string
}[] = [
  {
    valor: undefined,
    nome: 'Só você',
    explicacao: 'Não aparece na comunidade.',
  },
  {
    valor: 'seguidos',
    nome: 'Quem você segue',
    explicacao: 'Só as pessoas que você escolheu seguir.',
  },
  {
    valor: 'todos',
    nome: 'Todos',
    explicacao: 'Todo mundo que tem conta na Discoteca.',
  },
]

export function QuemVe({
  sobre,
  valor,
  convite = 'Publicar',
  ocupado = false,
  soTirar = false,
  aoEscolher,
  className = '',
}: {
  /** Para o nome acessível: "a escuta de 3 dez", "a lista Viagem". */
  sobre: string
  /** undefined: só a pessoa. */
  valor: Publico | undefined
  /** O texto do botão enquanto só a pessoa vê. */
  convite?: string
  ocupado?: boolean
  /** Só oferece o que já está escolhido e Só você. */
  soTirar?: boolean
  aoEscolher: (valor: Publico | undefined) => void
  className?: string
}) {
  const id = useId()
  const { aberto, embrulho, botao, painel, posicao, alternar, ...resto } =
    usePainelFlutuante()
  const atual = OPCOES.find((o) => o.valor === valor)!
  const opcoes = soTirar
    ? OPCOES.filter((o) => o.valor === undefined || o === atual)
    : OPCOES

  useEffect(() => {
    if (aberto)
      painel.current
        ?.querySelector<HTMLElement>('[aria-pressed="true"]')
        ?.focus()
  }, [aberto, painel])

  return (
    <div ref={embrulho} onBlur={resto.sairDoFoco} className="flex">
      <button
        ref={botao}
        type="button"
        // Desligado, o botão perderia o foco que acabou de receber.
        aria-disabled={ocupado}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-label={
          valor ? `${atual.nome}: quem vê ${sobre}` : `${convite} ${sobre}`
        }
        onClick={() => {
          if (!ocupado) alternar()
        }}
        className={`${BOTAO_FANTASMA} gap-1! aria-disabled:opacity-60 ${valor ? 'text-tinta' : ''} ${className}`}
      >
        {valor ? atual.nome : convite}
        <IconeAbrir className="size-4" />
      </button>
      {aberto && (
        <div
          ref={painel}
          role="dialog"
          aria-labelledby={id}
          style={posicao}
          onKeyDown={(evento) => {
            if (evento.key !== 'Escape') return
            evento.preventDefault()
            resto.fechar()
          }}
          // Acima do topo fixo (50), como o painel das listas.
          className="z-55 w-72 rounded-md border border-linha bg-superficie py-1 shadow-menu"
        >
          <p
            id={id}
            className="mb-1 border-b border-linha px-3 pt-1.5 pb-2 text-sm font-semibold"
          >
            Quem vê {sobre}
          </p>
          {opcoes.map((o) => (
            <button
              key={o.nome}
              type="button"
              aria-pressed={o === atual}
              onClick={() => {
                resto.fechar()
                if (o !== atual) aoEscolher(o.valor)
              }}
              className="flex min-h-14 w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-superficie-elevada focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-destaque"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{o.nome}</span>
                <span className="block text-sm text-tinta-suave">
                  {o.explicacao}
                </span>
              </span>
              {o === atual && <IconeVisto className="size-5 flex-none" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
