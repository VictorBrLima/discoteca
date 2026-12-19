import { useId } from 'react'
import type { Modo } from '../../dominio/tipos'
import { contarDiscos, MODOS } from './textosDaJornada'

/** Os três modos da jornada (história 26), com o total de discos de cada um. */
export function EscolhaDoModo({
  legenda,
  modo,
  totais,
  aoEscolher,
}: {
  legenda: string
  modo: Modo
  /** Um modo sem nenhum disco não pode ser escolhido. */
  totais: Record<Modo, number>
  aoEscolher: (modo: Modo) => void
}) {
  const nome = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-tinta-suave">
        {legenda}
      </legend>
      <div className="divide-y divide-linha border-y border-linha">
        {MODOS.map((m) => (
          <label
            key={m.modo}
            className="flex min-h-14 cursor-pointer items-center gap-3 px-2 py-2.5 transition-colors hover:bg-superficie has-checked:bg-superficie has-disabled:cursor-default has-disabled:opacity-60"
          >
            <input
              type="radio"
              name={nome}
              value={m.modo}
              checked={m.modo === modo}
              disabled={totais[m.modo] === 0}
              onChange={() => aoEscolher(m.modo)}
              className="size-[18px] flex-none"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{m.nome}</span>{' '}
              <span className="block text-sm text-tinta-suave">
                {m.descricao}
              </span>
            </span>{' '}
            <span className="flex-none text-sm text-tinta-suave tabular-nums">
              {contarDiscos(totais[m.modo])}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
