import { Link } from 'react-router'
import { LINK } from '../componentes/estilos'
import type { Escuta } from '../dados/banco'
import { comData } from '../dominio/registro'

/**
 * No Diário e em Seus números: diz por que os discos que o usuário já conhecia
 * não estão ali (decisão 0051). Sem nenhum, nada aparece.
 */
export function SemData({ escutas }: { escutas: readonly Escuta[] }) {
  const comDia = new Set(comData(escutas).map((e) => e.albumId))
  const quantas = new Set(
    escutas.map((e) => e.albumId).filter((id) => !comDia.has(id)),
  ).size
  if (quantas === 0) return null
  return (
    <p className="mt-4 text-sm text-tinta-suave">
      {quantas === 1
        ? '1 disco que você já conhecia fica de fora, porque não tem data.'
        : `${quantas} discos que você já conhecia ficam de fora, porque não têm data.`}{' '}
      <Link to="/biblioteca?situacao=ouvido" className={LINK}>
        Ver na Biblioteca
      </Link>
    </p>
  )
}
