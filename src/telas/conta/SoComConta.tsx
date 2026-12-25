import { Outlet } from 'react-router'
import { useVisitante } from '../../conta/useVisitante'
import { Entrar } from './Entrar'

/** As telas pessoais e a Comunidade: sem conta, o Entrar no lugar delas. */
export function SoComConta() {
  const visitante = useVisitante()
  return visitante ? <Entrar servico={visitante.servico} /> : <Outlet />
}
