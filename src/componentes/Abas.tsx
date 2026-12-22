import { useRef, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { IconeCadeado } from './icones'

export interface AbaDaTela {
  id: string
  nome: string
  endereco: string
  /** O conteúdo ainda não abriu: a aba leva um cadeado. */
  trancada?: boolean
  /** Ids que ligam a aba ao painel dela (aria-controls, aria-labelledby). */
  idDaAba: string
  idDoPainel: string
}

/**
 * Abas de uma tela (padrão de abas da WAI-ARIA, com ativação automática):
 * setas, Home e End andam e já abrem a aba; só a selecionada entra no Tab. A
 * troca substitui o endereço em vez de empilhá-lo, para o Voltar continuar
 * levando à tela de onde o usuário veio.
 */
export function Abas({
  rotulo,
  abas,
  atual,
}: {
  rotulo: string
  abas: readonly AbaDaTela[]
  /** O id da aba aberta. */
  atual: string
}) {
  const navegar = useNavigate()
  const botoes = useRef(new Map<string, HTMLButtonElement>())

  function abrir({ id, endereco }: AbaDaTela, focar: boolean) {
    if (focar) botoes.current.get(id)?.focus()
    if (id !== atual) void navegar(endereco, { replace: true })
  }

  function aoTeclar(evento: KeyboardEvent) {
    const i = abas.findIndex((aba) => aba.id === atual)
    const destino = {
      ArrowRight: (i + 1) % abas.length,
      ArrowLeft: (i - 1 + abas.length) % abas.length,
      Home: 0,
      End: abas.length - 1,
    }[evento.key]
    if (destino === undefined) return
    evento.preventDefault()
    abrir(abas[destino], true)
  }

  return (
    <div
      role="tablist"
      aria-label={rotulo}
      onKeyDown={aoTeclar}
      // Quebra a linha em vez de rolar: a rolagem cortaria o anel de foco.
      // No celular, as quatro do Artista só cabem mais juntas.
      className={`flex flex-wrap gap-x-8 max-[760px]:gap-x-6 ${abas.length > 3 ? 'max-[480px]:gap-x-3 max-[340px]:gap-x-1.5' : ''}`}
    >
      {abas.map((aba) => {
        const selecionada = aba.id === atual
        return (
          <button
            key={aba.id}
            ref={(botao) => {
              if (botao) botoes.current.set(aba.id, botao)
              else botoes.current.delete(aba.id)
            }}
            type="button"
            role="tab"
            id={aba.idDaAba}
            aria-controls={aba.idDoPainel}
            aria-selected={selecionada}
            tabIndex={selecionada ? 0 : -1}
            onClick={() => abrir(aba, false)}
            className={`min-w-11 border-b-2 py-3.5 text-base font-semibold whitespace-nowrap transition-colors max-[480px]:text-[15px] max-[340px]:text-sm ${
              selecionada
                ? 'border-destaque text-tinta'
                : 'border-transparent text-tinta-suave hover:text-tinta'
            }`}
          >
            {aba.nome}
            {aba.trancada && (
              <>
                <IconeCadeado className="-mt-1 ml-1.5 inline size-4" />
                <span className="sr-only">, trancada</span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
