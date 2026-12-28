import type { EuNasCorrecoes } from '../../conta/correcoes'
import { useComentariosDenunciados } from '../comunidade/useConversa'
import { useJornadasDenunciadas } from '../jornadas/useJornadasPublicas'

/**
 * As denúncias que esperam pela pessoa dona: as das publicações, que vêm com
 * o lugar dela nas correções, as dos comentários e as das jornadas.
 */
export function useQuantasDenuncias(eu: EuNasCorrecoes | undefined): number {
  const comentarios = useComentariosDenunciados(eu?.papel === 'dono')
  const jornadas = useJornadasDenunciadas(eu?.papel === 'dono')
  return (
    (eu?.denuncias ?? 0) +
    (comentarios.data?.length ?? 0) +
    (jornadas.data?.length ?? 0)
  )
}
