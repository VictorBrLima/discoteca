// Ouvindo agora (histórias 64 a 67, decisão 0029), em #/ouvindo/<id>: o disco
// que está tocando, para deixar aberto durante a escuta. Abrir a tela não
// muda a situação nem registra nada; só "Registrar escuta", com a confirmação.

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ErroApi, naoExisteNaFonte } from '../../api'
import type { AlbumMB } from '../../api/musicbrainz'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import {
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  LINK,
} from '../../componentes/estilos'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { NotaDeAgora } from '../../componentes/NotaDeAgora'
import { Escutar } from '../../componentes/Escutar'
import { IconeRegistrar } from '../../componentes/icones'
import { useRegistrarDaTela } from '../../componentes/registroDeEscuta'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { SANGRA, SOME_NO_PE } from '../../componentes/pontaAPonta'
import { useCelular } from '../../componentes/useCelular'
import { Voltar } from '../../componentes/Voltar'
import { useCorrecoesDoDisco } from '../../conta/useCorrecoes'
import { comDataDaComunidade } from '../../dominio/completarArtista'
import { useRegistro } from '../../dados/contextoBanco'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Faixas } from '../album/Faixas'
import { retratoDoAlbum } from '../album/retratoDoAlbum'
import { useTelaAcesa } from './useTelaAcesa'

export function Ouvindo() {
  const { id = '' } = useParams()
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['album', id],
    queryFn: ({ signal }) => musicbrainz.album(id, { signal }),
  })
  const { data } = useCorrecoesDoDisco(id)
  const lido = consulta.data?.dado
  const album = lido && comDataDaComunidade(lido, data)
  const naoExiste = naoExisteNaFonte(consulta.error)
  useTituloDaPagina(
    naoExiste ? 'Álbum não encontrado' : album && `Ouvindo ${album.title}`,
  )

  if (naoExiste)
    return (
      <NaoEncontrado
        titulo="Álbum não encontrado"
        texto="A Discoteca não tem um álbum neste endereço."
      />
    )
  if (consulta.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )
  if (!album)
    return <EscolhendoODisco texto="Carregando o disco…" className="py-16" />
  return <Disco key={id} id={id} album={album} />
}

function Disco({ id, album }: { id: string; album: AlbumMB }) {
  const retrato = retratoDoAlbum(id, album)
  const disco = {
    id,
    titulo: album.title,
    data: album['first-release-date'],
  }
  const [parametros] = useSearchParams()
  const pedida = parametros.get('edicao')
  const doUsuario = useRegistroDosDiscos([id])?.get(id)
  const [aberta, setAberta] = useState<EscutaAberta>()
  const registro = useRegistro()
  const celular = useCelular()
  const acesa = useTelaAcesa()
  const jaOuviu = !!doUsuario && doUsuario.escutas.length > 0
  const registrar = () =>
    setAberta({ modo: jaOuviu ? 'reescuta' : 'registrar', retrato })
  useRegistrarDaTela(registrar, doUsuario !== undefined)

  return (
    <div className="tela-fixa:flex tela-fixa:h-full tela-fixa:flex-col tela-fixa:items-start">
      {/* No celular, por cima da capa, com as cores da faixa cobalto. */}
      <div className="max-w-full max-[760px]:relative max-[760px]:z-10 max-[760px]:-mt-4 max-[760px]:[--contorno:#dde2f7] max-[760px]:[--superficie:#24379a] max-[760px]:[--tinta:#f2efe8]">
        <Voltar
          sobreACapa
          acima={{
            para: `/album/${id}${pedida ? `?edicao=${pedida}` : ''}`,
            nome: album.title,
          }}
        />
      </div>
      {/* Com a tela fixa, a linha das faixas ocupa a altura que sobra, e só
          elas rolam (decisão 0048). */}
      <div className="mt-6 tela-fixa:mt-4 tela-fixa:min-h-0 tela-fixa:flex-1 tela-fixa:w-full tela-fixa:grid-rows-[minmax(0,auto)_auto] tela-fixa:content-start tela-fixa:gap-y-0 grid grid-cols-[minmax(0,360px)_minmax(0,1fr)] items-start gap-x-16 gap-y-8 max-[1000px]:grid-cols-[minmax(0,260px)_minmax(0,1fr)] max-[1000px]:gap-x-10 max-[760px]:-mt-14 max-[760px]:grid-cols-[minmax(0,1fr)]">
        <div className="sticky top-24 tela-fixa:static tela-fixa:row-span-2 tela-fixa:-m-1 tela-fixa:flex tela-fixa:max-h-full tela-fixa:flex-col tela-fixa:overflow-y-auto tela-fixa:p-1 tela-fixa:pb-4 max-[760px]:static max-[760px]:grid max-[760px]:grid-cols-[minmax(0,1fr)_auto] max-[760px]:items-center max-[760px]:gap-x-3">
          {/* Numa janela baixa é a capa que encolhe: Sua nota fica à vista. */}
          <div
            className={`max-[760px]:col-span-full ${SANGRA} ${SOME_NO_PE} tela-fixa:min-h-[120px] tela-fixa:shrink tela-fixa:basis-[360px] tela-fixa:[container-type:size] tela-fixa:max-[1000px]:basis-[260px]`}
          >
            <Capa
              titulo={album.title}
              releaseGroup={id}
              rotulo={`Capa de ${album.title}`}
              grande
              larga
              className="w-full max-[760px]:aspect-auto max-[760px]:h-[min(53vw,25svh)] max-[760px]:rounded-none tela-fixa:w-[min(100cqw,100cqh)]"
            />
          </div>
          <div className="mt-5 min-w-0 max-[760px]:mt-0">
            <h1
              tabIndex={-1}
              className="tipo-headline leading-none! break-words outline-none"
            >
              {album.title}
            </h1>
            <p className="mt-2 break-words text-tinta-suave">
              {retrato.artista}
            </p>
          </div>
          <div className="mt-5 grid gap-3 max-[760px]:contents">
            {/* No celular, o amarelo é do Registrar escuta (decisão 0094). */}
            <Escutar
              disco={disco}
              pedida={pedida}
              secundario={celular}
              curto={celular}
            />
            {acesa && (
              <p className="text-sm text-tinta-suave max-[760px]:hidden">
                A tela fica acesa enquanto esta página estiver aberta.
              </p>
            )}
          </div>
          {doUsuario && (
            <div className="mt-5 max-[760px]:col-span-full">
              <NotaDeAgora
                cabecalho="h2"
                entrada={{
                  albumId: id,
                  titulo: album.title,
                  nota: doUsuario.nota,
                  aoSalvar: (nota) => registro.darNota(retrato, nota),
                }}
              />
            </div>
          )}
        </div>
        <Faixas disco={disco} retrato={retrato} grande />
        {/* À mão, no pé da tela, enquanto as faixas rolam. */}
        <div className="sticky bottom-(--barra) col-start-2 -mt-8 tela-fixa:mt-0 tela-fixa:border-t-0 max-w-[40rem] border-t border-linha bg-fundo py-3 flex items-center gap-5 max-[760px]:col-start-1 max-[760px]:-mx-4 max-[760px]:max-w-none max-[760px]:px-4">
          {/* Só quando já dá para usar: o banco diz se é reescuta. */}
          {doUsuario && (
            <button
              type="button"
              onClick={registrar}
              className={`${celular ? BOTAO_PRIMARIO : BOTAO_SECUNDARIO} justify-center max-[760px]:min-h-12 max-[760px]:flex-1`}
            >
              <IconeRegistrar className="size-[22px] min-[760px]:hidden" />
              {jaOuviu ? 'Registrar reescuta' : 'Registrar escuta'}
            </button>
          )}
          {/* A crítica abre depois da escuta (0027); a tela fica onde está. */}
          {jaOuviu && (
            <Link
              to={`/album/${id}?aba=critica`}
              className={`${LINK} inline-flex min-h-11 items-center font-semibold`}
            >
              Ver a crítica
            </Link>
          )}
        </div>
      </div>
      {aberta && (
        <RegistrarEscuta
          aberto={aberta}
          aoFechar={() => setAberta(undefined)}
        />
      )}
    </div>
  )
}
