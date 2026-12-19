import { ID_DO_CAMPO_DA_BUSCA } from '../componentes/busca/Busca'

/** A busca é uma só, no topo: o botão só leva o foco até ela. */
export function BuscarUmArtista({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => document.getElementById(ID_DO_CAMPO_DA_BUSCA)?.focus()}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-md border border-contorno px-[18px] tipo-rotulo transition-colors hover:border-tinta hover:bg-superficie ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className="size-5 flex-none fill-none stroke-current"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </svg>
      Buscar um artista
    </button>
  )
}
