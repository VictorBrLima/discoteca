// Pôr discos numa lista (decisão 0065): os da Biblioteca, com um filtro. Cada
// toque já fica salvo, como na vitrine do Perfil.

import { useEffect, useId, useRef, useState } from 'react'
import { Capa } from '../../componentes/Capa'
import { BOTAO_PRIMARIO, CAMPO } from '../../componentes/estilos'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useBiblioteca } from '../../dados/consultasDaBiblioteca'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import { contarOsDiscos, type ListaDeDiscos } from '../../dominio/colecoes'
import { compararNomes, normalizar } from '../../dominio/texto'

/** Montado = aberto, como os outros diálogos. */
export function PorDiscos({
  lista,
  aoFechar,
}: {
  lista: ListaDeDiscos
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const registro = useRegistro()
  const biblioteca = useBiblioteca()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  const nela = new Set(lista.discos.map((d) => d.albumId))
  const procurado = normalizar(texto.trim())
  const visiveis = biblioteca?.discos
    .map((d) => d.retrato)
    .filter(
      (d) =>
        !procurado ||
        normalizar(`${d.titulo} ${d.artista}`).includes(procurado),
    )
    .sort(
      (a, b) =>
        compararNomes(a.artista, b.artista) || (a.ano ?? 0) - (b.ano ?? 0),
    )

  async function alternar(disco: RetratoDeAlbum) {
    try {
      if (nela.has(disco.albumId))
        await registro.tirarDiscoDaLista(lista.id, disco.albumId)
      else await registro.porDiscosNaLista(lista.id, [disco])
      setErro('')
    } catch (falha) {
      setErro(textoDaFalha(falha, 'Não deu para mudar a lista.'))
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className="m-auto w-[min(600px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] max-[480px]:p-4"
    >
      <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
        Pôr discos em {lista.nome}
      </h2>
      <p className="mt-1 text-tinta-suave">
        {contarOsDiscos(lista.discos.length)} na lista. As mudanças ficam salvas
        na hora.
      </p>
      <label htmlFor={`${id}-campo`} className="mt-5 block font-semibold">
        Discos da sua Biblioteca
      </label>
      <input
        id={`${id}-campo`}
        type="search"
        autoComplete="off"
        placeholder="Filtrar por disco ou artista"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className={`mt-1.5 ${CAMPO}`}
      />
      <p role="status" className="mt-2 min-h-6 text-sm text-tinta-suave">
        {erro ||
          (visiveis?.length === 0
            ? biblioteca?.discos.length === 0
              ? 'Sua Biblioteca ainda está vazia. O botão de listas, na página de um álbum, também põe o disco aqui.'
              : 'Nenhum disco da Biblioteca com esse nome.'
            : '')}
      </p>
      {visiveis && visiveis.length > 0 && (
        <ul className="-mx-2 max-h-[min(360px,45vh)] overflow-y-auto">
          {visiveis.map((d) => (
            <li key={d.albumId}>
              <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-superficie-elevada has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-destaque">
                <input
                  type="checkbox"
                  checked={nela.has(d.albumId)}
                  onChange={() => void alternar(d)}
                  className="size-[18px] flex-none outline-none"
                />
                <Capa
                  titulo={d.titulo}
                  releaseGroup={d.albumId}
                  className="size-11 flex-none"
                />
                <span className="min-w-0">
                  <span className="block font-semibold break-words">
                    {d.titulo}
                  </span>
                  <span className="block text-sm break-words text-tinta-suave">
                    {d.artista}
                    {d.ano !== null && ` · ${d.ano}`}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={() => dialogo.current?.close()}
          className={BOTAO_PRIMARIO}
        >
          Pronto
        </button>
      </div>
    </dialog>
  )
}
