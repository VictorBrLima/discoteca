// O + de uma faixa (histórias 40 e 41; decisão 0025): um painel com as listas
// do usuário, para marcar uma ou várias, e "Nova lista" no fim. Caixas de
// marcação, e não role="menu", que não aceita o campo do nome.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { ItemDeLista, Lista } from '../dados/banco'
import { useRegistro } from '../dados/contextoBanco'
import { textoDaFalha, type FaixaParaGuardar } from '../dados/registro'
import { useAvisar } from './avisos'
import { IconeAlerta, IconeMais } from './icones'
import { usePainelFlutuante } from './posicaoFlutuante'

/** Um aviso de lista por vez, como no ♥ de faixa: em série, eles cobririam a tela. */
const MUDA = ['faixa-na-lista']

interface Props {
  faixa: FaixaParaGuardar
  /** Em ordem alfabética. */
  listas: readonly Lista[]
  /** Os itens desta faixa, em todas as listas. */
  itens: readonly ItemDeLista[]
}

function textoDoBotao(titulo: string, quantas: number): string {
  const onde =
    quantas === 0 ? 'nenhuma' : quantas === 1 ? '1 lista' : `${quantas} listas`
  return `Listas de ${titulo}: ${onde}`
}

export function MenuDeListas(props: Props) {
  const { titulo } = props.faixa.retrato
  const painel = usePainelFlutuante()
  const quantas = new Set(props.itens.map((i) => i.listaId)).size

  return (
    <div ref={painel.embrulho} onBlur={painel.sairDoFoco} className="flex">
      <button
        ref={painel.botao}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={painel.aberto}
        aria-label={textoDoBotao(titulo, quantas)}
        onClick={painel.alternar}
        className={`inline-flex size-11 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada ${quantas > 0 ? 'text-destaque' : 'text-tinta-suave hover:text-tinta'}`}
      >
        <IconeMais />
      </button>
      {painel.aberto && (
        <div
          ref={painel.painel}
          role="dialog"
          aria-label={`Listas de ${titulo}`}
          style={painel.posicao}
          onKeyDown={(evento) => {
            if (evento.key !== 'Escape') return
            evento.preventDefault()
            painel.fechar()
          }}
          // Acima do topo fixo (50), que cortaria o painel que abre para cima.
          className="z-55 w-72 rounded-md border border-linha bg-superficie py-1 shadow-menu"
        >
          <Listas {...props} />
        </div>
      )}
    </div>
  )
}

function Listas({ faixa, listas, itens }: Props) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const { titulo } = faixa.retrato
  // Sem lista nenhuma, o campo já vem aberto: é a única coisa a fazer.
  const [criando, setCriando] = useState(false)
  const comCampo = criando || listas.length === 0
  const grupo = useRef<HTMLDivElement>(null)
  const novaLista = useRef<HTMLButtonElement>(null)
  const criou = useRef(false)

  // Ao abrir, o foco vai à primeira lista (o campo, sem listas, se foca).
  useEffect(() => {
    grupo.current?.querySelector('input')?.focus()
  }, [])
  // Criada a lista, o campo some, e o foco fica no painel.
  useEffect(() => {
    if (comCampo || !criou.current) return
    criou.current = false
    novaLista.current?.focus()
  }, [comCampo])

  async function alternar(lista: Lista) {
    const nela = itens.filter((i) => i.listaId === lista.id)
    try {
      const desfazer =
        nela.length > 0
          ? await registro.tirarDaLista(nela.map((i) => i.id))
          : await registro.porNaLista(lista.id, faixa)
      avisar({
        texto:
          nela.length > 0
            ? `${titulo} saiu da lista ${lista.nome}.`
            : `${titulo} está na lista ${lista.nome}.`,
        desfazer,
        muda: MUDA,
      })
    } catch (falha) {
      avisar({
        texto: textoDaFalha(
          falha,
          'Não deu para mudar a lista. Tente de novo.',
        ),
      })
    }
  }

  /** Devolve a mensagem de erro, se a lista não foi criada. */
  async function criar(nome: string): Promise<string | undefined> {
    try {
      const { lista, desfazer } = await registro.criarLista(nome, faixa)
      criou.current = true
      setCriando(false)
      avisar({
        texto: `Lista ${lista.nome} criada com ${titulo}.`,
        desfazer,
        muda: MUDA,
      })
    } catch (falha) {
      return textoDaFalha(falha, 'Não deu para criar a lista. Tente de novo.')
    }
  }

  return (
    <>
      {listas.length > 0 && (
        <div
          ref={grupo}
          role="group"
          aria-label="Suas listas"
          // Cinco listas e meia à vista: a cortada mostra que há mais. Com o
          // campo, três e meia, para o painel caber na tela do celular.
          className={`overflow-y-auto overscroll-contain ${comCampo ? 'max-h-[154px]' : 'max-h-[242px]'}`}
        >
          {listas.map((lista) => (
            <label
              key={lista.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-1.5 text-sm hover:bg-superficie-elevada has-focus-visible:bg-superficie-elevada has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-destaque"
            >
              <input
                type="checkbox"
                checked={itens.some((i) => i.listaId === lista.id)}
                onChange={() => void alternar(lista)}
                className="size-[18px] flex-none outline-none"
              />
              <span className="line-clamp-2 min-w-0 leading-snug break-words">
                {lista.nome}
              </span>
            </label>
          ))}
        </div>
      )}
      <div
        className={listas.length > 0 ? 'mt-1 border-t border-linha pt-1' : ''}
      >
        {comCampo ? (
          <NovaLista aoCriar={criar} />
        ) : (
          <button
            ref={novaLista}
            type="button"
            onClick={() => setCriando(true)}
            className="flex min-h-11 w-full items-center gap-3 px-3 text-left text-sm font-semibold hover:bg-superficie-elevada focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-destaque"
          >
            <IconeMais className="size-[18px]" />
            Nova lista
          </button>
        )}
      </div>
    </>
  )
}

function NovaLista({
  aoCriar,
}: {
  aoCriar: (nome: string) => Promise<string | undefined>
}) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string>()

  useEffect(() => campo.current?.focus(), [])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const recusa = await aoCriar(nome)
    if (!recusa) return
    setErro(recusa)
    campo.current?.focus()
  }

  return (
    <form
      noValidate
      onSubmit={(evento) => void enviar(evento)}
      className="grid grid-cols-[minmax(0,1fr)] gap-2 px-3 py-2"
    >
      <label htmlFor={id} className="text-sm font-semibold">
        Nome da lista
      </label>
      <div className="flex gap-2">
        <input
          ref={campo}
          id={id}
          type="text"
          autoComplete="off"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          aria-invalid={erro !== undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className={`h-11 w-full min-w-0 flex-1 rounded-md bg-fundo px-3 ${erro ? 'border-2 border-erro' : 'border border-contorno focus:border-destaque'}`}
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-md bg-primario px-4 text-sm font-semibold text-primario-tinta transition-colors hover:bg-primario-hover"
        >
          Criar
        </button>
      </div>
      {erro && (
        <p
          id={`${id}-erro`}
          role="alert"
          className="flex items-start gap-2 text-sm font-semibold text-erro"
        >
          <IconeAlerta className="size-5 flex-none" />
          <span className="min-w-0">{erro}</span>
        </p>
      )}
    </form>
  )
}
