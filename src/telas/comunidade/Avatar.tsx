import { Iniciais } from '../../componentes/Iniciais'
import { fotoPermitida, type Perfil } from '../../conta/comunidade'

/** A foto da pessoa, redonda; sem foto, as iniciais. Decorativa: o nome vem ao lado. */
export function Avatar({
  perfil,
  className = 'size-10',
}: {
  perfil: Pick<Perfil, 'arroba' | 'nome' | 'foto'>
  className?: string
}) {
  const foto = fotoPermitida(perfil.foto)
  if (foto)
    return (
      <img
        src={foto}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        className={`flex-none rounded-full bg-superficie object-cover ${className}`}
      />
    )
  return (
    <Iniciais
      texto={perfil.nome ?? perfil.arroba}
      redondo
      className={`flex-none ${className}`}
    />
  )
}
