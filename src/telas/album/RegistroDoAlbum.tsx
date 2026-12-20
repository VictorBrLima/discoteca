import { useRef, useState } from 'react'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { useAcoesDoDisco } from '../../componentes/useAcoesDoDisco'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useJornada } from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useRegistro } from '../../dados/contextoBanco'
import { Faixas } from './Faixas'
import { JornadaLateral } from './JornadaLateral'
import { SituacaoDoAlbum } from './SituacaoDoAlbum'
import { SuaEscuta } from './SuaEscuta'

/**
 * Abaixo da faixa: a jornada lateral, o que o usuário guarda do disco e as
 * faixas.
 */
export function RegistroDoAlbum({
  retrato,
  data,
}: {
  retrato: RetratoDeAlbum
  /** O primeiro lançamento do álbum, que escolhe a edição original. */
  data?: string | null
}) {
  const { albumId, titulo, artistaId } = retrato
  const jornada = useJornada(artistaId)
  const doUsuario = useRegistroDosDiscos([albumId])?.get(albumId)
  const registro = useRegistro()
  const { guardarSituacao } = useAcoesDoDisco()
  const [aberta, setAberta] = useState<EscutaAberta>()
  const tituloDaSituacao = useRef<HTMLHeadingElement>(null)
  // Sem as duas leituras, a coluna entraria depois e empurraria o resto.
  if (jornada === undefined || !doUsuario) return null

  const registrar = () =>
    setAberta({
      modo: doUsuario.escutas.length > 0 ? 'reescuta' : 'registrar',
      retrato,
    })

  return (
    <div
      className={`conteudo ${jornada ? 'grid grid-cols-[280px_minmax(0,1fr)] items-start gap-x-12 max-[1000px]:grid-cols-[minmax(0,1fr)]' : ''}`}
    >
      {jornada && (
        <JornadaLateral
          jornada={jornada}
          albumId={albumId}
          aoPular={() => tituloDaSituacao.current?.focus()}
        />
      )}
      <div className="min-w-0 pt-8 max-[760px]:pt-6">
        <SituacaoDoAlbum
          situacao={doUsuario.situacao}
          aoGuardar={(situacao) => void guardarSituacao(retrato, situacao)}
          aoRegistrar={registrar}
          titulo={tituloDaSituacao}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(320px,400px)] items-start gap-x-10 gap-y-12 pt-8 max-[1180px]:grid-cols-[minmax(0,1fr)]">
          <SuaEscuta
            nota={{
              albumId,
              titulo,
              nota: doUsuario.nota,
              aoSalvar: (nota) => registro.darNota(retrato, nota),
            }}
            escutas={doUsuario.escutas}
            dialogoAberto={aberta !== undefined}
            aoRegistrar={registrar}
            aoEditar={(escuta) =>
              setAberta({ modo: 'editar', retrato, escuta })
            }
          />
          <Faixas disco={{ id: albumId, data }} retrato={retrato} />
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
