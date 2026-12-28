import { useQuery } from '@tanstack/react-query'
import { useContext, useState } from 'react'
import { capaDaLoja, ehDaLoja } from '../dominio/loja'
import { useFontesDaBusca } from './busca/fontes'
import { Imagem } from './Imagem'
import { Iniciais } from './Iniciais'
import { SeloAVista } from './seloAVista'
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
  /**
   * No celular, de ponta a ponta (decisão 0083): cortada em cima e embaixo, e
   * com a imagem de 1200px por cima, que uma tela densa precisa.
   */
  larga?: boolean
  /** Tamanho; a capa é sempre quadrada. */
  className?: string
}

/**
 * Capa do disco (DESIGN.md, Capa): a do Cover Art Archive ou, se não houver,
 * a capa gerada com as iniciais (história 25). O endereço direto, quando o
 * servidor da Discoteca o conhece, poupa segundos (decisão 0077).
 */
export function Capa(props: Props) {
  return ehDaLoja(props.releaseGroup) ? (
    <CapaDaApple {...props} />
  ) : (
    <CapaDoArquivo {...props} />
  )
}

function CapaDoArquivo(props: Props) {
  return <CapaComEndereco {...props} {...useCapa(props.releaseGroup)} />
}

/**
 * A Apple só deixa mostrar a capa perto do selo que leva a ela (decisão 0080):
 * onde ele não está, vale a capa gerada.
 */
function CapaDaApple(props: Props) {
  const { apple } = useFontesDaBusca()
  const comSelo = useContext(SeloAVista) && apple !== undefined
  const { data, isPending } = useQuery({
    queryKey: ['capa-da-apple', props.releaseGroup],
    queryFn: () => apple!.capa(props.releaseGroup),
    enabled: comSelo,
    // Sem ela, as iniciais: a falha não vira aviso.
    retry: false,
  })
  const [falhou, setFalhou] = useState<string>()
  return (
    <CapaComEndereco
      {...props}
      enderecos={
        comSelo && isPending
          ? undefined
          : data && falhou !== props.releaseGroup
            ? (lado) => capaDaLoja(data, lado)
            : null
      }
      aoFalhar={() => setFalhou(props.releaseGroup)}
    />
  )
}

function CapaComEndereco({
  titulo,
  rotulo,
  grande = false,
  larga = false,
  className = '',
  enderecos,
  aoFalhar,
}: Props & ReturnType<typeof useCapa>) {
  /** O endereço de 1200px que falhou: fica a de 500px. */
  const [semNitida, setSemNitida] = useState<string>()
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
  const imagem = (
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
  if (!larga) return imagem
  return (
    <span className="relative block">
      {imagem}
      {/* Só desce no celular: escondida, uma imagem lazy não é pedida. */}
      {semNitida !== enderecos(1200) && (
        <img
          src={enderecos(1200)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setSemNitida(enderecos(1200))}
          className="absolute inset-0 hidden size-full object-cover max-[760px]:block"
        />
      )}
    </span>
  )
}
