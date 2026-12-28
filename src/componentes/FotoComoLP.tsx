import { useState } from 'react'
import { enderecoDaFoto } from './busca/resultados'
import { Esqueleto } from './Esqueleto'
import { Imagem } from './Imagem'
import { Iniciais } from './Iniciais'

interface Props {
  nome: string
  /** O arquivo da foto no Commons; sem ele, as iniciais ocupam o selo. */
  foto?: string
  /** Largura do maior tamanho em que o LP aparece, para pedir a foto certa. */
  largura: number
  /** Ainda não se sabe a foto: o degradê no lugar dela. */
  carregando?: boolean
}

/**
 * A foto do artista em forma de disco (DESIGN.md, Foto do artista como LP):
 * os sulcos só na borda e a foto no resto, sem furo, que cairia no rosto
 * (decisão 0046).
 */
export function FotoComoLP({ nome, foto, largura, carregando }: Props) {
  const [falhou, setFalhou] = useState(false)

  return (
    <div
      className="relative aspect-square w-full rounded-full p-[6%] shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)]"
      style={{
        background:
          'repeating-radial-gradient(circle at center, #100e0b 0 1.5px, #29241d 1.5px 2.6px)',
      }}
    >
      {carregando ? (
        <Esqueleto className="size-full rounded-full" />
      ) : foto && !falhou ? (
        <Imagem
          src={enderecoDaFoto(foto, largura * 2)}
          alt={`Foto de ${nome}`}
          onError={() => setFalhou(true)}
          className="size-full rounded-full bg-superficie-elevada object-cover shadow-[0_0_0_2px_#100e0b]"
        />
      ) : (
        <Iniciais
          texto={nome}
          redondo
          className="size-full shadow-[0_0_0_2px_#100e0b]"
        />
      )}
    </div>
  )
}
