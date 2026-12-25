// Publicar uma resenha ou uma lista, uma a uma (Fase 9, docs/fase-9.md):
// tudo começa privado. A primeira publicação pede o @. Sem conta (os testes e
// o Dev sem servidor), o botão não aparece.

import { useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_FANTASMA } from '../../componentes/estilos'
import { ErroDaComunidade, type TipoDaPublicacao } from '../../conta/comunidade'
import { DialogoDoPerfil } from './DialogoDoPerfil'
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
  const [pedindoPerfil, setPedindoPerfil] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  if (!acoes || minhas === undefined || perfil === undefined) return null

  const publicada = minhas.some(
    (p) => p.tipo === tipo && p.origemId === origemId,
  )

  if (soTirar && !publicada) return null

  async function executar(publicar: boolean) {
    setOcupado(true)
    try {
      if (publicar) {
        await acoes!.publicar(tipo, origemId)
        avisar({ texto: 'Publicada na comunidade.' })
      } else {
        await acoes!.tirar(tipo, origemId)
        avisar({ texto: 'Tirada da comunidade.' })
      }
    } catch (erro) {
      avisar({
        texto:
          erro instanceof ErroDaComunidade && erro.motivo === 'retirada'
            ? `Esta publicação saiu do ar por uma denúncia: ${erro.message}`
            : 'Não deu para mudar a publicação. Tente de novo.',
      })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={ocupado}
        aria-pressed={publicada}
        aria-label={`Publicar ${sobre} na comunidade`}
        onClick={() => {
          if (publicada) void executar(false)
          else if (!perfil) setPedindoPerfil(true)
          else void executar(true)
        }}
        className={`${BOTAO_FANTASMA} disabled:opacity-60 ${publicada ? 'text-tinta' : ''} ${className}`}
      >
        {publicada ? 'Na comunidade' : 'Publicar'}
      </button>
      {pedindoPerfil && (
        <DialogoDoPerfil
          criar={acoes.criarPerfil}
          aoCriar={() => void executar(true)}
          aoFechar={() => setPedindoPerfil(false)}
        />
      )}
    </>
  )
}
