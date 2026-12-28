/** Botão secundário do DESIGN.md: contorno, que vira tinta com o mouse. */
export const BOTAO_SECUNDARIO =
  'inline-flex min-h-11 items-center gap-2.5 rounded-md border border-contorno px-[18px] tipo-rotulo transition-colors hover:border-tinta hover:bg-superficie'

/** Link no meio do texto: sublinhado mostarda. */
export const LINK =
  'underline decoration-destaque decoration-1 underline-offset-4 hover:text-destaque'

/** Botão primário do DESIGN.md: um por área. */
export const BOTAO_PRIMARIO =
  'inline-flex min-h-11 items-center justify-center gap-2.5 rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover disabled:cursor-wait disabled:opacity-60'

/**
 * Registrar escuta ao lado do Escutar, que é o cheio: contorno e texto na cor
 * de destaque, em toda tela (decisão 0096).
 */
export const BOTAO_REGISTRAR =
  'inline-flex min-h-11 items-center gap-2.5 rounded-md border border-destaque px-[18px] tipo-rotulo text-destaque transition-colors hover:bg-superficie-elevada'

/** Ação de menor peso: só texto (DESIGN.md, Ghost). */
export const BOTAO_FANTASMA =
  'inline-flex min-h-11 items-center gap-2 px-1 tipo-rotulo text-tinta-suave transition-colors hover:text-tinta'

/** Moldura dos diálogos (`<dialog>` modal), como o Confirmar. */
export const DIALOGO =
  'm-auto w-[min(460px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)]'

/** O X no alto de um diálogo. */
export const FECHAR_DIALOGO =
  '-mr-2.5 grid size-11 flex-none place-items-center rounded-md transition-colors hover:bg-superficie-elevada'

/** Campo de texto do DESIGN.md. */
export const CAMPO =
  'h-11 w-full rounded-md border border-contorno bg-fundo px-3 focus:border-destaque aria-invalid:border-2 aria-invalid:border-erro'

/** Ação de texto na faixa do cabeçalho, com a área de toque maior. */
export const ACAO_NA_FAIXA =
  'relative min-h-6 font-semibold text-tinta underline decoration-contorno/60 decoration-1 hover:decoration-destaque after:absolute after:-inset-x-1 after:-inset-y-2.5'
