import { Link } from 'react-router'
import { generoPeloNome } from '../dados/explorar'
import { nomeDoGenero } from '../dominio/generos'
import { LINK } from './estilos'

/**
 * O gênero pelo nome em português; com página própria, é o link para ela, com
 * 24px de altura para o toque.
 */
export function NomeDoGenero({ nome }: { nome: string }) {
  const genero = generoPeloNome(nome)
  if (!genero) return nomeDoGenero(nome)
  return (
    <Link to={`/genero/${genero.id}`} className={`${LINK} py-[3px]`}>
      {nomeDoGenero(nome)}
    </Link>
  )
}

export function NomesDosGeneros({ nomes }: { nomes: readonly string[] }) {
  return nomes.map((nome, i) => (
    <span key={nome}>
      {i > 0 && ', '}
      <NomeDoGenero nome={nome} />
    </span>
  ))
}
