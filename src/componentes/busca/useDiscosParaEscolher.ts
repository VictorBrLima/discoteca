// Os discos que respondem ao texto no Registrar escuta (decisão 0110): os de
// nome parecido e, quando o texto é o nome de um artista, os discos dele.

import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { ordenarPorData } from '../../dominio/datas'
import { filtrarPorTipos, TIPOS_PADRAO } from '../../dominio/discografia'
import { nomeIgual, prepararConsulta } from '../../dominio/busca'
import { artistaDoTexto, discosParaEscolher } from '../../dominio/relevancia'
import { useDiscografia } from '../../telas/artista/useDiscografia'
import { albumDaTrilha, DISCOS_DAS_TRILHAS } from './colecoes'
import { useFontesDaBusca } from './fontes'
import {
  albumDoIndice,
  type ResultadoDeAlbum,
  type ResultadoDeArtista,
} from './resultados'
import { useBusca, useTextoParado } from './useBusca'

/** Quantos discos vêm pelo nome; os do artista entram todos. */
const PELO_NOME = 8

const SEM_DISCOS: readonly ResultadoDeAlbum[] = []

export function useDiscosParaEscolher(texto: string) {
  const { indice } = useFontesDaBusca()
  const consulta = useMemo(() => prepararConsulta(texto), [texto])
  const albuns = useBusca(texto, 'albuns', true)
  const { semInternet } = albuns
  const porNome = useMemo(
    () =>
      albuns.resultados.filter(
        (r): r is ResultadoDeAlbum => r.aba === 'albuns',
      ),
    [albuns.resultados],
  )

  // O mais comum é escrever o disco: quem a Discoteca não conhece só se procura
  // fora depois da resposta dos discos, para não a atrasar na fila.
  const discoConhecido =
    consulta !== null &&
    porNome.some(
      (d) =>
        (d.posicao !== undefined || d.doUsuario) && nomeIgual(consulta, d.nome),
    )
  const artistas = useBusca(texto, 'artistas', true, {
    semFonte:
      albuns.buscandoRemotos || albuns.erroRemoto !== null || discoConhecido,
    soNomeIgual: true,
  })
  const achado = useMemo(
    () =>
      consulta && !semInternet
        ? artistaDoTexto(
            consulta,
            artistas.resultados.filter(
              (r): r is ResultadoDeArtista => r.aba === 'artistas',
            ),
          )
        : undefined,
    [consulta, semInternet, artistas.resultados],
  )
  const exato = achado?.exato ?? false
  const mbid = achado?.artista.mbid ?? ''
  const nome = achado?.artista.nome ?? ''

  // Só o nome inteiro, e depois da pausa: cada começo de nome pediria uma.
  const parado = useTextoParado(texto)
  const discografia = useDiscografia(mbid, exato && parado !== '')
  const completando = exato && discografia.isPending
  const { data: dadosDoIndice } = useQuery({
    queryKey: ['indice'],
    queryFn: () => indice.obter(),
    staleTime: Infinity,
  })
  const doArtista = useMemo(() => {
    if (!mbid) return SEM_DISCOS
    const completa = exato ? discografia.data?.discos : undefined
    if (completa)
      return filtrarPorTipos(completa, TIPOS_PADRAO).map((d) =>
        albumDoIndice({
          mbid: d.id,
          nome: d.titulo,
          nomeSemAcentos: '',
          artista: nome,
          artistaMbid: mbid,
          ano: d.ano,
        }),
      )
    // Até ela chegar, os que a Discoteca já conhece, também por lançamento. O
    // índice só tem o ano; a trilha, a data inteira.
    const conhecidos = new Map(
      (dadosDoIndice?.albuns ?? [])
        .filter((d) => d.artistaMbid === mbid)
        .map((d) => [
          d.mbid,
          {
            titulo: d.nome,
            data: d.ano ? String(d.ano) : null,
            disco: albumDoIndice(d),
          },
        ]),
    )
    for (const d of DISCOS_DAS_TRILHAS)
      if (d.artistaId === mbid)
        conhecidos.set(d.albumId, {
          titulo: d.titulo,
          data: d.data,
          disco: conhecidos.get(d.albumId)?.disco ?? albumDaTrilha(d),
        })
    return ordenarPorData([...conhecidos.values()]).map(({ disco }) => disco)
  }, [mbid, nome, exato, discografia.data, dadosDoIndice])

  const discos = useMemo(
    () =>
      consulta
        ? discosParaEscolher(consulta, porNome, doArtista, {
            exato,
            limite: PELO_NOME,
          })
        : SEM_DISCOS,
    [consulta, porNome, doArtista, exato],
  )

  const faltaram = exato && discografia.isError
  return {
    discos,
    /** De quem são os discos que ainda estão chegando, ou que não chegaram. */
    artista: exato ? nome : undefined,
    completando,
    faltaram,
    buscando: albuns.buscandoRemotos || artistas.buscandoRemotos || completando,
    falhou:
      albuns.erroRemoto !== null || artistas.erroRemoto !== null || faltaram,
    semInternet,
    /** Repete só o que falhou. */
    tentarDeNovo() {
      if (albuns.erroRemoto) albuns.tentarDeNovo()
      if (artistas.erroRemoto) artistas.tentarDeNovo()
      if (faltaram) void discografia.refetch()
    },
  }
}
