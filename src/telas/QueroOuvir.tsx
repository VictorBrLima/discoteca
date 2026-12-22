import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { Carrossel } from '../componentes/Carrossel'
import { Iniciais } from '../componentes/Iniciais'
import type { ItemQueroOuvir } from '../dominio/biblioteca'

/**
 * Os discos e os artistas Quero ouvir (história 79, decisão 0026), o mexido
 * por último primeiro, num carrossel com o último à vista pela metade. O
 * artista é um círculo com as iniciais: a foto não é guardada.
 */
export function QueroOuvir({
  itens,
  className = '',
}: {
  itens: readonly ItemQueroOuvir[]
  className?: string
}) {
  return (
    <section
      aria-labelledby="quero-ouvir-titulo"
      className={`@container ${className}`}
    >
      <h2 id="quero-ouvir-titulo" className="mb-6 tipo-headline">
        Quero ouvir
      </h2>
      <Carrossel
        anterior="Anteriores do Quero ouvir"
        proximo="Mais do Quero ouvir"
      >
        {itens.map((item) => (
          <Item
            key={item.tipo === 'disco' ? item.retrato.albumId : item.artistaId}
            item={item}
          />
        ))}
      </Carrossel>
    </section>
  )
}

function Item({ item }: { item: ItemQueroOuvir }) {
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
    // Cinco e meio à vista; três e meio abaixo de 48rem; dois e meio abaixo de 26rem.
    <li className="w-[calc((100%-7.5rem)/5.5)] flex-none snap-start @max-[48rem]:w-[calc((100%-4.5rem)/3.5)] @max-[26rem]:w-[calc((100%-3rem)/2.5)]">
      <Link to={para} className="group block rounded-sm no-underline">
        {item.tipo === 'disco' ? (
          <span data-ancora-da-seta className="block">
            <Capa
              titulo={nome}
              releaseGroup={item.retrato.albumId}
              className={imagem}
            />
          </span>
        ) : (
          <span data-ancora-da-seta className="block">
            <Iniciais
              texto={nome}
              redondo
              className={`aspect-square ${imagem}`}
            />
          </span>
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
