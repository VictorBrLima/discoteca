import type { ErroApi } from '../api'
import { IconeAlerta, IconeSemRede } from './icones'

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

  return (
    <div role="alert" className="flex max-w-[60ch] items-start gap-3 py-6">
      {semRede ? (
        <IconeSemRede className="size-5 text-tinta-suave" />
      ) : (
        <IconeAlerta className="size-5 text-erro" />
      )}
      <div>
        {semRede ? (
          <p className="tipo-rotulo">Sem internet: conecte-se para abrir</p>
        ) : (
          <p className="tipo-titulo">{erro.message}</p>
        )}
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
