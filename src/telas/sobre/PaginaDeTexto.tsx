import type { ReactNode } from 'react'
import { LINK } from '../../componentes/estilos'
import { Voltar } from '../../componentes/Voltar'
import { useTituloDaPagina } from '../../tituloDaPagina'

/** Onde falar com quem cuida da Discoteca. É público: a página avisa. */
const CONTATO = 'https://github.com/VictorBrLima/discoteca/issues'

/** As Regras e a Privacidade: título, abertura e partes com subtítulo. */
export function PaginaDeTexto({
  titulo,
  abertura,
  partes,
}: {
  titulo: string
  abertura: string
  partes: readonly { nome: string; itens: readonly ReactNode[] }[]
}) {
  useTituloDaPagina(titulo)
  return (
    <article className="max-w-[44rem]">
      <Voltar />
      <h1 tabIndex={-1} className="mt-6 tipo-display outline-none">
        {titulo}
      </h1>
      <p className="mt-5 text-lg leading-relaxed">{abertura}</p>
      {partes.map(({ nome, itens }) => (
        <section key={nome} className="mt-10">
          <h2 className="tipo-headline">{nome}</h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5 leading-relaxed marker:text-tinta-suave">
            {itens.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="tipo-headline">Falar com a Discoteca</h2>
        <p className="mt-3 leading-relaxed">
          Abra um pedido em{' '}
          <a href={CONTATO} target="_blank" rel="noreferrer" className={LINK}>
            github.com/VictorBrLima/discoteca
          </a>
          . A página é pública: não escreva ali dados pessoais, seus nem de
          outra pessoa.
        </p>
      </section>
    </article>
  )
}
