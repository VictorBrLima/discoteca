// Publicar uma resenha ou uma lista, uma a uma (Fase 9, docs/fase-9.md):
// tudo começa privado, e a pessoa escolhe quem vê (decisão 0065). A primeira publicação pede o @. Sem conta (os testes e
// o Dev sem servidor), o botão não aparece.

import { useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import {
  ErroDaComunidade,
  type QuemVe as Publico,
  type TipoDaPublicacao,
} from '../../conta/comunidade'
import { DialogoDoPerfil } from './DialogoDoPerfil'
import { QuemVe } from './QuemVe'
import {
  useAcoesDaComunidade,
  useMeuPerfil,
  useMinhasPublicacoes,
} from './useComunidade'

export function BotaoPublicar({
  tipo,
  origemId,
  sobre,
  soTirar = false,
  className = '',
}: {
  tipo: TipoDaPublicacao
  origemId: string
  /** Para o nome acessível: "a escuta de 3 dez", "a lista Viagem". */
  sobre: string
  /** Não oferece publicar, só tirar o que já está lá. */
  soTirar?: boolean
  className?: string
}) {
  const acoes = useAcoesDaComunidade()
  const { data: perfil } = useMeuPerfil()
  const { data: minhas } = useMinhasPublicacoes()
  const avisar = useAvisar()
  const [pedindoPerfil, setPedindoPerfil] = useState<Publico>()
  const [ocupado, setOcupado] = useState(false)
  if (!acoes || minhas === undefined || perfil === undefined) return null

  const quemVe = minhas.find(
    (p) => p.tipo === tipo && p.origemId === origemId,
  )?.quemVe

  if (soTirar && !quemVe) return null

  async function escolher(novo: Publico | undefined) {
    setOcupado(true)
    try {
      if (novo) await acoes!.publicar(tipo, origemId, novo)
      else await acoes!.tirar(tipo, origemId)
      avisar({
        texto:
          novo === 'todos'
            ? 'Publicada na comunidade.'
            : novo
              ? 'Publicada só para quem você segue.'
              : 'Tirada da comunidade.',
      })
    } catch (erro) {
      avisar({ texto: textoDoErro(erro) })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <QuemVe
        sobre={sobre}
        valor={quemVe}
        ocupado={ocupado}
        soTirar={soTirar}
        aoEscolher={(novo) => {
          if (novo && !perfil) setPedindoPerfil(novo)
          else void escolher(novo)
        }}
        className={className}
      />
      {pedindoPerfil && (
        <DialogoDoPerfil
          criar={acoes.criarPerfil}
          aoCriar={() => void escolher(pedindoPerfil)}
          aoFechar={() => setPedindoPerfil(undefined)}
        />
      )}
    </>
  )
}

function textoDoErro(erro: unknown): string {
  const motivo = erro instanceof ErroDaComunidade ? erro.motivo : 'outro'
  if (motivo === 'retirada')
    return `Esta publicação saiu do ar por uma denúncia: ${(erro as Error).message}`
  if (motivo === 'servidor-antigo')
    return 'A Discoteca ainda não consegue mostrar só para quem você segue. Nada mudou.'
  return 'Não deu para mudar a publicação. Tente de novo.'
}
