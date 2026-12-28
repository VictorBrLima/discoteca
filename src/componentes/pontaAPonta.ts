// A imagem de ponta a ponta das telas do celular (decisões 0086 e 0094).

/** Por cima da margem lateral do `conteudo`. */
export const SANGRA = 'max-[760px]:-mx-[clamp(16px,3.4vw,48px)]'

/** O pé da imagem some na cor da faixa ou, fora dela, na do fundo. */
export const SOME_NO_PE =
  "max-[760px]:relative max-[760px]:after:pointer-events-none max-[760px]:after:absolute max-[760px]:after:inset-x-0 max-[760px]:after:bottom-0 max-[760px]:after:h-14 max-[760px]:after:bg-linear-to-b max-[760px]:after:from-transparent max-[760px]:after:to-[var(--faixa-fundo,var(--fundo))] max-[760px]:after:content-['']"

/** A capa mais baixa que larga, para o nome e o Escutar subirem. */
export const CAPA_LARGA =
  'max-[760px]:aspect-auto max-[760px]:h-[min(87vw,45svh)] max-[760px]:rounded-none'

/** Acima disto, o título passa ao display compacto, para caber na faixa. */
export const TITULO_LONGO = 24
