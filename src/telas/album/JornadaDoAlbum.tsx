import { Link } from 'react-router'
import { ComPontos } from '../../componentes/ComPontos'
import { ColunaDaJornada } from '../../componentes/ColunaDaJornada'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { estadosComDisco } from '../../dominio/jornada'
import { enderecoDaAba } from '../artista/abas'
import { textoDoLugar } from '../artista/textosDaJornada'

/**
 * Sua jornada no cabeçalho do álbum: o lugar deste disco, e não o do disco da
 * vez. Sem botão: Ouvir no Spotify fica ao lado da edição (decisão 0024).
 */
export function JornadaDoAlbum({
  jornada,
  albumId,
}: {
  jornada: JornadaLida
  albumId: string
}) {
  const lugar = textoDoLugar(jornada, albumId)
  return (
    <ColunaDaJornada
      estados={estadosComDisco(jornada, albumId)}
      rotulo={`Jornada: ${lugar}`}
    >
      <p className="tipo-titulo tabular-nums">
        <ComPontos texto={lugar} />
      </p>
      <Link
        to={enderecoDaAba(jornada.artistaId, 'jornada')}
        className="relative mt-1 inline-flex min-h-6 items-center after:absolute after:-inset-x-2 after:-inset-y-2.5 text-sm font-semibold underline decoration-contorno/60 decoration-1 hover:decoration-destaque"
      >
        Ir para a jornada
      </Link>
    </ColunaDaJornada>
  )
}
