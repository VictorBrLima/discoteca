// Pôr músicas numa lista sem sair dela (decisão 0090): pela busca, pelas
// favoritas ou pelas faixas de um disco da Biblioteca.

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErroApi } from '../../../api'
import { useFontesDaBusca } from '../../../componentes/busca/fontes'
import type { ResultadoDeMusica } from '../../../componentes/busca/resultados'
import { useBusca } from '../../../componentes/busca/useBusca'
import { Chip } from '../../../componentes/Chip'
import { BOTAO_FANTASMA } from '../../../componentes/estilos'
import { IconeSeta } from '../../../componentes/icones'
import { useEdicaoDoAlbum } from '../../../componentes/useEdicaoDoAlbum'
import type { ItemDeLista, Lista, RetratoDeAlbum } from '../../../dados/banco'
import { useBiblioteca } from '../../../dados/consultasDaBiblioteca'
import { useFavoritas } from '../../../dados/consultasDasListas'
import { useRegistro } from '../../../dados/contextoBanco'
import {
  RecusaDoRegistro,
  type FaixaParaGuardar,
} from '../../../dados/registro'
import {
  acharFaixa,
  discosPorArtista,
  faixasParaGuardar,
  faixasPorArtista,
  itensDaMusica,
} from '../../../dominio/colecoes'
import { mesmaFaixa } from '../../../dominio/favoritas'
import { faixasDaEdicao } from '../../../dominio/faixas'
import { retratoDoAlbum } from '../../album/retratoDoAlbum'
import {
  CampoDeBusca,
  LinhaDeAdicionar,
  LinhaQueAbre,
  Resultados,
} from './partes'
import { textoDoErro } from './textoDoErro'

export function AdicionarMusicas({
  lista,
  itens,
}: {
  lista: Lista
  /** Os desta lista. */
  itens: readonly ItemDeLista[]
}) {
  const registro = useRegistro()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')

  /** Tira os itens ou, sem nenhum, põe a faixa. */
  async function alternar(
    guardados: readonly ItemDeLista[],
    faixa: () => FaixaParaGuardar | Promise<FaixaParaGuardar>,
  ) {
    try {
      if (guardados.length > 0)
        await registro.tirarDaLista(guardados.map((i) => i.id))
      else await registro.porNaLista(lista.id, await faixa())
      setErro('')
    } catch (falha) {
      setErro(textoDoErro(falha))
    }
  }
  const partes = { itens, erro, alternar }

  return (
    <>
      <CampoDeBusca
        rotulo="Buscar uma música ou um disco"
        texto={texto}
        aoMudar={(novo) => {
          setTexto(novo)
          setErro('')
        }}
      />
      {texto.trim() ? (
        <DaBusca texto={texto} {...partes} />
      ) : (
        <Sugestoes {...partes} />
      )}
    </>
  )
}

interface Partes {
  itens: readonly ItemDeLista[]
  erro: string
  alternar: (
    guardados: readonly ItemDeLista[],
    faixa: () => FaixaParaGuardar | Promise<FaixaParaGuardar>,
  ) => Promise<void>
}

function LinhasDeFaixas({
  faixas,
  itens,
  alternar,
}: Pick<Partes, 'itens' | 'alternar'> & {
  faixas: readonly FaixaParaGuardar[]
}) {
  return faixas.map((faixa) => {
    const { titulo, album } = faixa.retrato
    const guardados = itens.filter((i) => mesmaFaixa(i, faixa))
    return (
      <LinhaDeAdicionar
        key={`${faixa.albumId}-${faixa.retrato.posicao}`}
        titulo={titulo}
        meta={`${album.artista} · ${album.titulo}`}
        albumId={album.albumId}
        disco={album.titulo}
        nela={guardados.length > 0}
        aoAlternar={() => alternar(guardados, () => faixa)}
      />
    )
  })
}

function DaBusca({ texto, itens, erro, alternar }: Partes & { texto: string }) {
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const busca = useBusca(texto, 'musicas', true)
  const musicas = busca.resultados.filter((r) => r.aba === 'musicas')

  /** O resultado não traz a posição nem a data do disco: elas vêm da edição. */
  async function completar(musica: ResultadoDeMusica) {
    const [edicao, album] = await Promise.all([
      consultas.fetchQuery({
        queryKey: ['faixas', musica.edicaoMbid],
        queryFn: () => musicbrainz.faixas(musica.edicaoMbid),
        staleTime: Infinity,
      }),
      consultas.fetchQuery({
        queryKey: ['album', musica.albumMbid],
        queryFn: () => musicbrainz.album(musica.albumMbid),
        staleTime: Infinity,
      }),
    ])
    const achada = acharFaixa(
      { gravacaoId: musica.mbid, titulo: musica.nome },
      faixasParaGuardar(
        retratoDoAlbum(musica.albumMbid, album.dado),
        musica.edicaoMbid,
        faixasDaEdicao(edicao.dado),
      ),
    )
    if (!achada)
      throw new RecusaDoRegistro('A Discoteca não achou essa faixa no disco.')
    return achada
  }

  const status =
    erro ||
    (busca.buscandoRemotos
      ? 'Buscando…'
      : musicas.length > 0
        ? ''
        : busca.erroRemoto
          ? 'A Discoteca não conseguiu buscar agora.'
          : 'Nenhuma música com esse nome.')
  const falhou =
    !busca.buscandoRemotos && musicas.length === 0 && busca.erroRemoto !== null
  return (
    <Resultados
      rotulo="Músicas encontradas"
      status={status}
      tentarDeNovo={falhou ? busca.tentarDeNovo : undefined}
    >
      {musicas.map((musica) => {
        const guardados = itensDaMusica(itens, {
          gravacaoId: musica.mbid,
          chave: musica.chave,
        })
        return (
          <LinhaDeAdicionar
            key={musica.mbid}
            titulo={musica.nome}
            meta={musica.meta}
            albumId={musica.albumMbid}
            disco={musica.nome}
            nela={guardados.length > 0}
            aoAlternar={() => alternar(guardados, () => completar(musica))}
          />
        )
      })}
    </Resultados>
  )
}

function Sugestoes({ itens, erro, alternar }: Partes) {
  const favoritas = useFavoritas()
  const biblioteca = useBiblioteca()
  const [escolhida, setEscolhida] = useState<'favoritas' | 'discos'>()
  const [disco, setDisco] = useState<RetratoDeAlbum>()
  if (!favoritas || !biblioteca) return null
  // Sem favoritas, abre nos discos.
  const fonte = escolhida ?? (favoritas.length > 0 ? 'favoritas' : 'discos')

  if (disco)
    return (
      <>
        <button
          type="button"
          onClick={() => setDisco(undefined)}
          className={`mt-2 flex-none self-start ${BOTAO_FANTASMA}`}
        >
          <IconeSeta className="size-[18px]" />
          Seus discos
        </button>
        <FaixasDoDisco
          disco={disco}
          itens={itens}
          erro={erro}
          alternar={alternar}
        />
      </>
    )

  const discos = discosPorArtista(biblioteca.discos.map((d) => d.retrato))
  return (
    <>
      <div
        role="group"
        aria-label="Sugestões"
        className="mt-3 flex flex-none flex-wrap gap-2"
      >
        <Chip
          nome="Suas favoritas"
          marcado={fonte === 'favoritas'}
          aoTocar={() => setEscolhida('favoritas')}
        />
        <Chip
          nome="Dos seus discos"
          marcado={fonte === 'discos'}
          aoTocar={() => setEscolhida('discos')}
        />
      </div>
      {fonte === 'favoritas' ? (
        <Resultados
          rotulo="Suas favoritas"
          status={
            erro ||
            (favoritas.length === 0
              ? 'Você ainda não tem favoritas. Busque uma música pelo nome.'
              : '')
          }
        >
          <LinhasDeFaixas
            faixas={faixasPorArtista(favoritas).flatMap((g) => g.faixas)}
            itens={itens}
            alternar={alternar}
          />
        </Resultados>
      ) : (
        <Resultados
          rotulo="Seus discos"
          status={
            erro ||
            (discos.length === 0
              ? 'Sua Biblioteca ainda está vazia. Busque uma música pelo nome.'
              : '')
          }
        >
          {discos.map((d) => (
            <LinhaQueAbre
              key={d.albumId}
              titulo={d.titulo}
              meta={`${d.artista}${d.ano === null ? '' : ` · ${d.ano}`}`}
              albumId={d.albumId}
              disco={d.titulo}
              aoAbrir={() => setDisco(d)}
            >
              <IconeSeta className="mr-3 size-5 rotate-180 text-tinta-suave" />
            </LinhaQueAbre>
          ))}
        </Resultados>
      )}
    </>
  )
}

function FaixasDoDisco({
  disco,
  itens,
  erro,
  alternar,
}: Partes & { disco: RetratoDeAlbum }) {
  const { musicbrainz } = useFontesDaBusca()
  const edicoes = useEdicaoDoAlbum({ id: disco.albumId, data: disco.data })
  const exibida = edicoes.lido?.exibida
  const edicaoId = exibida?.edicao.id ?? ''
  const consulta = useQuery({
    queryKey: ['faixas', edicaoId],
    queryFn: ({ signal }) => musicbrainz.faixas(edicaoId, { signal }),
    enabled: edicaoId !== '',
    select: (r) => faixasParaGuardar(disco, edicaoId, faixasDaEdicao(r.dado)),
  })
  const falhou =
    edicoes.consulta.error instanceof ErroApi ||
    consulta.error instanceof ErroApi
  const status =
    erro ||
    (falhou
      ? 'A Discoteca não conseguiu as faixas agora. Tente de novo.'
      : exibida === null || consulta.data?.length === 0
        ? 'A Discoteca não tem as faixas deste disco.'
        : consulta.data
          ? ''
          : 'Carregando as faixas…')
  return (
    <Resultados rotulo={`Faixas de ${disco.titulo}`} status={status}>
      <LinhasDeFaixas
        faixas={consulta.data ?? []}
        itens={itens}
        alternar={alternar}
      />
    </Resultados>
  )
}
