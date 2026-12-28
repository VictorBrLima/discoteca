import { useCallback } from 'react'
import type { BuscaAberta, RetratoDaBusca } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'
import { ehColecao, type AchadoDaBusca } from './achados'
import type { Aba, ResultadoDaBusca } from './resultados'

const TIPO_ABERTO: Record<Aba, BuscaAberta['tipo']> = {
  artistas: 'artista',
  albuns: 'album',
  musicas: 'musica',
}

/** O que a linha mostrava, para listá-la de novo sem rede. */
function retratoDe(resultado: ResultadoDaBusca): RetratoDaBusca {
  const { nome, meta } = resultado
  switch (resultado.aba) {
    case 'artistas': {
      const { desambiguacao, foto } = resultado
      return {
        nome,
        meta,
        ...(desambiguacao && { desambiguacao }),
        ...(foto && { foto }),
      }
    }
    case 'albuns':
      return { nome, meta }
    case 'musicas':
      return {
        nome,
        meta,
        artistaId: resultado.artistaMbid,
        albumId: resultado.albumMbid,
        edicaoId: resultado.edicaoMbid,
      }
  }
}

/** A busca lembra o que foi aberto; uma falha aqui não impede a ida. */
export function useAnotarAbertura(): (achado: AchadoDaBusca) => void {
  const registro = useRegistro()
  return useCallback(
    (achado) => {
      if (ehColecao(achado)) return
      registro
        .guardarBuscaAberta(
          TIPO_ABERTO[achado.aba],
          achado.mbid,
          retratoDe(achado),
        )
        .catch(() => {})
    },
    [registro],
  )
}
