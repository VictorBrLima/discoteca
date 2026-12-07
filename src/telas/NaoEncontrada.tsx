import { Link } from 'react-router'

export function NaoEncontrada() {
  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-bold tracking-tight">
        Página não encontrada
      </h1>
      <p className="text-stone-600">
        Este endereço não existe ou mudou de lugar.
      </p>
      <Link to="/" className="inline-block font-medium underline">
        Voltar ao Início
      </Link>
    </section>
  )
}
