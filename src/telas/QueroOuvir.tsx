import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { Carrossel } from '../componentes/Carrossel'
import { FotoDoArtista } from '../componentes/FotoDoArtista'
import { useFotosDosArtistas } from '../componentes/useFotosDosArtistas'
import type { ItemQueroOuvir } from '../dominio/biblioteca'

/**
 * O que a pessoa marcou (história 79, decisões 0026 e 0043), o mexido por
 * último primeiro: os discos em "Quero ouvir" e os artistas em "Quero
 * conhecer", o nome do botão de cada um. Uma fileira vazia não aparece.
 */
export function QueroOuvir({
  itens,
  className,
}: {
  itens: readonly ItemQueroOuvir[]
  className?: string
}) {
  return (
    <>
      <Fileira
        id="quero-ouvir-titulo"
        nome="Quero ouvir"
        itens={itens.filter((i) => i.tipo === 'disco')}
        className={className}
      />
      <Fileira
        id="quero-conhecer-titulo"
        nome="Quero conhecer"
        itens={itens.filter((i) => i.tipo === 'artista')}
        className={className}
      />
    </>
  )
}

/**
 * Num carrossel com o último à vista pela metade. O artista é um círculo com
 * a foto, que não é guardada com a marca: vem de uma consulta só (decisão 0076).
 */
function Fileira({
  id,
  nome,
  itens,
  className = '',
}: {
  id: string
  nome: string
  itens: readonly ItemQueroOuvir[]
  className?: string
}) {
  const { fotos, carregando } = useFotosDosArtistas(
    itens.flatMap((i) => (i.tipo === 'artista' ? [i.artistaId] : [])),
  )
  if (itens.length === 0) return null
  return (
    <section aria-labelledby={id} className={`@container ${className}`}>
      <h2 id={id} className="mb-6 tipo-headline">
        {nome}
      </h2>
      <Carrossel anterior={`Anteriores do ${nome}`} proximo={`Mais do ${nome}`}>
        {itens.map((item) => (
          <Item
            key={item.tipo === 'disco' ? item.retrato.albumId : item.artistaId}
            item={item}
            foto={
              item.tipo === 'artista' ? fotos?.get(item.artistaId) : undefined
            }
            carregando={carregando}
          />
        ))}
      </Carrossel>
    </section>
  )
}

function Item({
  item,
  foto,
  carregando,
}: {
  item: ItemQueroOuvir
  foto?: string
  carregando: boolean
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
            <FotoDoArtista
              nome={nome}
              foto={foto}
              largura={330}
              carregando={carregando}
              className={`aspect-square ${imagem}`}
            />
          </span>
        )}
        <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
          {nome}
        </span>{' '}
        <span className="mt-0.5 line-clamp-2 text-sm break-words text-tinta-suave">
          {detalhe}
        </span>
      </Link>
    </li>
  )
}
