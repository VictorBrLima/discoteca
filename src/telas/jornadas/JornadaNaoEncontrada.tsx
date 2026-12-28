import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { useJornadasAcima } from '../acima'

export function JornadaNaoEncontrada() {
  return (
    <NaoEncontrado
      titulo="Jornada não encontrada"
      texto="Ela pode ter sido apagada, ou o endereço está incompleto."
      volta={useJornadasAcima()}
    />
  )
}
