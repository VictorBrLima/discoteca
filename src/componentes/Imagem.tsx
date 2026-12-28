import { useState, type ComponentProps } from 'react'

/**
 * Uma imagem de fora (capa ou foto): até ela chegar, o degradê do esqueleto
 * passa pelo lugar dela (DESIGN.md, Carregamento; decisão 0055).
 */
export function Imagem({
  src,
  className = '',
  onLoad,
  ...resto
}: ComponentProps<'img'> & { src: string }) {
  // O endereço que chegou, não um sim ou não: outra imagem espera de novo.
  const [chegou, setChegou] = useState<string>()
  return (
    <img
      {...resto}
      src={src}
      onLoad={(evento) => {
        setChegou(src)
        onLoad?.(evento)
      }}
      className={`${chegou === src ? '' : 'esqueleto'} ${className}`}
    />
  )
}
