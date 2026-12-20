// Ouvir no Spotify (histórias 34 e 36; decisões 0020 e 0021): o link direto
// da edição que o usuário escolheu ou, sem escolha, da original ou do mesmo
// disco relançado (decisão 0024). Nunca uma busca: sem link, a tela diz isso.

import { useQuery } from '@tanstack/react-query'
import { useEscolhasDoAlbum } from '../dados/consultasDoAlbum'
import { anoDe } from '../dominio/datas'
import {
  edicaoExibida,
  edicoesDoAlbum,
  type EdicaoDoAlbum,
} from '../dominio/edicoes'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import { escolherLinkDoBotao, linkColadoDa } from '../dominio/spotify'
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
  /** O próximo depois deste: o link dele fica pronto antes de ser a vez. */
  seguinte?: Pick<DiscoDaDiscografia, 'id'> | null
  /** No celular, o botão mostra só "Ouvir"; o nome acessível não muda. */
  curtoNoCelular?: boolean
  /** Lugar do botão na grade de quem o usa. */
  className?: string
}

/** As frases ocupam a linha toda, na grade do cabeçalho e na fila da aba. */
const FRASE = 'col-span-full basis-full text-sm text-tinta-suave'

export function OuvirNoSpotify({
  disco,
  seguinte,
  curtoNoCelular = false,
  className = '',
}: Props) {
  const resto = curtoNoCelular ? 'max-[760px]:hidden' : ''
  const folga = curtoNoCelular ? 'px-4 max-[760px]:px-3' : 'px-4'
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['edicoes', disco.id],
    queryFn: ({ signal }) => musicbrainz.edicoes(disco.id, { signal }),
  })
  const escolhas = useEscolhasDoAlbum(disco.id)
  // Só depois do link deste: a fila do MusicBrainz atende um por segundo.
  const idSeguinte = seguinte?.id ?? ''
  useQuery({
    queryKey: ['edicoes', idSeguinte],
    queryFn: ({ signal }) => musicbrainz.edicoes(idSeguinte, { signal }),
    enabled: idSeguinte !== '' && consulta.isSuccess,
  })

  if (consulta.error)
    return (
      <p className={FRASE}>
        Não deu para buscar o link do Spotify.{' '}
        <button
          type="button"
          aria-label="Buscar de novo o link do Spotify"
          onClick={() => void consulta.refetch()}
          // A área de toque passa do texto: 44px de altura, como nos botões.
          className="relative min-h-6 font-semibold text-tinta underline decoration-destaque decoration-1 after:absolute after:-inset-x-2 after:-inset-y-2.5"
        >
          Buscar de novo
        </button>
      </p>
    )

  if (!consulta.data || !escolhas)
    return (
      <p
        role="status"
        className={`inline-flex min-h-11 items-center justify-center rounded-md border border-dashed border-contorno ${folga} text-sm text-tinta-suave ${className}`}
      >
        Buscando<span className={resto}>&nbsp;o link do Spotify</span>…
      </p>
    )

  const album = edicoesDoAlbum(
    consulta.data.dado,
    disco.data,
    escolhas.edicaoPreferida,
  )
  const exibida = edicaoExibida(album, escolhas.edicaoPreferida)
  const escolha =
    exibida &&
    escolherLinkDoBotao({
      ...album,
      exibida,
      colado: linkColadoDa(exibida, escolhas.linksColados),
    })
  if (!escolha)
    return (
      <p className={FRASE}>
        {exibida === album.original
          ? 'O MusicBrainz não tem o link deste disco no Spotify.'
          : 'A edição que você escolheu não tem link no Spotify.'}
      </p>
    )

  const botao = (
    <a
      href={escolha.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Ouvir no Spotify: ${disco.titulo}`}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primario ${folga} font-semibold text-primario-tinta no-underline transition-colors hover:bg-primario-hover ${className}`}
    >
      <IconeTocar className="size-[18px]" />
      <span>
        Ouvir<span className={resto}> no Spotify</span>
      </span>
    </a>
  )
  if (escolha.origem !== 'outra-edicao') return botao
  return (
    <>
      {botao}
      <p className={FRASE}>{aviso(escolha.edicao)}</p>
    </>
  )
}
