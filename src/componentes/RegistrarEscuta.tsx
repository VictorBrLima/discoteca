// O diálogo de escuta ligado ao registro, com os avisos e o Desfazer
// (decisão 0019). A tabela da Discografia e a aba Jornada o abrem.

import { useState } from 'react'
import type { Escuta, RetratoDeAlbum } from '../dados/banco'
import { useRegistroDosDiscos } from '../dados/consultasDoRegistro'
import { useRegistro } from '../dados/contextoBanco'
import type { EscutaSalva } from '../dados/registro'
import { hojeLocal, textoDaNota } from '../dominio/registro'
import { useAvisar } from './avisos'
import { DialogoDeEscuta, type ModoDoDialogo } from './DialogoDeEscuta'

/** O diálogo aberto: o disco e, na edição, a escuta. */
export interface EscutaAberta {
  modo: ModoDoDialogo
  retrato: RetratoDeAlbum
  escuta?: Escuta
}

export function RegistrarEscuta({
  aberto: { modo, retrato, escuta },
  aoRegistrar,
  aoFechar,
}: {
  aberto: EscutaAberta
  /** A escuta nova foi salva; vem antes do aoFechar. */
  aoRegistrar?: () => void
  aoFechar: () => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  // O dia de hoje fica fixo enquanto o diálogo está aberto.
  const [hoje] = useState(() => hojeLocal(new Date()))
  const { titulo } = retrato
  // Uma reescuta tem sempre o dia (decisão 0051). A lista vem da mais recente
  // para a primeira.
  const escutas = useRegistroDosDiscos([retrato.albumId])?.get(
    retrato.albumId,
  )?.escutas
  const podeSemDia = escuta
    ? !escuta.data || escutas?.at(-1)?.id === escuta.id
    : modo === 'registrar'
  /** O aviso da escuta salva: diz também se Sua nota mudou junto. */
  function avisarSalva(
    id: string,
    feito: string,
    { desfazer, suaNota }: EscutaSalva,
  ) {
    const mudou = suaNota !== undefined
    avisar({
      texto: mudou
        ? `${feito} Sua nota agora é ${textoDaNota(suaNota)}.`
        : feito,
      desfazer,
      muda: [`escuta:${id}`, ...(mudou ? [`nota:${retrato.albumId}`] : [])],
    })
  }
  return (
    <DialogoDeEscuta
      modo={modo}
      retrato={retrato}
      inicial={escuta}
      podeSemDia={podeSemDia}
      hoje={hoje}
      aoSalvar={async (dados) => {
        if (escuta) {
          avisarSalva(
            escuta.id,
            `Escuta de ${titulo} atualizada.`,
            await registro.editarEscuta(escuta.id, dados),
          )
          return
        }
        const salva = await registro.registrarEscuta(retrato, dados)
        avisarSalva(
          salva.escuta.id,
          modo === 'reescuta'
            ? `Reescuta de ${titulo} registrada.`
            : `Escuta de ${titulo} registrada.`,
          salva,
        )
        aoRegistrar?.()
      }}
      aoExcluir={
        escuta &&
        (async () => {
          const desfazer = await registro.apagarEscuta(escuta.id)
          avisar({
            texto: `Escuta de ${titulo} apagada.`,
            desfazer,
            muda: [`escuta:${escuta.id}`],
          })
        })
      }
      aoFechar={aoFechar}
    />
  )
}
