import { Link } from 'react-router'
import { contar } from '../../dominio/numeros'
import { useAvisosNovos } from './useComunidade'

/** Quantos avisos chegaram, com o link para eles; nada quando não há. */
export function AvisosNovos({ className = '' }: { className?: string }) {
  const novos = useAvisosNovos()
  if (novos === 0) return null
  return (
    <Link
      to="/comunidade?aba=avisos"
      className={`relative rounded-full bg-primario px-2 text-sm font-semibold text-primario-tinta tabular-nums no-underline after:absolute after:-inset-3 hover:bg-primario-hover ${className}`}
    >
      {contar(novos, 'aviso novo', 'avisos novos')}
    </Link>
  )
}
