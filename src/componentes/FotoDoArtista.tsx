import { useState } from 'react'
import { enderecoDaFoto } from './busca/resultados'
import { Esqueleto } from './Esqueleto'
import { Imagem } from './Imagem'
import { Iniciais } from './Iniciais'

interface Props {
  nome: string
  /** O arquivo da foto no Commons, como o Wikidata e o índice o dão. */
  foto?: string
  /** Largura em que a foto é pedida: o dobro da que ocupa na tela. */
  largura?: number
  /** Nome acessível; sem ele, a foto é decorativa (o nome já está ao lado). */
  rotulo?: string
  redondo?: boolean
  /** Ainda não se sabe a foto: o degradê no lugar dela. */
  carregando?: boolean
  /** Tamanho e posição. */
  className?: string
}

/** A foto do artista ou, sem ela ou quando não carrega, as iniciais. */
export function FotoDoArtista({
  nome,
  foto,
  largura,
  rotulo,
  redondo = true,
  carregando = false,
  className = '',
}: Props) {
  // O arquivo que falhou, não um sim ou não: outra foto merece nova tentativa.
  const [falhou, setFalhou] = useState<string>()
  const canto = redondo ? 'rounded-full' : 'rounded-[2px]'
  if (carregando) return <Esqueleto className={`${canto} ${className}`} />
  if (!foto || falhou === foto)
    return (
      <Iniciais
        texto={nome}
        rotulo={rotulo && nome}
        redondo={redondo}
        className={className}
      />
    )
  return (
    <Imagem
      src={enderecoDaFoto(foto, largura)}
      alt={rotulo ?? ''}
      loading="lazy"
      decoding="async"
      onError={() => setFalhou(foto)}
      className={`flex-none bg-superficie-elevada object-cover ${canto} ${className}`}
    />
  )
}
