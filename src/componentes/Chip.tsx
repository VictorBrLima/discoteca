import type { Ref } from 'react'
import { IconeVisto } from './icones'

/** Chip de filtro (DESIGN.md, Chips): o nome, a contagem (se houver) e, marcado, o visto. */
export function Chip({
  nome,
  quantos,
  marcado,
  aoTocar,
  ref,
}: {
  nome: string
  quantos?: number
  marcado: boolean
  aoTocar: () => void
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={marcado}
      aria-label={quantos === undefined ? undefined : `${nome}, ${quantos}`}
      onClick={aoTocar}
      className={`inline-flex min-h-9 flex-none items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
        marcado
          ? 'border-tinta bg-tinta text-fundo'
          : 'border-contorno text-tinta-suave hover:border-tinta-suave hover:text-tinta'
      }`}
    >
      {marcado && <IconeVisto className="size-[15px]" />}
      {nome}
      {quantos !== undefined && (
        <span className="text-xs tabular-nums opacity-75">{quantos}</span>
      )}
    </button>
  )
}

/**
 * A linha dos chips. No celular, uma linha só que rola para o lado, até a
 * borda da tela: o chip cortado mostra que há mais.
 */
export const LINHA_DE_CHIPS =
  'flex flex-wrap gap-2 max-[760px]:-mx-4 max-[760px]:w-[calc(100%+2rem)] max-[760px]:scroll-px-4 max-[760px]:flex-nowrap max-[760px]:overflow-x-auto max-[760px]:px-4 max-[760px]:py-1 max-[760px]:[scrollbar-width:none]'
