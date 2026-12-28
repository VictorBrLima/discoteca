import { Link } from 'react-router'
import {
  ehColecao,
  enderecoDoAchado,
  type AchadoDaBusca,
} from '../../componentes/busca/achados'
import { ImagemDoAchado } from '../../componentes/busca/LinhaDeResultado'
import {
  descricaoDoResultado,
  metadadoDoResultado,
} from '../../componentes/busca/resultados'
import { useAnotarAbertura } from '../../componentes/busca/useAnotarAbertura'

/** Um achado em pé: a imagem, o nome e o que o distingue. */
export function CartaoDoAchado({ achado }: { achado: AchadoDaBusca }) {
  const anotar = useAnotarAbertura()
  const redondo = achado.aba === 'artistas' || achado.aba === 'pessoas'
  const meta = ehColecao(achado)
    ? achado.aba === 'trilhas'
      ? `Trilha da Discoteca\n${achado.meta}`
      : achado.aba === 'jornadas'
        ? achado.meta.replace(' • ', '\n')
        : achado.meta
    : (descricaoDoResultado(achado) ?? metadadoDoResultado(achado))
  return (
    <Link
      to={enderecoDoAchado(achado)}
      onClick={() => anotar(achado)}
      data-nome={achado.nome}
      className={`group block rounded-sm no-underline outline-offset-4 ${redondo ? 'text-center' : ''}`}
    >
      {/* O nome vem logo embaixo. */}
      <span data-ancora-da-seta aria-hidden="true" className="block">
        <ImagemDoAchado achado={achado} className="aspect-square w-full" />
      </span>
      <span className="mt-2.5 line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
        {achado.nome}
      </span>{' '}
      {meta && (
        <span className="mt-0.5 line-clamp-3 text-sm whitespace-pre-line break-words text-tinta-suave">
          {meta}
        </span>
      )}
    </Link>
  )
}
