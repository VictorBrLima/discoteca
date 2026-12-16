import { Link } from 'react-router'

interface Props {
  titulo: string
  texto: string
}

/** Artista ou álbum que o MusicBrainz não conhece (404), com volta ao Início. */
export function NaoEncontrado({ titulo, texto }: Props) {
  return (
    <section aria-labelledby="nao-encontrado-titulo">
      <h1
        id="nao-encontrado-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        {titulo}
      </h1>
      <p className="mt-5 max-w-[60ch] text-tinta-suave">{texto}</p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta no-underline transition-colors hover:bg-primario-hover"
      >
        Voltar ao Início
      </Link>
    </section>
  )
}
