// As listas do usuário: as de discos (decisão 0065) e as de músicas (história
// 78), cada grupo com o botão de criar, e a tela de cada uma.

import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { FormularioDaLista } from '../../componentes/FormularioDaLista'
import { IconeMais, IconeSeta } from '../../componentes/icones'
import { useFocoAoFechar } from '../../componentes/useFocoAoFechar'
import type { Lista } from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha, type Desfazer } from '../../dados/registro'
import { contarAsFaixas, contarOsDiscos } from '../../dominio/colecoes'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'

export function Listas() {
  const registro = useRegistro()
  const colecoes = useListasDoUsuario()
  if (!colecoes) return null
  const { listas, deDiscos, itens } = colecoes

  return (
    <div className="flex max-w-[48rem] flex-col gap-12">
      <Grupo
        id="listas-de-discos"
        titulo="De discos"
        vazio="Uma lista de discos tem a ordem que você der. Crie uma aqui ou toque no botão de listas, ao lado da situação, na página de um álbum."
        nova={
          <NovaLista
            texto="Nova lista de discos"
            criar={(nome) => registro.criarListaDeDiscos(nome)}
          />
        }
        listas={deDiscos}
        contar={(lista) => contarOsDiscos(lista.discos?.length ?? 0)}
      />
      <Grupo
        id="listas-de-musicas"
        titulo="De músicas"
        vazio="Crie uma aqui ou toque no + ao lado de uma faixa, na página de um álbum."
        nova={
          <NovaLista
            texto="Nova lista de músicas"
            criar={(nome) => registro.criarLista(nome)}
          />
        }
        listas={listas}
        contar={(lista) =>
          contarAsFaixas(itens.filter((i) => i.listaId === lista.id).length)
        }
      />
    </div>
  )
}

function Grupo({
  id,
  titulo,
  vazio,
  nova,
  listas,
  contar,
}: {
  id: string
  titulo: string
  vazio: string
  nova: ReactNode
  listas: readonly Lista[]
  contar: (lista: Lista) => string
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="tipo-titulo">
        {titulo}
      </h2>
      {listas.length === 0 && <p className="mt-2 text-tinta-suave">{vazio}</p>}
      {listas.length > 0 && (
        <ul aria-labelledby={id} className="mt-3 border-y border-linha">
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
                  {contar(lista)}
                </span>
                <IconeSeta className="size-5 rotate-180 text-tinta-suave" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">{nova}</div>
    </section>
  )
}

/** O botão, que dá lugar ao campo do nome. */
function NovaLista({
  texto,
  criar: criarLista,
}: {
  texto: string
  criar: (nome: string) => Promise<{ lista: Lista; desfazer: Desfazer }>
}) {
  const avisar = useAvisar()
  const [aberto, setAberto] = useState(false)
  const botao = useFocoAoFechar(aberto)

  async function criar(nome: string) {
    try {
      const { lista, desfazer } = await criarLista(nome)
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
      {texto}
    </button>
  )
}
