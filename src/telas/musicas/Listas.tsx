// As listas do usuário (história 78): criar uma e abrir a tela de cada uma.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { FormularioDaLista } from '../../componentes/FormularioDaLista'
import { IconeMais, IconeSeta } from '../../componentes/icones'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import { contarAsFaixas } from '../../dominio/colecoes'
import { BOTAO_SECUNDARIO } from './estilos'
import { Vazio } from './Vazio'

export function Listas() {
  const colecoes = useListasDoUsuario()
  if (!colecoes) return null
  const { listas, itens } = colecoes

  return (
    <div className="max-w-[48rem]">
      {listas.length === 0 && (
        <Vazio
          titulo="Nenhuma lista ainda"
          texto="Crie uma aqui ou toque no + ao lado de uma faixa, na página de um álbum."
        />
      )}
      {/* No mesmo lugar com ou sem listas: criar a primeira não pode
          remontar o botão, que recebe o foco. */}
      <div className={listas.length === 0 ? 'mt-6' : undefined}>
        <NovaLista />
      </div>
      {listas.length > 0 && (
        <ul className="mt-6 border-y border-linha">
          {listas.map((lista) => (
            <li key={lista.id} className="border-linha/60 not-first:border-t">
              <Link
                to={`/listas/${lista.id}`}
                className="group flex min-h-14 items-center gap-4 rounded-sm py-2 no-underline -outline-offset-2"
              >
                <span className="min-w-0 flex-1 font-semibold break-words group-hover:underline">
                  {lista.nome}
                </span>
                <span className="flex-none text-sm text-tinta-suave">
                  {contarAsFaixas(
                    itens.filter((i) => i.listaId === lista.id).length,
                  )}
                </span>
                <IconeSeta className="size-5 rotate-180 text-tinta-suave" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** O botão, que dá lugar ao campo do nome. */
function NovaLista() {
  const registro = useRegistro()
  const avisar = useAvisar()
  const [aberto, setAberto] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const jaAbriu = useRef(false)

  // Fechado o campo, o foco volta ao botão que o abriu.
  useEffect(() => {
    if (aberto) jaAbriu.current = true
    else if (jaAbriu.current) botao.current?.focus()
  }, [aberto])

  async function criar(nome: string) {
    try {
      const { lista, desfazer } = await registro.criarLista(nome)
      setAberto(false)
      avisar({
        texto: `Lista ${lista.nome} criada.`,
        desfazer,
        muda: [`lista:${lista.id}`],
      })
    } catch (falha) {
      return textoDaFalha(falha, 'Não deu para criar a lista. Tente de novo.')
    }
  }

  if (aberto)
    return (
      <FormularioDaLista
        acao="Criar"
        aoEnviar={criar}
        aoCancelar={() => setAberto(false)}
      />
    )
  return (
    <button
      ref={botao}
      type="button"
      onClick={() => setAberto(true)}
      className={BOTAO_SECUNDARIO}
    >
      <IconeMais className="size-[18px]" />
      Nova lista
    </button>
  )
}
