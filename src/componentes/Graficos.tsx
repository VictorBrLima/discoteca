// Gráficos de uma série (Fase 3, skill de visualização): barras finas de até
// 24px, ponta arredondada de 4px e base reta, linha de base de 1px, rótulo só
// no maior valor e a dica ao passar o mouse. A tabela equivalente fica em
// "Ver como tabela": a dica enriquece, nunca é o único caminho.

import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LINK } from './estilos'

export interface Dado {
  chave: string
  /** O nome completo, na dica e na tabela: "março de 2026". */
  rotulo: string
  /** O nome sob a coluna: "mar". Sem ele, vale o rótulo. */
  rotuloCurto?: string
  valor: number
  /** O texto do valor: "3 discos". */
  valorEmTexto: string
  /** A página do item, com o link na tabela. */
  para?: string
}

/** Colunas verticais: meses, anos, notas. */
export function Colunas({
  dados,
  altura = 160,
}: {
  dados: readonly Dado[]
  /** A altura da área das barras, em px, sem os rótulos. */
  altura?: number
}) {
  const maior = Math.max(0, ...dados.map((d) => d.valor))
  const indiceDoMaior = dados.findIndex((d) => d.valor === maior && maior > 0)
  return (
    <div aria-hidden="true" className="select-none">
      <div
        className="grid items-end gap-0.5 border-b border-linha"
        style={{
          gridTemplateColumns: `repeat(${dados.length}, minmax(0, 1fr))`,
          height: altura + 24,
        }}
      >
        {dados.map((d, i) => (
          <div
            key={d.chave}
            className="group relative flex h-full flex-col items-center justify-end"
          >
            {i === indiceDoMaior && (
              <span className="mb-1 text-sm font-semibold text-tinta tabular-nums">
                {d.valor.toLocaleString('pt-BR')}
              </span>
            )}
            <span
              className="block w-full max-w-6 rounded-t-[4px] bg-destaque transition-opacity group-hover:opacity-80"
              style={{
                height: maior === 0 ? 0 : (d.valor / maior) * altura,
              }}
            />
            <Dica
              dado={d}
              lado={
                i === 0
                  ? 'esquerda'
                  : i === dados.length - 1
                    ? 'direita'
                    : 'meio'
              }
            />
          </div>
        ))}
      </div>
      <div
        className="mt-1.5 grid gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${dados.length}, minmax(0, 1fr))`,
        }}
      >
        {dados.map((d) => (
          <span
            key={d.chave}
            className="truncate text-center text-xs text-tinta-suave"
          >
            {d.rotuloCurto ?? d.rotulo}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Barras horizontais: décadas, gêneros. O valor fica na ponta. */
export function Barras({ dados }: { dados: readonly Dado[] }) {
  const maior = Math.max(0, ...dados.map((d) => d.valor))
  return (
    <ul aria-hidden="true" className="flex flex-col gap-2">
      {dados.map((d) => (
        <li
          key={d.chave}
          className="group relative grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-3 max-[480px]:grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)]"
        >
          <span className="text-sm leading-snug font-semibold break-words first-letter:uppercase">
            {d.rotulo}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <span
              className="block h-4 max-h-6 rounded-r-[4px] bg-destaque transition-opacity group-hover:opacity-80"
              style={{
                width: `${maior === 0 ? 0 : Math.max(2, (d.valor / maior) * 85)}%`,
              }}
            />
            <span className="flex-none text-sm text-tinta-suave">
              {d.valor.toLocaleString('pt-BR')}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

const LADOS = {
  esquerda: 'left-0',
  meio: 'left-1/2 -translate-x-1/2',
  direita: 'right-0',
} as const

/** Nas colunas da ponta, a dica se alinha à borda, para não sair do cartão. */
function Dica({ dado, lado }: { dado: Dado; lado: keyof typeof LADOS }) {
  return (
    <span
      className={`pointer-events-none absolute bottom-full z-10 hidden rounded-md border border-linha bg-superficie-elevada px-2.5 py-1.5 text-left whitespace-nowrap shadow-dialogo group-hover:block ${LADOS[lado]}`}
    >
      <strong className="block text-sm tabular-nums">
        {dado.valorEmTexto}
      </strong>
      <span className="block text-xs text-tinta-suave">{dado.rotulo}</span>
    </span>
  )
}

/** O cartão de um gráfico: título, o gráfico, a tabela equivalente. */
export function CartaoDoGrafico({
  id,
  titulo,
  resumo,
  dados,
  colunaDoValor,
  children,
}: {
  id: string
  titulo: string
  /** Uma frase acima do gráfico: a média, o total, o que falta. */
  resumo?: ReactNode
  /** Sem dados, o gráfico e a tabela não aparecem. */
  dados?: readonly Dado[]
  /** O cabeçalho da coluna dos valores na tabela: "Discos". */
  colunaDoValor?: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col rounded-md border border-linha bg-superficie p-5 max-[480px]:p-4"
    >
      <h2 id={id} className="tipo-titulo">
        {titulo}
      </h2>
      {resumo && <p className="mt-1 text-tinta-suave">{resumo}</p>}
      <div className="mt-5">{children}</div>
      {dados && dados.length > 0 && colunaDoValor && (
        <details className="mt-4">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold">
            Ver como tabela
          </summary>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="border-b border-linha text-left text-tinta-suave">
                <th scope="col" className="py-1.5 font-semibold">
                  {titulo}
                </th>
                <th scope="col" className="py-1.5 text-right font-semibold">
                  {colunaDoValor}
                </th>
              </tr>
            </thead>
            <tbody>
              {dados.map((d) => (
                <tr
                  key={d.chave}
                  className="border-b border-linha last:border-0"
                >
                  <th scope="row" className="py-1.5 text-left font-normal">
                    <span className="inline-block first-letter:uppercase">
                      {d.para ? (
                        <Link to={d.para} className={`${LINK} py-[3px]`}>
                          {d.rotulo}
                        </Link>
                      ) : (
                        d.rotulo
                      )}
                    </span>
                  </th>
                  <td className="py-1.5 text-right tabular-nums">
                    {d.valor.toLocaleString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  )
}
