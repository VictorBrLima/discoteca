import { useEffect, useRef, type KeyboardEvent } from 'react'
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
  const lista = useRef<HTMLDivElement>(null)
  // Com cinco ou mais, a lista rola no celular: a aberta fica à vista.
  const rola = abas.length > 4

  useEffect(() => {
    const caixa = lista.current
    const botao = botoes.current.get(atual)
    if (!rola || !caixa || !botao || caixa.scrollWidth <= caixa.clientWidth)
      return
    const inicio = botao.offsetLeft - caixa.offsetLeft
    const fim = inicio + botao.offsetWidth
    if (inicio < caixa.scrollLeft) caixa.scrollLeft = inicio - 16
    else if (fim > caixa.scrollLeft + caixa.clientWidth)
      caixa.scrollLeft = fim - caixa.clientWidth + 16
  }, [atual, rola])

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
      ref={lista}
      // Até quatro, quebra a linha em vez de rolar. Com mais, rola abaixo de
      // 480px, até a borda da tela e com as abas mais juntas: a última à vista
      // fica cortada e mostra que há mais.
      className={`flex flex-wrap gap-x-8 max-[760px]:gap-x-6 ${abas.length > 3 && !rola ? 'max-[480px]:gap-x-3 max-[340px]:gap-x-1.5' : ''} ${rola ? 'max-[480px]:-mx-4 max-[480px]:-my-1 max-[480px]:flex-nowrap max-[480px]:gap-x-3.5 max-[374px]:gap-x-3 max-[340px]:gap-x-5 max-[480px]:overflow-x-auto max-[480px]:px-4 max-[480px]:py-1 max-[480px]:[scrollbar-width:none] max-[480px]:[&::-webkit-scrollbar]:hidden' : ''}`}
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
            className={`min-w-11 shrink-0 border-b-2 py-3.5 text-base font-semibold whitespace-nowrap transition-colors max-[480px]:text-[15px] max-[340px]:text-sm ${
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
