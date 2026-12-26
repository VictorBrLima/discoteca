// As ações de uma lista, de faixas ou de discos: copiar, renomear, publicar e
// apagar. Renomear troca a fila pelo campo do nome.

import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { FormularioDaLista } from '../../componentes/FormularioDaLista'
import { IconeEditar } from '../../componentes/icones'
import { useFocoAoFechar } from '../../componentes/useFocoAoFechar'
import type { Lista } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import { BotaoPublicar } from '../comunidade/BotaoPublicar'

const LISTAS = '/listas'
/** Some a lista inteira, e a tela muda: o Desfazer fica mais tempo. */
const DURACAO_AO_APAGAR = 10_000

export function AcoesDaLista({
  lista,
  vazia,
  aoApagar,
  principal,
  copiar,
  children,
}: {
  lista: Lista
  /** Sem nada dentro, só dá para renomear e apagar. */
  vazia: boolean
  aoApagar: (apagando: boolean) => void
  /** O que a lista mais pede, antes das outras; também com ela vazia. */
  principal?: ReactNode
  copiar: ReactNode
  /** As ações que só uma das listas tem, depois de publicar. */
  children?: ReactNode
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const [renomeando, setRenomeando] = useState(false)
  const botaoRenomear = useFocoAoFechar(renomeando)

  async function renomear(nome: string) {
    if (nome.trim() === lista.nome) {
      setRenomeando(false)
      return
    }
    try {
      const desfazer = await registro.renomearLista(lista.id, nome)
      setRenomeando(false)
      avisar({
        texto: `A lista agora se chama ${nome.trim()}.`,
        desfazer,
        muda: [`lista:${lista.id}`],
      })
    } catch (falha) {
      return textoDaFalha(
        falha,
        'Não deu para renomear a lista. Tente de novo.',
      )
    }
  }

  async function apagar() {
    aoApagar(true)
    try {
      const desfazer = await registro.apagarLista(lista.id)
      // Substitui o endereço: o Voltar não leva a uma lista que não existe.
      void navegar(LISTAS, { replace: true })
      avisar({
        texto: `Lista ${lista.nome} apagada.`,
        desfazer,
        // Os avisos de antes, da lista e das faixas dela, já não valem.
        muda: [`lista:${lista.id}`, 'faixa-na-lista'],
        duracao: DURACAO_AO_APAGAR,
      })
    } catch {
      aoApagar(false)
      avisar({ texto: 'Não deu para apagar a lista. Tente de novo.' })
    }
  }

  if (renomeando)
    return (
      <FormularioDaLista
        acao="Salvar"
        inicial={lista.nome}
        aoEnviar={renomear}
        aoCancelar={() => setRenomeando(false)}
      />
    )
  return (
    <div className="flex flex-wrap gap-2">
      {principal}
      {!vazia && copiar}
      <button
        ref={botaoRenomear}
        type="button"
        onClick={() => setRenomeando(true)}
        className={BOTAO_SECUNDARIO}
      >
        <IconeEditar className="size-[18px]" />
        Renomear
      </button>
      {!vazia && (
        <>
          <BotaoPublicar
            tipo="lista"
            origemId={lista.id}
            sobre={`a lista ${lista.nome}`}
            className="px-3"
          />
          {children}
        </>
      )}
      {/* No celular, uma linha só dela, com o texto na margem. */}
      <div className="max-[760px]:w-full">
        <button
          type="button"
          onClick={() => void apagar()}
          className="inline-flex min-h-11 items-center rounded-md px-3 tipo-rotulo text-erro transition-colors hover:bg-superficie max-[760px]:-ml-3"
        >
          Apagar lista
        </button>
      </div>
    </div>
  )
}
