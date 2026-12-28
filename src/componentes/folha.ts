import type { MouseEvent } from 'react'

/** Um `<dialog>` que, no celular, sobe do pé da tela na largura toda. */
export const FOLHA_NO_CELULAR =
  'max-[760px]:mb-0 max-[760px]:max-h-[92dvh] max-[760px]:w-full max-[760px]:max-w-none max-[760px]:overscroll-contain max-[760px]:rounded-t-xl max-[760px]:rounded-b-none max-[760px]:border-x-0 max-[760px]:border-b-0 max-[760px]:border-contorno max-[760px]:px-4 max-[760px]:pt-3 max-[760px]:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]'

/** O toque foi no fundo escurecido, acima da folha. */
export function tocouFora(evento: MouseEvent<HTMLDialogElement>): boolean {
  return (
    evento.target === evento.currentTarget &&
    evento.clientY < evento.currentTarget.getBoundingClientRect().top
  )
}
