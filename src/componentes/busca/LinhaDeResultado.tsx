import { Capa } from '../Capa'
import { FotoDoArtista } from '../FotoDoArtista'
import { IconeCoracao } from '../icones'
import { Avatar } from '../../telas/comunidade/Avatar'
import { MosaicoDaLista } from '../../telas/musicas/MosaicoDaLista'
import {
  ehColecao,
  linhaComTipo,
  nomeComTipo,
  type AchadoDaBusca,
} from './achados'
import {
  descricaoDoResultado,
  metadadoDoResultado,
  nomeAcessivel,
} from './resultados'

interface Props {
  resultado: AchadoDaBusca
  id: string
  ativa: boolean
  /** Numa lista misturada, a linha diz o que é: "Disco • 2019 • Emicida". */
  comTipo?: boolean
  /** A música já tem o ♥ da pessoa. */
  favorita?: boolean
  aoEscolher: () => void
}

/** Linha de resultado de busca do DESIGN.md: imagem de 44px, nome e metadado. */
export function LinhaDeResultado({
  resultado,
  id,
  ativa,
  comTipo = false,
  favorita = false,
  aoEscolher,
}: Props) {
  const descricao = ehColecao(resultado)
    ? undefined
    : descricaoDoResultado(resultado)
  const metadado =
    comTipo || ehColecao(resultado)
      ? linhaComTipo(resultado)
      : metadadoDoResultado(resultado)
  return (
    <li
      id={id}
      role="option"
      aria-selected={ativa}
      aria-label={
        comTipo || ehColecao(resultado)
          ? nomeComTipo(resultado) + (favorita ? ', nas suas favoritas' : '')
          : nomeAcessivel(resultado)
      }
      data-nome={resultado.nome}
      // O foco fica no campo: o clique não pode tirá-lo de lá antes de abrir.
      onMouseDown={(evento) => evento.preventDefault()}
      onClick={aoEscolher}
      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-md border px-3 py-1.5 ${
        ativa
          ? 'border-destaque bg-superficie-elevada'
          : 'border-transparent hover:bg-superficie-elevada'
      }`}
    >
      <ImagemDoAchado achado={resultado} className="size-11 flex-none" />
      <span className="min-w-0 flex-1">
        <span className="block truncate tipo-rotulo">
          {resultado.nome}
          {descricao && (
            <span className="ml-1.5 font-normal text-tinta-suave">
              ({descricao})
            </span>
          )}
        </span>
        {metadado && (
          <span className="block truncate tipo-pequeno text-tinta-suave">
            {metadado}
          </span>
        )}
      </span>
      {favorita && (
        <span aria-hidden="true" className="mr-1 flex-none text-coracao">
          <IconeCoracao marcado className="size-5" />
        </span>
      )}
    </li>
  )
}

/** A foto, a capa, o mosaico ou o avatar, no tamanho de quem usa. */
export function ImagemDoAchado({
  achado,
  className,
}: {
  achado: AchadoDaBusca
  className: string
}) {
  if (achado.aba === 'artistas')
    return (
      <FotoDoArtista
        nome={achado.nome}
        foto={achado.foto}
        rotulo={`Foto de ${achado.nome}`}
        className={className}
      />
    )
  if (!ehColecao(achado))
    return (
      <Capa
        titulo={achado.nome}
        releaseGroup={achado.aba === 'musicas' ? achado.albumMbid : achado.mbid}
        rotulo={`Capa de ${achado.nome}`}
        className={className}
      />
    )
  if (achado.perfil)
    return <Avatar perfil={achado.perfil} className={className} />
  return (
    <MosaicoDaLista discos={achado.discos} deDiscos className={className} />
  )
}
