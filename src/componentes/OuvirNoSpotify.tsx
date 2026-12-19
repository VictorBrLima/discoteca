// Ouvir no Spotify (histórias 34 e 36; decisões 0020 e 0021): o link direto
// da edição original ou do mesmo disco relançado. Nunca uma busca: sem link,
// a tela diz isso.

import { useQuery } from '@tanstack/react-query'
import { anoDe } from '../dominio/datas'
import { edicoesDoAlbum, type EdicaoDoAlbum } from '../dominio/edicoes'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import { escolherLinkDoBotao } from '../dominio/spotify'
import { useFontesDaBusca } from './busca/fontes'
import { IconeTocar } from './icones'

const ARTIGOS = {
  Remaster: 'o remaster',
  'Edição especial': 'uma edição especial',
  Reedição: 'uma reedição',
} as const

/** "O link abre o remaster de 2007." */
function aviso({ edicao, marca }: EdicaoDoAlbum): string {
  const ano = anoDe(edicao.date)
  const qual = marca ? ARTIGOS[marca] : 'outra edição'
  return `O link abre ${qual}${ano === null ? '' : ` de ${ano}`}.`
}

interface Props {
  disco: Pick<DiscoDaDiscografia, 'id' | 'titulo' | 'data'>
  /** Largura do botão. */
  className?: string
}

export function OuvirNoSpotify({ disco, className = '' }: Props) {
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['edicoes', disco.id],
    queryFn: ({ signal }) => musicbrainz.edicoes(disco.id, { signal }),
  })

  if (consulta.error)
    return (
      <p className="text-sm text-tinta-suave">
        Não deu para buscar o link do Spotify.{' '}
        <button
          type="button"
          aria-label="Buscar de novo o link do Spotify"
          onClick={() => void consulta.refetch()}
          className="min-h-6 font-semibold text-tinta underline decoration-destaque decoration-1"
        >
          Buscar de novo
        </button>
      </p>
    )

  if (!consulta.data)
    return (
      <p
        role="status"
        className={`inline-flex min-h-11 items-center justify-center rounded-md border border-dashed border-contorno px-4 text-sm text-tinta-suave ${className}`}
      >
        Buscando o link do Spotify…
      </p>
    )

  const { original, maisAntigaComLink } = edicoesDoAlbum(
    consulta.data.dado,
    anoDe(disco.data),
  )
  const escolha =
    original &&
    escolherLinkDoBotao({ exibida: original, original, maisAntigaComLink })
  if (!escolha)
    return (
      <p className="text-sm text-tinta-suave">
        O MusicBrainz não tem o link deste disco no Spotify.
      </p>
    )

  const botao = (
    <a
      href={escolha.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Ouvir no Spotify: ${disco.titulo}`}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primario px-4 font-semibold text-primario-tinta no-underline transition-colors hover:bg-primario-hover ${className}`}
    >
      <IconeTocar className="size-[18px]" />
      Ouvir no Spotify
    </a>
  )
  if (escolha.origem !== 'outra-edicao') return botao
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {botao}
      <p className="text-sm text-tinta-suave">{aviso(escolha.edicao)}</p>
    </div>
  )
}
