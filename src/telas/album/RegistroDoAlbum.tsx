import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../../componentes/RegistrarEscuta'
import { useRegistrarDaTela } from '../../componentes/registroDeEscuta'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useAdiantarDiscos } from '../../componentes/useAdiantarDiscos'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useRegistro } from '../../dados/contextoBanco'
import { useCriticaRevelada } from '../../dados/opiniao'
import { EscutaECritica, ID_DA_ABA_CRITICA } from './EscutaECritica'
import { Faixas } from './Faixas'
import { InformacoesDoDisco } from './InformacoesDoDisco'
import { JornadaLateral } from './JornadaLateral'
import { ProximoDaJornada } from './ProximoDaJornada'
import { SobreODisco } from './SobreODisco'
import { Historico } from './SuaEscuta'

/**
 * Abaixo da faixa: a jornada lateral, o que o usuário guarda do disco e as
 * faixas.
 */
export function RegistroDoAlbum({
  retrato,
  data,
  jornada,
  aberta,
  setAberta,
}: {
  retrato: RetratoDeAlbum
  /** O primeiro lançamento do álbum, que escolhe a edição original. */
  data?: string | null
  /** undefined enquanto se lê; null sem jornada. */
  jornada: JornadaLida | null | undefined
  /** O diálogo de escuta, que a situação da faixa também abre. */
  aberta: EscutaAberta | undefined
  setAberta: (escuta: EscutaAberta | undefined) => void
}) {
  const { albumId, titulo, artistaId } = retrato
  const doUsuario = useRegistroDosDiscos([albumId])?.get(albumId)
  const jaOuviu = (doUsuario?.escutas.length ?? 0) > 0
  const revelada = useCriticaRevelada(albumId)
  const liberada = jaOuviu || revelada
  const registro = useRegistro()
  const [, mudarParametros] = useSearchParams()
  const acabouDeOuvir = useRef(false)
  const conteudo = useRef<HTMLDivElement>(null)

  const [mostrarProximo, setMostrarProximo] = useState(false)

  const abrirCritica = useCallback(() => {
    mudarParametros(
      (atuais) => {
        atuais.set('aba', 'critica')
        return atuais
      },
      { replace: true },
    )
    document.getElementById(ID_DA_ABA_CRITICA)?.focus()
  }, [mudarParametros])

  // Fora da jornada, a primeira escuta salva abre a crítica (história 52): com
  // o diálogo já fechado e a escuta já lida do banco, sem passar pelo cadeado.
  useEffect(() => {
    if (aberta || !jaOuviu || !acabouDeOuvir.current) return
    acabouDeOuvir.current = false
    abrirCritica()
  }, [aberta, jaOuviu, abrirCritica])

  // Os próximos da jornada abrem na hora (decisão 0055).
  const { proximo, seguinte } = jornada ?? {}
  useAdiantarDiscos(
    [proximo, seguinte].flatMap((d) => (d && d.id !== albumId ? [d] : [])),
  )

  const registrar = () =>
    setAberta({
      modo: jaOuviu ? 'reescuta' : 'registrar',
      retrato,
    })
  useRegistrarDaTela(
    registrar,
    jornada !== undefined && doUsuario !== undefined,
  )

  // Sem as duas leituras, a coluna entraria depois e empurraria o resto.
  if (jornada === undefined || !doUsuario) return null

  const disco = { id: albumId, titulo, data, artistaId }

  return (
    <div
      className={`conteudo ${jornada ? 'grid grid-cols-[280px_minmax(0,1fr)] items-start gap-x-12 max-[1000px]:grid-cols-[minmax(0,1fr)]' : ''}`}
    >
      {jornada && (
        <JornadaLateral
          jornada={jornada}
          albumId={albumId}
          aoPular={() =>
            conteudo.current
              ?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')
              ?.focus()
          }
        />
      )}
      <div ref={conteudo} className="min-w-0 pt-8 max-[760px]:pt-6">
        {/* Monta quando o diálogo da primeira escuta fecha; os seguintes não o
            desmontam, para o foco voltar a quem os abriu. */}
        {mostrarProximo &&
          jornada &&
          jaOuviu &&
          aberta?.modo !== 'registrar' && (
            <ProximoDaJornada
              jornada={jornada}
              titulo={titulo}
              aoVerCritica={abrirCritica}
            />
          )}
        {/* As faixas ocupam as duas linhas da direita; a segunda linha estica,
            para o histórico ficar logo abaixo de Sua escuta. */}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(320px,400px)] grid-rows-[auto_1fr] items-start gap-x-10 gap-y-8 max-[1180px]:grid-cols-[minmax(0,1fr)] max-[1180px]:grid-rows-none max-[1180px]:gap-y-12">
          <EscutaECritica
            nota={{
              albumId,
              titulo,
              nota: doUsuario.nota,
              aoSalvar: (nota) => registro.darNota(retrato, nota),
            }}
            escutas={doUsuario.escutas}
            ouvindo={doUsuario.situacao === 'ouvindo'}
            liberada={liberada}
            disco={disco}
            retrato={retrato}
            aoRegistrar={registrar}
          />
          <Faixas disco={{ id: albumId, data }} retrato={retrato} />
          <Historico
            escutas={doUsuario.escutas}
            suaNota={doUsuario.nota}
            dialogoAberto={aberta !== undefined}
            aoEditar={(escuta) =>
              setAberta({ modo: 'editar', retrato, escuta })
            }
          />
        </div>
        {liberada && <SobreODisco disco={disco} />}
        <InformacoesDoDisco
          disco={{ id: albumId, titulo, artista: retrato.artista, data }}
        />
      </div>
      {aberta && (
        <RegistrarEscuta
          // O retrato de agora: o diálogo pode ter aberto antes de o disco
          // chegar do MusicBrainz.
          aberto={{ ...aberta, retrato }}
          aoRegistrar={() => {
            if (aberta.modo !== 'registrar') return
            // Num disco da jornada, a vez é do próximo disco (decisão 0051).
            if (jornada?.contados.some((d) => d.id === albumId))
              setMostrarProximo(true)
            else acabouDeOuvir.current = true
          }}
          aoFechar={() => setAberta(undefined)}
        />
      )}
    </div>
  )
}
