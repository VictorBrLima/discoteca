// O diálogo de escuta ligado ao registro, com os avisos e o Desfazer
// (decisão 0019). A tabela da Discografia e a aba Jornada o abrem.

import { useEffect, useState } from 'react'
import { useExigirConta, useVisitante } from '../conta/useVisitante'
import type { Escuta, RetratoDeAlbum } from '../dados/banco'
import {
  useRegistroDosDiscos,
  type RegistroDoDisco,
} from '../dados/consultasDoRegistro'
import { useRegistro } from '../dados/contextoBanco'
import type { EscutaSalva } from '../dados/registro'
import { hojeLocal, temUmaNotaSo, textoDaNota } from '../dominio/registro'
import { useAvisar } from './avisos'
import { DialogoDeEscuta, type ModoDoDialogo } from './DialogoDeEscuta'
import { useRegistroDeEscuta, type Rascunho } from './registroDeEscuta'

/** O diálogo aberto: o disco e, na edição, a escuta. */
export interface EscutaAberta {
  modo: ModoDoDialogo
  retrato: RetratoDeAlbum
  escuta?: Escuta
  /** O que já estava escrito, quando a pessoa só trocou o disco. */
  rascunho?: Rascunho
}

interface Props {
  aberto: EscutaAberta
  /** A escuta nova foi salva; vem antes do aoFechar. */
  aoRegistrar?: () => void
  aoFechar: () => void
}

/** Sem conta, pede a conta antes de a pessoa escrever a resenha. */
export function RegistrarEscuta(props: Props) {
  return useVisitante() ? (
    <PedirConta retrato={props.aberto.retrato} aoFechar={props.aoFechar} />
  ) : (
    <ComORegistro {...props} />
  )
}

/** O diálogo abre com a nota que o disco já tem: espera o banco dizer qual. */
function ComORegistro(props: Props) {
  const { albumId } = props.aberto.retrato
  const doDisco = useRegistroDosDiscos([albumId])?.get(albumId)
  return doDisco ? <DialogoLigado {...props} doDisco={doDisco} /> : null
}

function PedirConta({
  retrato,
  aoFechar,
}: Pick<Props, 'aoFechar'> & { retrato: RetratoDeAlbum }) {
  const exigirConta = useExigirConta()
  useEffect(() => {
    exigirConta('registrar sua escuta', { tipo: 'escuta', retrato })
    aoFechar()
    // Só ao abrir: o aoFechar muda a cada render de quem o passa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}

function DialogoLigado({
  aberto,
  aoRegistrar,
  aoFechar,
  doDisco: { escutas, nota: suaNotaDeAgora },
}: Props & { doDisco: RegistroDoDisco }) {
  const { modo, retrato, escuta, rascunho } = aberto
  const registro = useRegistro()
  const avisar = useAvisar()
  const daBarra = useRegistroDeEscuta()
  // O dia de hoje fica fixo enquanto o diálogo está aberto.
  const [hoje] = useState(() => hojeLocal(new Date()))
  const { titulo } = retrato
  // Fica como era ao abrir: salvar a escuta muda o registro com o diálogo
  // ainda na tela.
  // Registrando uma reescuta, já são duas.
  const [umaNotaSo] = useState(() =>
    escuta ? temUmaNotaSo(escutas, suaNotaDeAgora) : escutas.length === 0,
  )
  const [inicial] = useState(() =>
    umaNotaSo ? { ...escuta, nota: suaNotaDeAgora } : escuta,
  )
  // Uma reescuta tem sempre o dia (decisão 0051). A lista vem da mais recente
  // para a primeira.
  const podeSemDia = escuta
    ? !escuta.data || escutas.at(-1)?.id === escuta.id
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
      inicial={inicial}
      rascunho={rascunho}
      umaNotaSo={umaNotaSo}
      podeSemDia={podeSemDia}
      hoje={hoje}
      aoSalvar={async (doDialogo) => {
        const dados = {
          ...doDialogo,
          // Só quando havia uma nota à vista, e a pessoa a tirou.
          ...(umaNotaSo &&
          inicial?.nota !== undefined &&
          doDialogo.nota === undefined
            ? { tiraSuaNota: true }
            : {}),
        }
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
      aoTrocarDeDisco={
        escuta || !daBarra
          ? undefined
          : (rascunho) =>
              daBarra.escolherDisco({ rascunho, anterior: aberto, aoRegistrar })
      }
      aoFechar={aoFechar}
    />
  )
}
