import { IconeCoracao } from './icones'

/** O ♥ de uma faixa, igual no Álbum e em Minhas Músicas (história 38). */
export function CoracaoDaFaixa({
  titulo,
  marcado,
  aoAlternar,
}: {
  titulo: string
  marcado: boolean
  aoAlternar: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={marcado}
      aria-label={`Favoritar ${titulo}`}
      onClick={aoAlternar}
      className={`inline-flex size-11 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada ${marcado ? 'text-coracao' : 'text-tinta-suave hover:text-tinta'}`}
    >
      <IconeCoracao marcado={marcado} />
    </button>
  )
}
