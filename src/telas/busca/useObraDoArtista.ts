import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import {
  albumDoIndice,
  musicaParaMostrar,
  type ResultadoDeAlbum,
  type ResultadoDeArtista,
  type ResultadoDeMusica,
} from '../../componentes/busca/resultados'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { normalizar } from '../../dominio/texto'
import { useDiscografia } from '../artista/useDiscografia'

/**
 * Os discos originais, na ordem de lançamento, e as músicas mais ouvidas de
 * quem se procura. Sem artista, nada é consultado.
 */
export function useObraDoArtista(artista: ResultadoDeArtista | undefined) {
  const { listenbrainz } = useFontesDaBusca()
  const mbid = artista?.mbid ?? ''
  const discografia = useDiscografia(mbid, artista !== undefined)
  const maisOuvidas = useQuery({
    queryKey: ['faixas-mais-ouvidas', mbid],
    queryFn: ({ signal }) => listenbrainz.faixasMaisOuvidas(mbid, { signal }),
    enabled: artista !== undefined,
  })
  const deEstudio = useMemo(
    () => (discografia.data?.discos ?? []).filter((d) => d.tipo === 'estudio'),
    [discografia.data],
  )
  const registro = useRegistroDosDiscos(deEstudio.map((d) => d.id))
  const nome = artista?.nome ?? ''

  const discos = useMemo(
    () =>
      deEstudio.map((d): ResultadoDeAlbum => ({
        // Na estante do artista, o nome dele se repetiria em todos.
        ...albumDoIndice({
          mbid: d.id,
          nome: d.titulo,
          nomeSemAcentos: '',
          artista: nome,
          artistaMbid: mbid,
          ano: d.ano,
        }),
        meta: d.ano === null ? '' : String(d.ano),
      })),
    [deEstudio, nome, mbid],
  )
  // A fonte só diz o nome do disco: a faixa de um que não se acha fica de fora,
  // porque não teria aonde levar.
  const musicas = useMemo(
    () =>
      (maisOuvidas.data?.dado ?? []).flatMap((faixa): ResultadoDeMusica[] => {
        const procurado = faixa.disco && normalizar(faixa.disco)
        const disco = deEstudio.find((d) => normalizar(d.titulo) === procurado)
        return disco
          ? [
              musicaParaMostrar({
                mbid: faixa.id,
                nome: faixa.titulo,
                nomeSemAcentos: '',
                artista: nome,
                artistaMbid: mbid,
                album: disco.titulo,
                albumMbid: disco.id,
                edicaoMbid: '',
              }),
            ]
          : []
      }),
    [maisOuvidas.data, deEstudio, nome, mbid],
  )

  return {
    discos,
    musicas,
    ouvidos: deEstudio.filter((d) => registro?.get(d.id)?.escutas.length)
      .length,
    discografia,
    falhou: artista !== undefined && discografia.isError,
    /** Os discos ainda não chegaram. */
    carregando: discografia.isLoading,
    carregandoMusicas: discografia.isLoading || maisOuvidas.isLoading,
  }
}
