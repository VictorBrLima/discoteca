// Uma publicação aberta (Fase 9, docs/fase-9.md, #/comunidade/:id): a lista
// com as faixas ou os discos, cada um levando ao álbum, ou a resenha com o
// disco.

import { useParams } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Vazio } from '../../componentes/Vazio'
import { Voltar } from '../../componentes/Voltar'
import { tamanhoDaLista } from '../../dominio/colecoes'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { LinhaDaColecao } from '../musicas/LinhaDaColecao'
import { LinhaDoDisco } from '../musicas/LinhaDoDisco'
import { CartaoDaPublicacao } from './CartaoDaPublicacao'
import { useAcoesDaComunidade, usePublicacao } from './useComunidade'

const COMUNIDADE = { para: '/comunidade', nome: 'Comunidade' }

export function Publicada() {
  const { id = '' } = useParams()
  const consulta = usePublicacao(id)
  const { data, isPending, isError } = consulta
  const acoes = useAcoesDaComunidade()
  useTituloDaPagina(
    data
      ? data.tipo === 'lista'
        ? data.nome
        : `Resenha de ${data.retrato.titulo}`
      : data === null
        ? 'Publicação não encontrada'
        : undefined,
  )

  if (!acoes)
    return (
      <Vazio
        titulo="A comunidade precisa da conta"
        texto="Entre com a sua conta para ver o que as pessoas publicam."
      />
    )
  if (isPending)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (isError) return <NaoCarregou oQue="a publicação" consultas={[consulta]} />
  if (!data)
    return (
      <NaoEncontrado
        titulo="Publicação não encontrada"
        texto="Ela pode ter saído da comunidade, ou o endereço está incompleto."
        volta={COMUNIDADE}
      />
    )

  return (
    <section aria-labelledby="publicada-titulo" className="max-w-[48rem]">
      <Voltar acima={COMUNIDADE} />
      <h1
        id="publicada-titulo"
        tabIndex={-1}
        className="mt-6 tipo-display leading-none! break-words outline-none"
      >
        {data.tipo === 'lista'
          ? data.nome
          : `Resenha de ${data.retrato.titulo}`}
      </h1>
      {data.tipo === 'lista' && (
        <p className="mt-3 text-tinta-suave">{tamanhoDaLista(data)}</p>
      )}
      <div className="mt-6">
        <CartaoDaPublicacao publicacao={data} />
      </div>
      {data.tipo === 'lista' && data.discos && data.discos.length > 0 && (
        <ol aria-label="Discos da lista" className="mt-4 border-y border-linha">
          {data.discos.map((disco, i) => (
            <LinhaDoDisco
              key={disco.albumId}
              disco={disco}
              lugar={i + 1}
              ranking={data.ranking}
            />
          ))}
        </ol>
      )}
      {data.tipo === 'lista' && data.itens.length > 0 && (
        <ol aria-label="Faixas da lista" className="mt-4 border-y border-linha">
          {data.itens.map((item, i) => (
            <LinhaDaColecao
              key={item.gravacaoId}
              faixa={item}
              comArtista
              lugar={data.ranking && i + 1}
              ranking={data.ranking}
            >
              {null}
            </LinhaDaColecao>
          ))}
        </ol>
      )}
    </section>
  )
}
