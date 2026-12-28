import { FotoDaPessoa } from '../../componentes/FotoDaPessoa'
import { fotoPermitida, type Perfil } from '../../conta/comunidade'

/** A foto de uma pessoa da comunidade; decorativa: o nome vem ao lado. */
export function Avatar({
  perfil,
  className,
}: {
  perfil: Pick<Perfil, 'arroba' | 'nome' | 'foto'>
  className?: string
}) {
  return (
    <FotoDaPessoa
      nome={perfil.nome ?? perfil.arroba}
      foto={fotoPermitida(perfil.foto) ?? undefined}
      className={className}
    />
  )
}
