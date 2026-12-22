import { Link } from 'react-router'
import { Sulcos } from '../componentes/Sulcos'
import type { JornadaLida } from '../dados/consultasDaJornada'
import { enderecoDaAba } from './artista/abas'
import { nomeDoModo, textoDoProgresso } from './artista/textosDaJornada'
import { BuscarUmArtista } from './BuscarUmArtista'

/**
 * As jornadas sem próximo disco (decisão 0021): uma lista abaixo dos cards de
 * "Continue sua jornada" ou, sem nenhuma em andamento, a tela toda.
 */
export function JornadasCompletas({
  jornadas,
  telaToda = false,
}: {
  jornadas: readonly JornadaLida[]
  telaToda?: boolean
}) {
  const titulo =
    jornadas.length === 1 ? 'Jornada completa' : 'Jornadas completas'
  const lista = (
    <ul className="grid grid-cols-3 gap-x-6 max-[1180px]:grid-cols-2 max-[760px]:grid-cols-1">
      {jornadas.map((jornada) => (
        <li
          key={jornada.artistaId}
          className="flex min-w-0 items-center gap-4 border-b border-linha py-3"
        >
          <Sulcos discos={jornada.estados} tamanho={48} className="flex-none" />
          <div className="min-w-0">
            <Link
              to={enderecoDaAba(jornada.artistaId, 'jornada')}
              className="inline-flex min-h-6 items-center font-semibold break-words no-underline hover:underline"
            >
              {jornada.nome}
            </Link>
            <p className="text-sm text-tinta-suave tabular-nums">
              {nomeDoModo(jornada.modo)} · {textoDoProgresso(jornada)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )

  if (telaToda)
    return (
      <section aria-labelledby="inicio-titulo">
        <h1
          id="inicio-titulo"
          tabIndex={-1}
          className="tipo-display-compacto outline-none"
        >
          {titulo}
        </h1>
        <p className="mt-4 text-tinta-suave">
          Escolha o próximo artista para começar outra.
        </p>
        <BuscarUmArtista className="mt-6 mb-8" />
        {lista}
      </section>
    )
  return (
    <section aria-labelledby="completas-titulo" className="mt-14">
      <h2 id="completas-titulo" className="mb-3 tipo-headline">
        {titulo}
      </h2>
      {lista}
    </section>
  )
}
