import { useEffect, useRef, useState, type Ref } from 'react'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import { Iniciais } from '../componentes/Iniciais'
import type { ItemQueroOuvir } from '../dominio/biblioteca'

/** Uma fileira no computador. */
const A_VISTA = 6

/**
 * Os discos e os artistas Quero ouvir (história 79, decisão 0026), o mexido
 * por último primeiro. O artista é um círculo com as iniciais: a foto não é
 * guardada.
 */
export function QueroOuvir({
  itens,
  className = '',
}: {
  itens: readonly ItemQueroOuvir[]
  className?: string
}) {
  const [todos, setTodos] = useState(false)
  const primeiroQueEntrou = useRef<HTMLAnchorElement>(null)
  const visiveis = todos ? itens : itens.slice(0, A_VISTA)

  // O botão some ao ser tocado: o foco segue para o que ele trouxe.
  useEffect(() => {
    if (todos) primeiroQueEntrou.current?.focus()
  }, [todos])

  return (
    <section
      aria-labelledby="quero-ouvir-titulo"
      className={`@container ${className}`}
    >
      <h2 id="quero-ouvir-titulo" className="mb-6 tipo-headline">
        Quero ouvir
      </h2>
      <ul className="grid grid-cols-6 gap-6 @max-[48rem]:grid-cols-4 @max-[36rem]:grid-cols-3 @max-[26rem]:grid-cols-2 @max-[26rem]:gap-4">
        {visiveis.map((item, i) => (
          <Item
            key={item.tipo === 'disco' ? item.retrato.albumId : item.artistaId}
            item={item}
            ref={i === A_VISTA ? primeiroQueEntrou : undefined}
          />
        ))}
      </ul>
      {visiveis.length < itens.length && (
        <button
          type="button"
          onClick={() => setTodos(true)}
          className={`mt-6 ${BOTAO_SECUNDARIO}`}
        >
          Mostrar todos os {itens.length}
        </button>
      )}
    </section>
  )
}

function Item({
  item,
  ref,
}: {
  item: ItemQueroOuvir
  ref?: Ref<HTMLAnchorElement>
}) {
  const { para, nome, detalhe } =
    item.tipo === 'disco'
      ? {
          para: `/album/${item.retrato.albumId}`,
          nome: item.retrato.titulo,
          detalhe: [item.retrato.artista, item.retrato.ano]
            .filter((parte) => parte !== null)
            .join(' · '),
        }
      : {
          para: `/artista/${item.artistaId}`,
          nome: item.nome,
          detalhe: 'Artista',
        }
  const imagem = 'mb-2.5 w-full transition-opacity group-hover:opacity-85'
  return (
    <li className="min-w-0">
      <Link ref={ref} to={para} className="group block rounded-sm no-underline">
        {item.tipo === 'disco' ? (
          <Capa
            titulo={nome}
            releaseGroup={item.retrato.albumId}
            className={imagem}
          />
        ) : (
          <Iniciais
            texto={nome}
            redondo
            className={`aspect-square ${imagem}`}
          />
        )}
        <span className="block leading-snug font-semibold break-words group-hover:underline">
          {nome}
        </span>{' '}
        <span className="mt-0.5 block text-sm break-words text-tinta-suave">
          {detalhe}
        </span>
      </Link>
    </li>
  )
}
