/**
 * O lugar de uma linha. Num ranking (decisão 0092), o número cresce e o
 * primeiro vem na cor de destaque. Só se vê: o <ol> já o diz ao leitor de tela.
 */
export function LugarNaLista({
  lugar,
  ranking = false,
}: {
  /** A partir de 1. */
  lugar: number
  ranking?: boolean
}) {
  const jeito = !ranking
    ? 'w-7 text-xl text-tinta-suave max-[480px]:w-5'
    : `w-12 text-4xl leading-none max-[480px]:w-9 max-[480px]:text-[1.75rem] ${lugar === 1 ? 'text-destaque' : 'text-tinta'}`
  return (
    <span
      aria-hidden="true"
      className={`flex-none text-right font-cartaz font-extrabold tabular-nums ${jeito}`}
    >
      {lugar}
    </span>
  )
}
