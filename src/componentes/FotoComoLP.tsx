import { useState } from 'react'
import { enderecoDaFoto } from './busca/resultados'
import { Iniciais } from './Iniciais'

interface Props {
  nome: string
  /** O arquivo da foto no Commons; sem ele, as iniciais ocupam o selo. */
  foto?: string
  /** Largura do maior tamanho em que o LP aparece, para pedir a foto certa. */
  largura: number
}

/**
 * A foto do artista em forma de disco (DESIGN.md, Foto do artista como LP):
 * sulcos em volta, a foto como selo e o furo no centro, em cobalto, porque o
 * LP mora na faixa do cabeçalho.
 */
export function FotoComoLP({ nome, foto, largura }: Props) {
  const [falhou, setFalhou] = useState(false)

  return (
    <div
      className="relative aspect-square w-full rounded-full p-[14%] shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)]"
      style={{
        background:
          'repeating-radial-gradient(circle at center, #100e0b 0 1.5px, #29241d 1.5px 2.6px)',
      }}
    >
      {foto && !falhou ? (
        <img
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
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 aspect-square w-[6%] -translate-1/2 rounded-full bg-cobalto shadow-[inset_0_0_0_1px_rgb(0_0_0/0.5)]"
      />
    </div>
  )
}
