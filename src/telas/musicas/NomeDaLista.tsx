// O nome da lista, com o lápis ao lado (decisão 0092). O lápis troca o nome
// pelo campo, no mesmo lugar.

import { useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { FormularioDaLista } from '../../componentes/FormularioDaLista'
import { IconeEditar } from '../../componentes/icones'
import { useFocoAoFechar } from '../../componentes/useFocoAoFechar'
import type { Lista } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'

export function NomeDaLista({
  idDoTitulo,
  lista,
}: {
  idDoTitulo: string
  /** undefined enquanto as listas chegam. */
  lista: Lista | undefined
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const [renomeando, setRenomeando] = useState(false)
  const lapis = useFocoAoFechar(renomeando)

  async function renomear(id: string, atual: string, nome: string) {
    if (nome.trim() === atual) {
      setRenomeando(false)
      return
    }
    try {
      const desfazer = await registro.renomearLista(id, nome)
      setRenomeando(false)
      avisar({
        texto: `A lista agora se chama ${nome.trim()}.`,
        desfazer,
        muda: [`lista:${id}`],
      })
    } catch (falha) {
      return textoDaFalha(
        falha,
        'Não deu para renomear a lista. Tente de novo.',
      )
    }
  }

  return (
    <>
      {/* Em linha: num nome longo, o lápis segue a última palavra. */}
      <div className="tipo-display-compacto leading-none! break-words">
        {/* Com o campo aberto, o título segue nomeando a tela. */}
        <h1
          id={idDoTitulo}
          tabIndex={-1}
          // Um nome longo ocupa várias linhas: os acentos pedem mais espaço.
          className={renomeando ? 'sr-only' : 'inline outline-none'}
        >
          {lista?.nome ?? <span className="sr-only">Lista</span>}
        </h1>
        {lista && !renomeando && (
          <button
            ref={lapis}
            type="button"
            aria-label="Renomear a lista"
            title="Renomear"
            onClick={() => setRenomeando(true)}
            className="-my-2 ml-1 inline-flex size-11 items-center justify-center rounded-md align-middle text-tinta-suave transition-colors hover:bg-superficie hover:text-tinta"
          >
            <IconeEditar />
          </button>
        )}
      </div>
      {lista && renomeando && (
        <FormularioDaLista
          acao="Salvar"
          inicial={lista.nome}
          aoEnviar={(nome) => renomear(lista.id, lista.nome, nome)}
          aoCancelar={() => setRenomeando(false)}
        />
      )}
    </>
  )
}
