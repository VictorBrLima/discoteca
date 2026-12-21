import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'

interface Props {
  titulo: string
  texto: string
  /** A tela de cima; sem ela, o Início. */
  volta?: { para: string; nome: string }
}

/** Artista, álbum ou lista que não existe, com a volta à tela de cima. */
export function NaoEncontrado({ titulo, texto, volta }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null)
  // Na primeira tela o foco fica onde o navegador o pôs.
  const primeiraTela = useLocation().key === 'default'

  // Esta tela entra no lugar de outra, que levou embora o título com o foco:
  // sem isto, o Tab recomeçaria do topo da página.
  useEffect(() => {
    if (!primeiraTela && document.activeElement === document.body)
      h1.current?.focus()
  }, [primeiraTela])

  return (
    <section aria-labelledby="nao-encontrado-titulo">
      <h1
        ref={h1}
        id="nao-encontrado-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        {titulo}
      </h1>
      <p className="mt-5 max-w-[60ch] text-tinta-suave">{texto}</p>
      <Link
        to={volta?.para ?? '/'}
        className="mt-8 inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta no-underline transition-colors hover:bg-primario-hover"
      >
        {volta ? `Voltar para ${volta.nome}` : 'Voltar ao Início'}
      </Link>
    </section>
  )
}
