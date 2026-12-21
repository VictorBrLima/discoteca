// As listas do usuário (história 78), com quantas faixas cada uma tem.

import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { contarAsFaixas } from '../../dominio/colecoes'
import { Vazio } from './Vazio'

export function Listas() {
  const colecoes = useListasDoUsuario()
  if (!colecoes) return null
  const { listas, itens } = colecoes

  if (listas.length === 0)
    return (
      <Vazio
        titulo="Nenhuma lista ainda"
        texto="Toque no + ao lado de uma faixa, na página de um álbum, para criar a primeira."
      />
    )

  return (
    <ul className="max-w-[48rem] border-y border-linha">
      {listas.map((lista) => (
        <li
          key={lista.id}
          className="flex min-h-14 items-center justify-between gap-4 border-linha/60 py-2 not-first:border-t"
        >
          <span className="min-w-0 font-semibold break-words">
            {lista.nome}
          </span>
          <span className="flex-none text-sm text-tinta-suave">
            {contarAsFaixas(itens.filter((i) => i.listaId === lista.id).length)}
          </span>
        </li>
      ))}
    </ul>
  )
}
