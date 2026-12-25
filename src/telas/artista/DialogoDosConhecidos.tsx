// Quais destes você já conhece? (decisão 0051): marca de uma vez os discos do
// modo que o usuário ouviu antes da Discoteca, com a nota se ele quiser. Cada
// um vira uma escuta sem data: conta na jornada e fica fora do Diário.

import { useEffect, useId, useRef, useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { Capa } from '../../componentes/Capa'
import { EstrelasInterativas } from '../../componentes/Estrelas'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import type { Nota } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import { anoDe } from '../../dominio/datas'
import type { DiscoDaDiscografia } from '../../dominio/jornada'
import { retratoDoDisco } from '../../dominio/registro'
import { contarDiscos } from './textosDaJornada'

export function DialogoDosConhecidos({
  artistaId,
  nome,
  discos,
  aoMarcar,
  confirmar = 'Marcar',
  aoFechar,
}: {
  artistaId: string
  nome: string
  /** Os discos ainda não ouvidos, na ordem de lançamento. */
  discos: readonly DiscoDaDiscografia[]
  /** Depois de guardar, com o diálogo ainda aberto: começar a jornada. */
  aoMarcar?: () => Promise<void>
  confirmar?: string
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const registro = useRegistro()
  const avisar = useAvisar()
  // A lista de quando abriu: marcar tira o disco dos não ouvidos.
  const [lista] = useState(discos)
  const [marcados, setMarcados] = useState<
    ReadonlyMap<string, Nota | undefined>
  >(new Map())
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string>()
  const todos = marcados.size === lista.length

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  function alternar(disco: string) {
    setMarcados((atuais) => {
      const novos = new Map(atuais)
      if (!novos.delete(disco)) novos.set(disco, undefined)
      return novos
    })
  }

  async function guardar() {
    setOcupado(true)
    setErro(undefined)
    try {
      const { quantos, desfazer } = await registro.registrarConhecidos(
        lista
          .filter((d) => marcados.has(d.id))
          .map((d) => ({
            retrato: retratoDoDisco(d, nome, artistaId),
            nota: marcados.get(d.id),
          })),
      )
      avisar({
        texto: `${contarDiscos(quantos)} ${quantos === 1 ? 'marcado como ouvido' : 'marcados como ouvidos'}, sem data.`,
        desfazer,
        muda: [`conhecidos:${artistaId}`],
      })
      await aoMarcar?.()
      dialogo.current?.close()
    } catch (falha) {
      setErro(
        textoDaFalha(falha, 'Não deu para guardar os discos. Tente de novo.'),
      )
      setOcupado(false)
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onClose={aoFechar}
      className="m-auto max-h-[min(720px,calc(100dvh-32px))] w-[min(600px,calc(100vw-32px))] flex-col overflow-hidden rounded-md border border-linha bg-superficie text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] open:flex"
    >
      <div className="flex-none px-6 pt-6 pb-4 max-[480px]:px-4 max-[480px]:pt-5">
        <h2 id={`${id}-titulo`} className="tipo-titulo">
          Quais destes você já conhece?
        </h2>
        <p id={`${id}-texto`} className="mt-2 text-tinta-suave">
          Eles contam como ouvidos na jornada, sem data, e ficam fora do Diário.
          A nota é opcional.
        </p>
        {lista.length > 1 && (
          <button
            type="button"
            onClick={() =>
              setMarcados(
                (atuais) =>
                  new Map(
                    todos ? [] : lista.map((d) => [d.id, atuais.get(d.id)]),
                  ),
              )
            }
            className="mt-1 -ml-2 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold underline decoration-contorno decoration-1 underline-offset-4 hover:decoration-destaque"
          >
            {todos ? 'Desmarcar todos' : 'Marcar todos'}
          </button>
        )}
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-y border-linha px-6 max-[480px]:px-4">
        {lista.map((d) => {
          const marcado = marcados.has(d.id)
          const ano = anoDe(d.data)
          return (
            <li
              key={d.id}
              className="flex flex-wrap items-center gap-x-4 border-linha/60 not-first:border-t"
            >
              <label className="flex min-h-16 min-w-0 flex-1 basis-56 cursor-pointer items-center gap-3 py-2">
                <input
                  type="checkbox"
                  checked={marcado}
                  onChange={() => alternar(d.id)}
                  className="size-[18px] flex-none"
                />
                <Capa titulo={d.titulo} releaseGroup={d.id} className="w-12" />
                <span className="min-w-0 leading-snug">
                  <span
                    id={`${id}-${d.id}`}
                    className="block font-semibold break-words"
                  >
                    {d.titulo}
                  </span>{' '}
                  {ano !== null && (
                    <span className="block text-sm text-tinta-suave tabular-nums">
                      {ano}
                    </span>
                  )}
                </span>
              </label>
              {marcado && (
                <span className="flex min-h-11 items-center max-[480px]:mb-2 max-[480px]:ml-[90px] max-[360px]:ml-[30px]">
                  <span id={`${id}-${d.id}-nota`} className="sr-only">
                    Sua nota para {d.titulo}
                  </span>
                  <EstrelasInterativas
                    valor={marcados.get(d.id)}
                    aoMudar={(nota) =>
                      setMarcados((atuais) => new Map(atuais).set(d.id, nota))
                    }
                    rotuladoPor={`${id}-${d.id}-nota`}
                  />
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <div className="flex-none px-6 py-4 max-[480px]:px-4">
        {erro && (
          <p role="alert" className="mb-3 font-semibold text-erro">
            {erro}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className={BOTAO_SECUNDARIO}
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={ocupado || marcados.size === 0}
            onClick={() => void guardar()}
            className={BOTAO_PRIMARIO}
          >
            {marcados.size === 0
              ? confirmar
              : confirmar.replace(
                  'Marcar',
                  `Marcar ${contarDiscos(marcados.size)}`,
                )}
          </button>
        </div>
      </div>
    </dialog>
  )
}
