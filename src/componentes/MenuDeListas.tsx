// O + de uma faixa (histórias 40 e 41; decisão 0025) ou de um disco (decisão
// 0065): um painel com as listas
// do usuário, para marcar uma ou várias, e "Nova lista" no fim. Caixas de
// marcação, e não role="menu", que não aceita o campo do nome.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ItemDeLista, Lista, RetratoDeAlbum } from '../dados/banco'
import { useListasDoUsuario } from '../dados/consultasDasListas'
import { useRegistro } from '../dados/contextoBanco'
import { useAoEntrar } from '../conta/useAoEntrar'
import { useExigirConta } from '../conta/useVisitante'
import {
  textoDaFalha,
  type Desfazer,
  type FaixaParaGuardar,
} from '../dados/registro'
import { useAvisar } from './avisos'
import { FormularioDaLista } from './FormularioDaLista'
import { IconeLista, IconeMais, IconeNaLista } from './icones'
import { usePainelFlutuante } from './posicaoFlutuante'

/** Um aviso de lista por vez, como no ♥ de faixa: em série, eles cobririam a tela. */
const MUDA = ['faixa-na-lista']

/** O que o painel mostra e faz, para uma faixa ou para um disco. */
interface Props {
  /** O id da gravação ou do álbum. */
  de: string
  titulo: string
  /** Em ordem alfabética. */
  listas: readonly Lista[]
  /** Os ids das listas em que o item já está. */
  nelas: ReadonlySet<string>
  porNela: (lista: Lista) => Promise<Desfazer>
  tirarDela: (lista: Lista) => Promise<Desfazer>
  criarCom: (nome: string) => Promise<{ lista: Lista; desfazer: Desfazer }>
}

function textoDoBotao(titulo: string, quantas: number): string {
  const onde =
    quantas === 0 ? 'nenhuma' : quantas === 1 ? '1 lista' : `${quantas} listas`
  return `Listas de ${titulo}: ${onde}`
}

export function MenuDeListas({
  faixa,
  listas,
  itens,
}: {
  faixa: FaixaParaGuardar
  /** As de faixas, em ordem alfabética. */
  listas: readonly Lista[]
  /** Os itens desta faixa, em todas as listas. */
  itens: readonly ItemDeLista[]
}) {
  const registro = useRegistro()
  return (
    <Menu
      de={faixa.gravacaoId}
      titulo={faixa.retrato.titulo}
      listas={listas}
      nelas={new Set(itens.map((i) => i.listaId))}
      porNela={(lista) => registro.porNaLista(lista.id, faixa)}
      tirarDela={(lista) =>
        registro.tirarDaLista(
          itens.filter((i) => i.listaId === lista.id).map((i) => i.id),
        )
      }
      criarCom={(nome) => registro.criarLista(nome, faixa)}
    />
  )
}

/** O mesmo painel no cabeçalho do Álbum, com as listas de discos. */
export function MenuDeListasDoDisco({ retrato }: { retrato: RetratoDeAlbum }) {
  const registro = useRegistro()
  const colecoes = useListasDoUsuario()
  if (!colecoes) return null
  const { albumId, titulo } = retrato
  const nelas = colecoes.deDiscos.filter((l) =>
    l.discos.some((d) => d.albumId === albumId),
  )
  return (
    <Menu
      naFaixa
      de={albumId}
      titulo={titulo}
      listas={colecoes.deDiscos}
      nelas={new Set(nelas.map((l) => l.id))}
      porNela={(lista) => registro.porDiscosNaLista(lista.id, [retrato])}
      tirarDela={(lista) => registro.tirarDiscoDaLista(lista.id, albumId)}
      criarCom={(nome) => registro.criarListaDeDiscos(nome, retrato)}
    />
  )
}

function Menu({
  naFaixa = false,
  ...props
}: Props & {
  /** No cabeçalho em faixa, com contorno, como os botões ao lado. */
  naFaixa?: boolean
}) {
  const { de, titulo } = props
  const painel = usePainelFlutuante()
  const exigirConta = useExigirConta()
  const quantas = props.nelas.size
  useAoEntrar('listas', (intencao) => {
    if (intencao.de !== de) return false
    if (!painel.aberto) painel.alternar()
  })

  return (
    <div ref={painel.embrulho} onBlur={painel.sairDoFoco} className="flex">
      <button
        ref={painel.botao}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={painel.aberto}
        aria-label={textoDoBotao(titulo, quantas)}
        onClick={() => {
          if (!exigirConta('montar suas listas', { tipo: 'listas', de }))
            painel.alternar()
        }}
        title={naFaixa ? 'Suas listas de discos' : undefined}
        className={
          naFaixa
            ? `relative inline-flex size-10 flex-none items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] hover:border-tinta hover:bg-superficie ${quantas > 0 ? 'bg-superficie' : ''}`
            : `inline-flex size-11 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada ${quantas > 0 ? 'text-destaque' : 'text-tinta-suave hover:text-tinta'}`
        }
      >
        {naFaixa ? (
          <IconeLista />
        ) : quantas > 0 ? (
          <IconeNaLista />
        ) : (
          <IconeMais />
        )}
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
          {/* No celular o painel cobre as linhas vizinhas. */}
          <p className="mb-1 truncate border-b border-linha px-3 pt-1.5 pb-2 text-sm font-semibold">
            {titulo}
          </p>
          <ListasDoMenu {...props} />
        </div>
      )}
    </div>
  )
}

function ListasDoMenu({
  titulo,
  listas,
  nelas,
  porNela,
  tirarDela,
  criarCom,
}: Props) {
  const avisar = useAvisar()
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
  // Criada a lista, o campo some, e o foco fica no painel. No layout, para o
  // foco não passar pelo body, de onde o Esc não chega ao painel.
  useLayoutEffect(() => {
    if (comCampo || !criou.current) return
    criou.current = false
    novaLista.current?.focus()
  }, [comCampo])

  async function alternar(lista: Lista) {
    const estava = nelas.has(lista.id)
    try {
      const desfazer = await (estava ? tirarDela(lista) : porNela(lista))
      avisar({
        texto: estava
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
    // Antes da gravação: a leitura ao vivo pode trazer a lista antes do await.
    criou.current = true
    try {
      const { lista, desfazer } = await criarCom(nome)
      setCriando(false)
      avisar({
        texto: `Lista ${lista.nome} criada com ${titulo}.`,
        desfazer,
        muda: MUDA,
      })
    } catch (falha) {
      criou.current = false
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
          // Quatro listas e meia à vista: a cortada mostra que há mais. Com o
          // campo, três e meia, para o painel caber na tela do celular.
          className={`overflow-y-auto overscroll-contain ${comCampo ? 'max-h-[154px]' : 'max-h-[198px]'}`}
        >
          {listas.map((lista) => (
            <label
              key={lista.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-1.5 text-sm hover:bg-superficie-elevada has-focus-visible:bg-superficie-elevada has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-destaque"
            >
              <input
                type="checkbox"
                checked={nelas.has(lista.id)}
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
          <div className="px-3 py-2">
            <FormularioDaLista acao="Criar" aoEnviar={criar} />
          </div>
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
