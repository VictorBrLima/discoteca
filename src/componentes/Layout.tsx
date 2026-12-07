import { Link, Outlet } from 'react-router'
import { useAmbiente } from '../contextoAmbiente'

// Layout provisório: o definitivo vem do DESIGN.md (issue #6), antes da F1-5.
export function Layout() {
  const { faixaQA } = useAmbiente()

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900">
      {faixaQA && (
        <p className="bg-amber-400 px-4 py-1 text-center text-sm font-semibold text-stone-900">
          QA: ambiente de testes. Os dados daqui não se misturam com os reais.
        </p>
      )}
      <header className="border-b border-stone-200">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <Link to="/" className="text-lg font-bold tracking-tight">
            Discoteca
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
