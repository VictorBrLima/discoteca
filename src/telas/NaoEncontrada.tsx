import { Link } from 'react-router'
import { useTituloDaPagina } from '../tituloDaPagina'

export function NaoEncontrada() {
  useTituloDaPagina('Página não encontrada')

  return (
    <section aria-labelledby="nao-encontrada-titulo">
      <h1
        id="nao-encontrada-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Página não encontrada
      </h1>
      <p className="mt-5 max-w-[60ch] text-tinta-suave">
        Este endereço não existe ou mudou de lugar.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta no-underline transition-colors hover:bg-primario-hover"
      >
        Voltar ao Início
      </Link>
    </section>
  )
}
