import { Link } from 'react-router'
import type { ArtistaMB } from '../../api/musicbrainz'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeVisto } from '../../componentes/icones'
import { faltasEmFrase, pedeConvite } from '../../dominio/completarArtista'
import { useFaltasDoArtista } from './useFaltasDoArtista'

/** No fim da página, em todas as abas: o que falta e o convite (0083). */
export function ConviteParaCompletar({ artista }: { artista: ArtistaMB }) {
  const lido = useFaltasDoArtista(artista.id, artista)
  if (!lido || !pedeConvite(lido.faltas)) return null
  const { enviadas, aPreencher } = lido
  const frase = (partes: typeof enviadas) => faltasEmFrase(partes, artista.type)
  const enviou = enviadas.length > 0
  return (
    <section
      aria-labelledby="completar-titulo"
      className="mt-12 rounded-md bg-superficie p-6 max-[760px]:p-5"
    >
      <h2
        id="completar-titulo"
        className="flex items-start gap-2.5 tipo-titulo break-words"
      >
        {enviou && (
          <IconeVisto className="mt-0.5 size-5 flex-none text-destaque" />
        )}
        <span className="min-w-0">
          {enviou
            ? 'Recebemos! Suas informações estão em análise'
            : `Faltam informações sobre ${artista.name}`}
        </span>
      </h2>
      <p className="mt-2 max-w-[62ch] text-tinta-suave">
        {enviou ? (
          <>
            Você enviou {frase(enviadas)}. A resposta chega em Correções.
            {aPreencher.length > 0 && ` Ainda falta: ${frase(aPreencher)}.`}
          </>
        ) : (
          <>
            A Discoteca ainda não tem {frase(aPreencher)}. Conhece este artista?
            Ajude a completar, e a página melhora para todo mundo.
          </>
        )}
      </p>
      {aPreencher.length > 0 && (
        <Link
          to={`/completar/${artista.id}`}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          {enviou ? 'Enviar o que falta' : 'Completar informações'}
        </Link>
      )}
    </section>
  )
}
