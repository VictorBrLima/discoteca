import { enderecoDaFoto } from './busca/resultados'
import { useCorte } from './enquadramento'
import { Esqueleto } from './Esqueleto'
import { Imagem } from './Imagem'

interface Props {
  /** O arquivo da foto no Commons. */
  foto: string
  /** Largura em que a foto é pedida: o dobro da que ocupa na tela. */
  largura?: number
  alt: string
  aoFalhar: () => void
  /** Tamanho, canto e sombra. O lugar é sempre quadrado. */
  className?: string
}

/** A maior largura que se pede ao Commons, mesmo num corte pequeno. */
const LARGURA_MAXIMA = 1280

/**
 * A foto do artista com o rosto no meio (decisão 0079). Sem o corte dela, vale
 * a parte de cima, onde o rosto costuma estar numa foto em pé.
 */
export function FotoEnquadrada({
  foto,
  largura = 88,
  alt,
  aoFalhar,
  className = '',
}: Props) {
  const corte = useCorte(foto)
  // Pedir a foto antes do corte a faria pular de lugar.
  if (corte === undefined)
    return <Esqueleto className={`flex-none ${className}`} />
  const ampliacao = corte ? 1000 / corte.lado : 1
  return (
    <span
      className={`relative block flex-none overflow-hidden bg-superficie-elevada ${className}`}
    >
      <Imagem
        src={enderecoDaFoto(
          foto,
          Math.min(Math.round(largura * ampliacao), LARGURA_MAXIMA),
        )}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={aoFalhar}
        className={
          corte
            ? 'absolute max-w-none'
            : 'size-full object-cover object-[50%_12%]'
        }
        style={
          corte
            ? {
                width: `${ampliacao * 100}%`,
                aspectRatio: `1000 / ${corte.altura}`,
                left: `${(-corte.esquerda / corte.lado) * 100}%`,
                top: `${(-corte.topo / corte.lado) * 100}%`,
              }
            : undefined
        }
      />
    </span>
  )
}
