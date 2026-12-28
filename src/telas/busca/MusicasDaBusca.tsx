import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { linhaComTipo } from '../../componentes/busca/achados'
import { completarMusica } from '../../componentes/busca/completarMusica'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import {
  enderecoDoResultado,
  type ResultadoDeMusica,
} from '../../componentes/busca/resultados'
import { useAnotarAbertura } from '../../componentes/busca/useAnotarAbertura'
import { Capa } from '../../componentes/Capa'
import { CoracaoDaFaixa } from '../../componentes/CoracaoDaFaixa'
import { useAlternarFavorita } from '../../componentes/useAlternarFavorita'
import { useFavoritas } from '../../dados/consultasDasListas'
import { itensDaMusica } from '../../dominio/colecoes'

/** As músicas em linhas, com o ♥, que se dá daqui mesmo. */
export function MusicasDaBusca({
  musicas,
  emColunas = false,
}: {
  musicas: readonly ResultadoDeMusica[]
  emColunas?: boolean
}) {
  const favoritas = useFavoritas()
  const alternar = useAlternarFavorita()
  const avisar = useAvisar()
  const consultas = useQueryClient()
  const { musicbrainz } = useFontesDaBusca()
  const anotar = useAnotarAbertura()
  // Achar a faixa no disco leva um instante: o ♥ responde antes.
  const [guardando, setGuardando] = useState<ReadonlySet<string>>(new Set())

  async function aoAlternar(musica: ResultadoDeMusica) {
    const { chave } = musica
    if (guardando.has(chave)) return
    const dadas = itensDaMusica(favoritas ?? [], {
      gravacaoId: musica.mbid,
      chave,
    })
    setGuardando((antes) => new Set(antes).add(chave))
    try {
      await alternar(
        // Para tirar, basta o ♥ que já existe.
        dadas[0] ?? (await completarMusica(musica, consultas, musicbrainz)),
        dadas.length > 0 ? dadas : undefined,
      )
    } catch {
      avisar({ texto: 'Não deu para guardar o ♥. Tente de novo.' })
    } finally {
      setGuardando((antes) => {
        const depois = new Set(antes)
        depois.delete(chave)
        return depois
      })
    }
  }

  return (
    <ul
      className={
        emColunas ? 'grid grid-cols-2 gap-x-10 max-[900px]:grid-cols-1' : ''
      }
    >
      {musicas.map((musica) => {
        const marcada =
          itensDaMusica(favoritas ?? [], {
            gravacaoId: musica.mbid,
            chave: musica.chave,
          }).length > 0
        return (
          <li
            key={musica.mbid}
            className="relative flex min-h-15 items-center gap-3 rounded-md py-1.5 hover:bg-superficie"
          >
            <Capa
              titulo={musica.nome}
              releaseGroup={musica.albumMbid}
              className="size-11 flex-none"
            />
            <span className="min-w-0 flex-1">
              <Link
                to={enderecoDoResultado(musica)}
                onClick={() => anotar(musica)}
                data-nome={musica.nome}
                className="block truncate font-semibold no-underline after:absolute after:inset-0 after:rounded-md hover:underline"
              >
                {musica.nome}
              </Link>
              <span className="block truncate text-sm text-tinta-suave">
                {musica.meta || linhaComTipo(musica)}
              </span>
            </span>
            {/* Por cima do link, que cobre a linha toda. */}
            <span className="relative z-1 flex-none">
              <CoracaoDaFaixa
                titulo={musica.nome}
                marcado={marcada !== guardando.has(musica.chave)}
                aoAlternar={() => void aoAlternar(musica)}
              />
            </span>
          </li>
        )
      })}
    </ul>
  )
}
