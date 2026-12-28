import { iniciais, matiz } from '../dominio/capa'

interface Props {
  texto: string
  /** Nome acessível; sem ele, a imagem é decorativa (o nome já está ao lado). */
  rotulo?: string
  redondo: boolean
  /** Só a primeira letra, no meio: a foto de uma pessoa. */
  umaLetra?: boolean
  /** Tamanho e posição; as iniciais crescem com a largura (34% dela). */
  className?: string
}

/**
 * Capa gerada (DESIGN.md, Capa; história 25): iniciais sobre um gradiente
 * cuja cor sai do texto, escuro o bastante para o papel ter 4,5:1 em qualquer
 * matiz. Serve à capa de disco e à foto de artista que faltam.
 */
export function Iniciais({
  texto,
  rotulo,
  redondo,
  umaLetra = false,
  className = '',
}: Props) {
  const h = matiz(texto)
  return (
    <span
      {...(rotulo
        ? { role: 'img', 'aria-label': rotulo }
        : { 'aria-hidden': true })}
      style={{
        background: `linear-gradient(145deg, hsl(${h} 45% 20%), hsl(${h + 50} 50% 28%))`,
        containerType: 'inline-size',
      }}
      className={`flex flex-none overflow-hidden text-papel ${
        redondo ? 'rounded-full' : 'rounded-[2px]'
      } ${className}`}
    >
      <span
        className={`flex size-full font-cartaz leading-none font-extrabold ${
          umaLetra
            ? 'items-center justify-center [font-size:58cqi]'
            : `p-[9%] [font-size:34cqi] ${redondo ? 'items-end justify-center pb-[27%]' : 'items-end'}`
        }`}
      >
        {umaLetra ? [...iniciais(texto)][0] : iniciais(texto)}
      </span>
    </span>
  )
}
