import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ArtistaMB } from '../../api/musicbrainz'
import {
  ehPessoa,
  linksDoArtista,
  type Integrante,
  type LinkDoArtista,
} from '../../dominio/artista'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import { fichaCompleta } from '../../dominio/completarArtista'
import { formatarData } from '../../dominio/datas'
import { NomesDosGeneros } from '../../componentes/NomeDoGenero'

function periodo({ desde, ate }: Integrante): string {
  if (desde !== null && ate !== null) return `${desde}–${ate}`
  if (desde !== null) return `desde ${desde}`
  if (ate !== null) return `até ${ate}`
  return ''
}

function ListaDeArtistas({
  artistas,
}: {
  artistas: ReadonlyArray<{ id: string; nome: string; texto?: string }>
}) {
  return (
    <ul className="grid gap-1 max-[760px]:gap-0">
      {artistas.map(({ id, nome, texto }) => (
        <li key={id}>
          <Link
            to={`/artista/${id}`}
            className="inline-flex min-h-6 items-center underline max-[760px]:min-h-11 decoration-destaque decoration-1 hover:text-destaque"
          >
            {nome}
          </Link>
          {texto && (
            <span className="ml-1.5 text-sm text-tinta-suave tabular-nums">
              {texto}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

function SetaParaFora() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="size-3.5 flex-none fill-none stroke-current"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  )
}

/**
 * Ficha do artista (história 20): origem, início e fim, integrantes ou
 * grupos, gêneros; abaixo, os links que o MusicBrainz traz. Uma linha some
 * quando o MusicBrainz não tem o dado.
 */
export function FichaDoArtista({ artista }: { artista: ArtistaMB }) {
  const ficha = fichaCompleta(
    artista,
    useMapaDeCorrecoes().doArtista(artista.id),
  )
  const links = linksDoArtista(artista)
  const pessoa = ehPessoa(artista.type)

  const linhas: Array<[string, ReactNode]> = []
  if (ficha.inicio)
    linhas.push([
      pessoa ? 'Nascimento' : 'Formação',
      formatarData(ficha.inicio),
    ])
  if (ficha.fim)
    linhas.push([pessoa ? 'Morte' : 'Fim', formatarData(ficha.fim)])
  if (ficha.origem) linhas.push(['Origem', ficha.origem])
  if (ficha.integrantesAtuais.length > 0)
    linhas.push([
      'Integrantes',
      <ListaDeArtistas
        key="atuais"
        artistas={ficha.integrantesAtuais.map((i) => ({
          ...i,
          texto: periodo(i),
        }))}
      />,
    ])
  if (ficha.integrantesAntigos.length > 0)
    linhas.push([
      'Ex-integrantes',
      <ListaDeArtistas
        key="antigos"
        artistas={ficha.integrantesAntigos.map((i) => ({
          ...i,
          texto: periodo(i),
        }))}
      />,
    ])
  if (ficha.grupos.length > 0)
    linhas.push([
      'Grupos',
      <ListaDeArtistas key="grupos" artistas={ficha.grupos} />,
    ])
  if (ficha.generos.length > 0)
    linhas.push([
      'Gêneros',
      <span key="generos" className="inline-block first-letter:uppercase">
        <NomesDosGeneros nomes={ficha.generos} />
      </span>,
    ])

  return (
    <aside
      aria-label="Ficha do artista"
      className="grid gap-9 rounded-md bg-superficie p-6"
    >
      <section aria-labelledby="ficha-titulo">
        <h2 id="ficha-titulo" className="mb-2 tipo-titulo">
          Ficha
        </h2>
        {linhas.length > 0 ? (
          <dl>
            {linhas.map(([rotulo, valor]) => (
              <div
                key={rotulo}
                className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 border-b border-linha py-2.5"
              >
                <dt className="text-sm text-tinta-suave">{rotulo}</dt>
                <dd className="text-[15px]">{valor}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-tinta-suave">
            A Discoteca ainda não tem dados deste artista.
          </p>
        )}
      </section>

      <GrupoDeLinks
        id="links-ouvir"
        titulo="Ouvir"
        links={links.filter((l) => SERVICOS_DE_OUVIR.has(l.nome))}
      />
      <GrupoDeLinks
        id="links-redes"
        titulo="Redes"
        links={links.filter((l) => !SERVICOS_DE_OUVIR.has(l.nome))}
      />
    </aside>
  )
}

/** Onde se ouve o artista; o resto (site, redes sociais, vídeo) vai em Redes. */
const SERVICOS_DE_OUVIR = new Set(['Spotify', 'Bandcamp', 'SoundCloud'])

/** Um grupo de links externos da Ficha; sem links, o grupo não aparece. */
function GrupoDeLinks({
  id,
  titulo,
  links,
}: {
  id: string
  titulo: string
  links: readonly LinkDoArtista[]
}) {
  if (links.length === 0) return null
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 tipo-titulo">
        {titulo}
      </h2>
      <ul className="grid gap-1 max-[760px]:gap-0">
        {links.map(({ nome, url }) => (
          <li key={nome}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${nome} (abre em outra aba)`}
              className="inline-flex min-h-8 items-center gap-1.5 max-[760px]:min-h-11 underline decoration-destaque decoration-1 hover:text-destaque"
            >
              {nome}
              <SetaParaFora />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
