import { useState } from 'react'
import { iniciais, matiz } from '../../dominio/capa'
import {
  enderecoDaCapa,
  enderecoDaFoto,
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
        <FotoDoArtista nome={resultado.nome} foto={resultado.foto} />
      ) : (
        <CapaDoAlbum nome={resultado.nome} mbid={resultado.mbid} />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate tipo-rotulo">
          {resultado.nome}
          {resultado.aba === 'artistas' && resultado.desambiguacao && (
            <span className="ml-1.5 font-normal text-tinta-suave">
              ({resultado.desambiguacao})
            </span>
          )}
        </span>
        {resultado.meta && (
          <span className="block truncate tipo-pequeno text-tinta-suave">
            {resultado.meta}
          </span>
        )}
      </span>
    </li>
  )
}

/** Iniciais sobre o gradiente da capa gerada (DESIGN.md, Capa). */
function Iniciais({
  texto,
  rotulo,
  redondo,
}: {
  texto: string
  rotulo: string
  redondo: boolean
}) {
  const h = matiz(texto)
  return (
    <span
      role="img"
      aria-label={rotulo}
      style={{
        background: `linear-gradient(145deg, hsl(${h} 45% 30%), hsl(${h + 50} 50% 45%))`,
      }}
      className={`flex size-11 flex-none items-end p-1 font-cartaz text-[15px] leading-none font-extrabold text-papel ${
        redondo ? 'justify-center rounded-full pb-3' : 'rounded-[2px]'
      }`}
    >
      {iniciais(texto)}
    </span>
  )
}

function FotoDoArtista({ nome, foto }: { nome: string; foto?: string }) {
  const [falhou, setFalhou] = useState(false)
  if (!foto || falhou) return <Iniciais texto={nome} rotulo={nome} redondo />
  return (
    <img
      src={enderecoDaFoto(foto)}
      alt={`Foto de ${nome}`}
      width={44}
      height={44}
      loading="lazy"
      onError={() => setFalhou(true)}
      className="size-11 flex-none rounded-full bg-superficie-elevada object-cover"
    />
  )
}

function CapaDoAlbum({ nome, mbid }: { nome: string; mbid: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou)
    return <Iniciais texto={nome} rotulo={`Capa de ${nome}`} redondo={false} />
  return (
    <img
      src={enderecoDaCapa(mbid)}
      alt={`Capa de ${nome}`}
      width={44}
      height={44}
      loading="lazy"
      onError={() => setFalhou(true)}
      className="size-11 flex-none rounded-[2px] bg-superficie-elevada object-cover"
    />
  )
}
