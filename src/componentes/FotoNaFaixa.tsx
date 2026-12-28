import { useState } from 'react'
import { enderecoDaFoto } from './busca/resultados'
import { useCorte } from './enquadramento'
import { Esqueleto } from './Esqueleto'
import { FotoComoLP } from './FotoComoLP'
import { Imagem } from './Imagem'
import { posicaoNaFaixa } from './posicaoNaFaixa'
import { SOME_NO_PE } from './pontaAPonta'

/** Uma altura só: a página não pula quando a foto chega. */
const ALTURA = 'h-[min(max(228px,40vw),60svh)]'
/** A largura sobre a altura: a mesma conta de `ALTURA`. */
function proporcaoDaFaixa(): number {
  const { innerWidth: largura, innerHeight: altura } = window
  return largura / Math.min(Math.max(228, largura * 0.4), altura * 0.6)
}

/**
 * A foto do artista de ponta a ponta, no celular (decisão 0094), com o rosto
 * no meio (decisão 0081). Sem foto, as iniciais no LP.
 */
export function FotoNaFaixa({
  nome,
  foto,
  carregando,
  className = '',
}: {
  nome: string
  foto?: string
  carregando: boolean
  className?: string
}) {
  const [falhou, setFalhou] = useState(false)
  if (carregando)
    return <Esqueleto className={`rounded-none ${ALTURA} ${className}`} />
  if (!foto || falhou)
    return (
      <div className={`grid place-items-center ${ALTURA} ${className}`}>
        <div className="w-40">
          <FotoComoLP nome={nome} largura={160} />
        </div>
      </div>
    )
  return (
    <div className={`overflow-hidden ${ALTURA} ${SOME_NO_PE} ${className}`}>
      <Enquadrada foto={foto} nome={nome} aoFalhar={() => setFalhou(true)} />
    </div>
  )
}

function Enquadrada({
  foto,
  nome,
  aoFalhar,
}: {
  foto: string
  nome: string
  aoFalhar: () => void
}) {
  const corte = useCorte(foto)
  const proporcao = proporcaoDaFaixa()
  // Pedir a foto antes do corte a faria pular de lugar.
  if (corte === undefined)
    return <Esqueleto className="size-full rounded-none" />
  return (
    <Imagem
      // Uma foto deitada passa da largura da tela: precisa de mais.
      src={enderecoDaFoto(
        foto,
        corte && corte.altura < 1000 / proporcao ? 1280 : 960,
      )}
      alt={`Foto de ${nome}`}
      fetchPriority="high"
      decoding="async"
      onError={aoFalhar}
      className="size-full object-cover"
      style={{
        objectPosition: corte ? posicaoNaFaixa(corte, proporcao) : '50% 20%',
      }}
    />
  )
}
