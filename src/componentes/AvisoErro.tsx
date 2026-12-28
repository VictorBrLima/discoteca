import type { ErroApi } from '../api'
import { useConectado } from '../pwa/conexao'
import { IconeAlerta } from './icones'

interface Props {
  erro: ErroApi
  /**
   * A tela tem dado salvo para mostrar. Com dado, o aviso é uma faixa acima
   * do conteúdo; sem dado, ocupa o lugar do conteúdo, com "Tentar de novo".
   */
  temDado: boolean
  aoTentarDeNovo: () => void
}

/** Faixa de aviso de erro do DESIGN.md (história 89). */
export function AvisoErro({ erro, temDado, aoTentarDeNovo }: Props) {
  const conectado = useConectado()
  if (temDado) {
    return (
      <div
        role="status"
        className="mb-8 flex items-center gap-3 rounded-md border border-erro px-4 py-2.5 tipo-pequeno"
      >
        <IconeAlerta className="size-5 text-erro" />
        {erro.message}
      </div>
    )
  }

  // Sem nada salvo, "Mostrando o que já estava salvo" não seria verdade.
  const semRede = erro.tipo === 'sem-rede'
  const titulo = semRede ? 'Sem internet.' : erro.message
  // Só quando o aparelho sabe da falta é que ele percebe a volta.
  const detalhe = !semRede
    ? undefined
    : conectado
      ? 'Este conteúdo ainda não foi salvo neste aparelho.'
      : 'Este conteúdo ainda não foi salvo neste aparelho. Ele abre sozinho quando a conexão voltar.'

  return (
    <div role="alert" className="flex max-w-[60ch] items-start gap-3 py-6">
      <IconeAlerta className="size-5 text-erro" />
      <div>
        <p className="tipo-titulo">{titulo}</p>
        {detalhe && <p className="mt-1 text-tinta-suave">{detalhe}</p>}
        <button
          type="button"
          onClick={aoTentarDeNovo}
          className="mt-5 inline-flex min-h-11 items-center rounded-md border border-contorno px-[18px] tipo-rotulo transition-colors hover:border-tinta hover:bg-superficie"
        >
          Tentar de novo
        </button>
      </div>
    </div>
  )
}
