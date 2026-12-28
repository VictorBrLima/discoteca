// Pôr discos numa lista sem sair dela (decisões 0065 e 0090): os da
// Biblioteca ou, pela busca, qualquer um.

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useFontesDaBusca } from '../../../componentes/busca/fontes'
import { useBusca } from '../../../componentes/busca/useBusca'
import type { RetratoDeAlbum } from '../../../dados/banco'
import { useBiblioteca } from '../../../dados/consultasDaBiblioteca'
import { useRegistro } from '../../../dados/contextoBanco'
import { discosPorArtista, type ListaDeDiscos } from '../../../dominio/colecoes'
import { normalizar } from '../../../dominio/texto'
import { retratoDoAlbum } from '../../album/retratoDoAlbum'
import { CampoDeBusca, LinhaDeAdicionar, Resultados } from './partes'
import { textoDoErro } from './textoDoErro'

export function AdicionarDiscos({ lista }: { lista: ListaDeDiscos }) {
  const registro = useRegistro()
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const biblioteca = useBiblioteca()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const busca = useBusca(texto, 'albuns', texto.trim() !== '')

  const nela = new Set(lista.discos.map((d) => d.albumId))
  const procurado = normalizar(texto.trim())
  const daBiblioteca = discosPorArtista(
    (biblioteca?.discos ?? []).map((d) => d.retrato),
  ).filter(
    (d) =>
      !procurado || normalizar(`${d.titulo} ${d.artista}`).includes(procurado),
  )
  const ids = new Set(daBiblioteca.map((d) => d.albumId))
  const deFora = busca.resultados.filter(
    (r) => r.aba === 'albuns' && !ids.has(r.mbid),
  )

  async function alternar(
    albumId: string,
    retrato: () => RetratoDeAlbum | Promise<RetratoDeAlbum>,
  ) {
    try {
      if (nela.has(albumId)) await registro.tirarDiscoDaLista(lista.id, albumId)
      else await registro.porDiscosNaLista(lista.id, [await retrato()])
      setErro('')
    } catch (falha) {
      setErro(textoDoErro(falha))
    }
  }

  async function completar(albumId: string) {
    const { dado } = await consultas.fetchQuery({
      queryKey: ['album', albumId],
      queryFn: () => musicbrainz.album(albumId),
      staleTime: Infinity,
    })
    return retratoDoAlbum(albumId, dado)
  }

  const semNada = daBiblioteca.length + deFora.length === 0
  const status =
    erro ||
    (!biblioteca
      ? ''
      : busca.buscandoRemotos
        ? 'Buscando…'
        : !semNada
          ? ''
          : !procurado
            ? 'Sua Biblioteca ainda está vazia. Busque um disco pelo nome.'
            : busca.erroRemoto
              ? 'A Discoteca não conseguiu buscar agora.'
              : 'Nenhum disco com esse nome.')
  const falhou =
    procurado !== '' &&
    semNada &&
    !busca.buscandoRemotos &&
    busca.erroRemoto !== null

  return (
    <>
      <CampoDeBusca
        rotulo="Buscar um disco"
        texto={texto}
        aoMudar={(novo) => {
          setTexto(novo)
          setErro('')
        }}
      />
      <Resultados
        rotulo={procurado ? 'Discos encontrados' : 'Da sua Biblioteca'}
        status={status || (procurado ? '' : 'Da sua Biblioteca')}
        tentarDeNovo={falhou ? busca.tentarDeNovo : undefined}
      >
        {daBiblioteca.map((d) => (
          <LinhaDeAdicionar
            key={d.albumId}
            titulo={d.titulo}
            meta={`${d.artista}${d.ano === null ? '' : ` · ${d.ano}`}`}
            albumId={d.albumId}
            disco={d.titulo}
            nela={nela.has(d.albumId)}
            aoAlternar={() => alternar(d.albumId, () => d)}
          />
        ))}
        {deFora.map((r) => (
          <LinhaDeAdicionar
            key={r.mbid}
            titulo={r.nome}
            meta={r.meta}
            albumId={r.mbid}
            disco={r.nome}
            nela={nela.has(r.mbid)}
            aoAlternar={() => alternar(r.mbid, () => completar(r.mbid))}
          />
        ))}
      </Resultados>
    </>
  )
}
