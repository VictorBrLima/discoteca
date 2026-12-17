import { useState } from 'react'
import { enderecoDaCapa } from './busca/resultados'
import { Iniciais } from './Iniciais'

interface Props {
  titulo: string
  /** O release group: a capa vem do disco original, no Cover Art Archive. */
  releaseGroup: string
  /**
   * Nome acessível. Sem ele, a capa é decorativa: serve quando o título do
   * disco já está escrito ao lado, dentro do mesmo link.
   */
  rotulo?: string
  /** Tamanho; a capa é sempre quadrada. */
  className?: string
}

/**
 * Capa do disco (DESIGN.md, Capa): a do Cover Art Archive ou, se não houver,
 * a capa gerada com as iniciais (história 25).
 */
export function Capa({ titulo, releaseGroup, rotulo, className = '' }: Props) {
  const [falhou, setFalhou] = useState(false)
  if (falhou)
    return (
      <Iniciais
        texto={titulo}
        rotulo={rotulo}
        redondo={false}
        className={`aspect-square ${className}`}
      />
    )
  return (
    <img
      src={enderecoDaCapa(releaseGroup)}
      alt={rotulo ?? ''}
      loading="lazy"
      decoding="async"
      onError={() => setFalhou(true)}
      className={`aspect-square flex-none rounded-[2px] bg-superficie-elevada object-cover ${className}`}
    />
  )
}
