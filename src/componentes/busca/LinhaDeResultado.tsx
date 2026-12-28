import { Capa } from '../Capa'
import { FotoDoArtista } from '../FotoDoArtista'
import {
  descricaoDoResultado,
  metadadoDoResultado,
  nomeAcessivel,
  type ResultadoDaBusca,
} from './resultados'

interface Props {
  resultado: ResultadoDaBusca
  id: string
  ativa: boolean
  aoEscolher: () => void
}

/** Linha de resultado de busca do DESIGN.md: imagem de 44px, nome e metadado. */
export function LinhaDeResultado({ resultado, id, ativa, aoEscolher }: Props) {
  const descricao = descricaoDoResultado(resultado)
  const metadado = metadadoDoResultado(resultado)
  return (
    <li
      id={id}
      role="option"
      aria-selected={ativa}
      aria-label={nomeAcessivel(resultado)}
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
      {resultado.aba === 'artistas' ? (
        <FotoDoArtista
          nome={resultado.nome}
          foto={resultado.foto}
          rotulo={`Foto de ${resultado.nome}`}
          className="size-11"
        />
      ) : (
        <CapaDoAlbum
          nome={resultado.nome}
          mbid={
            resultado.aba === 'musicas' ? resultado.albumMbid : resultado.mbid
          }
        />
      )}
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
    </li>
  )
}

function CapaDoAlbum({ nome, mbid }: { nome: string; mbid: string }) {
  return (
    <Capa
      titulo={nome}
      releaseGroup={mbid}
      rotulo={`Capa de ${nome}`}
      className="size-11"
    />
  )
}
