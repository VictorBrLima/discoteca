import { Imagem } from './Imagem'
import { Iniciais } from './Iniciais'
import { useCapa } from './useCapa'

interface Props {
  titulo: string
  /** O release group: a capa vem do disco original, no Cover Art Archive. */
  releaseGroup: string
  /**
   * Nome acessível. Sem ele, a capa é decorativa: serve quando o título do
   * disco já está escrito ao lado, dentro do mesmo link.
   */
  rotulo?: string
  /** A imagem de 500px, para a capa que passa de 125px na tela. */
  grande?: boolean
  /** Tamanho; a capa é sempre quadrada. */
  className?: string
}

/**
 * Capa do disco (DESIGN.md, Capa): a do Cover Art Archive ou, se não houver,
 * a capa gerada com as iniciais (história 25). O endereço direto, quando o
 * servidor da Discoteca o conhece, poupa segundos (decisão 0077).
 */
export function Capa({
  titulo,
  releaseGroup,
  rotulo,
  grande = false,
  className = '',
}: Props) {
  const { enderecos, aoFalhar } = useCapa(releaseGroup)
  if (enderecos === null)
    return (
      <Iniciais
        texto={titulo}
        rotulo={rotulo}
        redondo={false}
        className={`aspect-square ${className}`}
      />
    )
  if (enderecos === undefined)
    return (
      <span
        {...(rotulo
          ? { role: 'img', 'aria-label': rotulo }
          : { 'aria-hidden': true })}
        className={`esqueleto block aspect-square flex-none rounded-[2px] ${className}`}
      />
    )
  return (
    <Imagem
      src={enderecos(grande ? 500 : 250)}
      alt={rotulo ?? ''}
      // A grande é a imagem principal da página, logo no alto.
      loading={grande ? 'eager' : 'lazy'}
      fetchPriority={grande ? 'high' : undefined}
      decoding="async"
      onError={aoFalhar}
      // A pequena, que a tela de antes já baixou, fica atrás até a grande vir;
      // sem ela, o degradê.
      style={
        grande
          ? {
              backgroundImage: `url("${enderecos(250)}"), var(--degrade, none)`,
              backgroundSize: 'cover, 250% 100%',
            }
          : undefined
      }
      className={`aspect-square flex-none rounded-[2px] bg-superficie-elevada object-cover ${className}`}
    />
  )
}
