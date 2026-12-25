// Ouvindo agora (histórias 64 a 67, decisão 0029), em #/ouvindo/<id>: o disco
// que está tocando, para deixar aberto durante a escuta. Abrir a tela não
// muda a situação nem registra nada; só "Registrar escuta", com a confirmação.

import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import type { AlbumMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { OuvirNoSpotify } from '../../componentes/OuvirNoSpotify'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { Voltar } from '../../componentes/Voltar'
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
  const album = consulta.data?.dado
  const naoExiste =
    consulta.error instanceof ErroApi && consulta.error.status === 404
  useTituloDaPagina(
    naoExiste ? 'Álbum não encontrado' : album && `Ouvindo ${album.title}`,
  )

  if (naoExiste)
    return (
      <NaoEncontrado
        titulo="Álbum não encontrado"
        texto="O MusicBrainz não conhece este endereço de álbum."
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
    return (
      <p role="status" className="text-tinta-suave">
        Carregando o disco…
      </p>
    )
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
  const registrou = useRef<EscutaAberta['modo']>(undefined)
  const navegar = useNavigate()
  const acesa = useTelaAcesa()

  function fechar() {
    setAberta(undefined)
    if (!registrou.current) return
    // Registrada, a escuta acabou: a primeira segue para a crítica. Substitui
    // o endereço, para o Voltar não trazer de volta um disco já terminado.
    const aba = registrou.current === 'registrar' ? '?aba=critica' : ''
    void navegar(`/album/${id}${aba}`, { replace: true })
  }

  return (
    <>
      <Voltar
        acima={{
          para: `/album/${id}${pedida ? `?edicao=${pedida}` : ''}`,
          nome: album.title,
        }}
      />
      <div className="mt-6 grid grid-cols-[minmax(0,360px)_minmax(0,1fr)] items-start gap-x-16 gap-y-8 max-[1000px]:grid-cols-[minmax(0,260px)_minmax(0,1fr)] max-[1000px]:gap-x-10 max-[760px]:mt-4 max-[760px]:grid-cols-[minmax(0,1fr)]">
        <div className="sticky top-24 max-[760px]:static max-[760px]:grid max-[760px]:grid-cols-[112px_minmax(0,1fr)] max-[760px]:items-center max-[760px]:gap-x-4">
          <Capa
            titulo={album.title}
            releaseGroup={id}
            rotulo={`Capa de ${album.title}`}
            grande
            className="w-full"
          />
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
          <div className="mt-5 grid gap-3 max-[760px]:col-span-full">
            <OuvirNoSpotify disco={disco} noAlbum={{ pedida }} />
            {acesa && (
              <p className="text-sm text-tinta-suave max-[760px]:hidden">
                A tela fica acesa enquanto esta página estiver aberta.
              </p>
            )}
          </div>
        </div>
        <Faixas disco={disco} retrato={retrato} grande />
        {/* À mão, no pé da tela, enquanto as faixas rolam. */}
        <div className="sticky bottom-0 col-start-2 -mt-8 max-w-[40rem] border-t border-linha bg-fundo py-3 max-[760px]:col-start-1 max-[760px]:-mx-4 max-[760px]:max-w-none max-[760px]:px-4">
          {/* Só quando já dá para usar: o banco diz se é reescuta. */}
          {doUsuario && (
            <button
              type="button"
              onClick={() =>
                setAberta({
                  modo: doUsuario.escutas.length > 0 ? 'reescuta' : 'registrar',
                  retrato,
                })
              }
              className={`${BOTAO_SECUNDARIO} justify-center max-[760px]:w-full`}
            >
              {doUsuario.escutas.length > 0
                ? 'Registrar reescuta'
                : 'Registrar escuta'}
            </button>
          )}
        </div>
      </div>
      {aberta && (
        <RegistrarEscuta
          aberto={aberta}
          aoRegistrar={() => {
            registrou.current = aberta.modo
          }}
          aoFechar={fechar}
        />
      )}
    </>
  )
}
