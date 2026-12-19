import { useRef, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { ABAS, enderecoDaAba, idDaAba, idDoPainel, type Aba } from './abas'

interface Props {
  mbid: string
  atual: Aba
}

/**
 * Abas do cabeçalho do Artista (padrão de abas da WAI-ARIA, com ativação
 * automática): setas, Home e End andam e já abrem a aba; só a selecionada
 * entra no Tab. A troca substitui o endereço em vez de empilhá-lo, para o
 * Voltar continuar levando à tela de onde o usuário veio.
 */
export function AbasDoArtista({ mbid, atual }: Props) {
  const navegar = useNavigate()
  const botoes = useRef(new Map<Aba, HTMLButtonElement>())

  function abrir(aba: Aba, focar: boolean) {
    if (focar) botoes.current.get(aba)?.focus()
    if (aba !== atual) void navegar(enderecoDaAba(mbid, aba), { replace: true })
  }

  function aoTeclar(evento: KeyboardEvent) {
    const i = ABAS.findIndex((aba) => aba.id === atual)
    const destino = {
      ArrowRight: (i + 1) % ABAS.length,
      ArrowLeft: (i - 1 + ABAS.length) % ABAS.length,
      Home: 0,
      End: ABAS.length - 1,
    }[evento.key]
    if (destino === undefined) return
    evento.preventDefault()
    abrir(ABAS[destino].id, true)
  }

  return (
    <div
      role="tablist"
      aria-label="Seções do artista"
      onKeyDown={aoTeclar}
      // Quebra a linha em vez de rolar: a rolagem cortaria o anel de foco.
      className="flex flex-wrap gap-x-8 max-[760px]:gap-x-6 max-[480px]:gap-x-3 max-[340px]:gap-x-1.5"
    >
      {ABAS.map(({ id, nome }) => {
        const selecionada = id === atual
        return (
          <button
            key={id}
            ref={(botao) => {
              if (botao) botoes.current.set(id, botao)
              else botoes.current.delete(id)
            }}
            type="button"
            role="tab"
            id={idDaAba(id)}
            aria-controls={idDoPainel(id)}
            aria-selected={selecionada}
            tabIndex={selecionada ? 0 : -1}
            onClick={() => abrir(id, false)}
            className={`border-b-2 py-3.5 text-base font-semibold whitespace-nowrap transition-colors max-[480px]:text-[15px] max-[340px]:text-sm ${
              selecionada
                ? 'border-destaque text-tinta'
                : 'border-transparent text-tinta-suave hover:text-tinta'
            }`}
          >
            {nome}
          </button>
        )
      })}
    </div>
  )
}
