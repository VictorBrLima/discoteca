// O fim da cena da estante: as capas caem em pilhas, uma por mês. Quem as faz
// cair é a rolagem da cena (Estante.tsx).

import { COLECAO } from './exemplos'
import { CapaDoExemplo } from './partes'

/** Quantos discos caem em cada mês do ano de exemplo. */
const MESES: readonly [string, number][] = [
  ['Jan', 2],
  ['Fev', 4],
  ['Mar', 3],
  ['Abr', 5],
  ['Mai', 2],
  ['Jun', 6],
  ['Jul', 4],
  ['Ago', 3],
  ['Set', 5],
  ['Out', 7],
  ['Nov', 4],
  ['Dez', 3],
]

/** Os discos de cada mês, espalhados pela coleção. */
const ANO = MESES.map(([mes, quantos], i) => {
  const antes = MESES.slice(0, i).reduce((soma, [, n]) => soma + n, 0)
  return {
    mes,
    discos: Array.from(
      { length: quantos },
      (_, j) => COLECAO[((antes + j) * 7) % COLECAO.length],
    ),
  }
})

export function AnoDeExemplo() {
  return (
    <>
      <h2 tabIndex={-1}>E o ano vira uma coleção</h2>
      <p className="subtitulo">
        Cada escuta entra no diário com a data, a nota, a resenha e as faixas
        que marcaram. Em dezembro, a retrospectiva já está pronta.
      </p>
      <div
        role="img"
        aria-label="Exemplo de um ano de escutas, com os discos empilhados por mês"
        className="ano-de-exemplo"
      >
        {ANO.map(({ mes, discos }) => (
          <div key={mes}>
            {discos.map((disco, i) => (
              <CapaDoExemplo key={i} disco={disco} />
            ))}
            <small>{mes}</small>
          </div>
        ))}
      </div>
      <p className="nota-de-rodape">
        Exemplo de um ano: cada capa é um disco ouvido.
      </p>
    </>
  )
}
