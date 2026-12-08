import type { ErroApi } from '../api'

interface Props {
  erro: ErroApi
  /**
   * A tela tem dado salvo para mostrar. Com dado, o aviso é uma faixa acima
   * do conteúdo; sem dado, ocupa o lugar do conteúdo, com "Tentar de novo".
   */
  temDado: boolean
  aoTentarDeNovo: () => void
}

function IconeAlerta() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="size-5 flex-none fill-none stroke-erro"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </svg>
  )
}

/** Faixa de aviso de erro do DESIGN.md (história 89). */
export function AvisoErro({ erro, temDado, aoTentarDeNovo }: Props) {
  if (temDado) {
    return (
      <div
        role="status"
        className="mb-8 flex items-center gap-3 rounded-md border border-erro px-4 py-2.5 tipo-pequeno"
      >
        <IconeAlerta />
        {erro.message}
      </div>
    )
  }

  // Sem nada salvo, "Mostrando o que já estava salvo" não seria verdade.
  const semRede = erro.tipo === 'sem-rede'
  const titulo = semRede ? 'Sem internet.' : erro.message
  const detalhe = semRede
    ? 'Este conteúdo ainda não foi salvo neste aparelho.'
    : undefined

  return (
    <div role="alert" className="flex max-w-[60ch] items-start gap-3 py-6">
      <IconeAlerta />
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
