// O estudo completo do disco (histórias 56 e 61 a 63, decisão 0028), em
// #/album/<id>/estudo: o artigo da Wikipedia em texto puro, por partes.
// Segue a mesma trava da crítica.

import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { ErroApi } from '../../api'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { Artigo, type SecaoDoArtigo } from '../../componentes/Artigo'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useCriticaRevelada } from '../../dados/opiniao'
import type { ParteDoEstudo } from '../../dominio/estudo'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { CriticaTrancada } from './Critica'
import { useEstudo } from './useEstudo'

const ID_DO_TITULO = 'estudo-titulo'
const focarTitulo = () =>
  document.getElementById(ID_DO_TITULO)?.focus({ preventScroll: true })

export function Estudo() {
  const { id = '' } = useParams()
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['album', id],
    queryFn: ({ signal }) => musicbrainz.album(id, { signal }),
  })
  const titulo = consulta.data?.dado.title
  const revelada = useCriticaRevelada(id)
  const escutas = useRegistroDosDiscos([id])?.get(id)?.escutas
  const lido = revelada !== undefined && escutas !== undefined
  const liberado = lido && (revelada || escutas.length > 0)
  const naoExiste =
    consulta.error instanceof ErroApi && consulta.error.status === 404
  useTituloDaPagina(
    naoExiste ? 'Álbum não encontrado' : titulo && `Estudo de ${titulo}`,
  )

  if (naoExiste)
    return (
      <NaoEncontrado
        titulo="Álbum não encontrado"
        texto="O MusicBrainz não conhece este endereço de álbum."
      />
    )
  return (
    <>
      <Voltar acima={titulo ? { para: `/album/${id}`, nome: titulo } : null} />
      <h1
        id={ID_DO_TITULO}
        tabIndex={-1}
        className="mt-6 mb-8 tipo-display leading-none! break-words outline-none"
      >
        {titulo ? `Sobre ${titulo}` : 'Carregando…'}
      </h1>
      {consulta.error instanceof ErroApi && (
        <AvisoErro
          erro={consulta.error}
          temDado={false}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      )}
      {titulo && liberado && <Conteudo id={id} titulo={titulo} />}
      {titulo && lido && !liberado && (
        <div className="max-w-[40rem]">
          <CriticaTrancada
            albumId={id}
            titulo={titulo}
            nivel="h2"
            // O botão some com o bloco: o foco volta ao título.
            aoRevelar={focarTitulo}
          />
        </div>
      )}
    </>
  )
}

function Conteudo({ id, titulo }: { id: string; titulo: string }) {
  const consulta = useEstudo({ id, titulo })
  if (consulta.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  if (consulta.data === undefined)
    return <EscolhendoODisco texto="Buscando o estudo…" className="py-8" />
  if (consulta.data === null)
    return (
      <p className="text-tinta-suave">
        A Wikipedia ainda não tem um artigo sobre este disco.
      </p>
    )
  const { idioma, titulo: artigo, estudo } = consulta.data
  return (
    <Artigo
      idioma={idioma}
      titulo={artigo}
      introducao={estudo.introducao}
      secoes={estudo.partes.flatMap(secoesDaParte)}
      nivel={2}
      aoVoltar={focarTitulo}
    />
  )
}

/**
 * A parte vira a seção principal, e as do artigo descem um nível. Com uma
 * seção só, o texto dela fica direto na parte, sem repetir o título; em
 * "Mais", o título do artigo é que diz do que se trata.
 */
function secoesDaParte({ id, nome, secoes }: ParteDoEstudo): SecaoDoArtigo[] {
  const sozinha =
    id !== 'mais' && secoes.filter((s) => s.nivel <= 2).length === 1
  const [primeira, ...outras] = secoes
  return [
    {
      titulo: nome,
      nivel: 2,
      paragrafos: sozinha ? primeira.paragrafos : [],
      doApp: true,
    },
    ...(sozinha ? outras : secoes).map((secao) => ({
      ...secao,
      nivel: secao.nivel + 1,
    })),
  ]
}
