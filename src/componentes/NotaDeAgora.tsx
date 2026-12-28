// Sua nota com as estrelas grandes à vista, salva no toque (decisão 0019): em
// Sua escuta, no Álbum, e em Ouvindo agora (decisão 0047).

import { useId, useRef } from 'react'
import { textoDaNota } from '../dominio/registro'
import { DURACAO_DO_AVISO, LIVRE_DO_AVISO } from './avisos'
import { EstrelasInterativas } from './Estrelas'
import { useNotaNoToque, type EntradaDaNota } from './useNotaNoToque'

export function NotaDeAgora({
  entrada,
  explicacao,
  cabecalho: Cabecalho = 'h3',
}: {
  entrada: EntradaDaNota
  explicacao?: string
  /** O nível do título na tela que o usa. */
  cabecalho?: 'h2' | 'h3'
}) {
  const { valor, mudar, recomecar } = useNotaNoToque(entrada)
  const id = useId()
  const linha = useRef<HTMLDivElement>(null)
  const ultima = useRef(0)

  // Os passos das setas formam uma série só enquanto o aviso deles está na
  // tela; depois disso, o Desfazer volta só o que vier.
  function salvar(nova: EntradaDaNota['nota']) {
    const agora = Date.now()
    if (agora - ultima.current > DURACAO_DO_AVISO) recomecar()
    ultima.current = agora
    void mudar(nova)
  }

  /** O botão some junto com a nota: o foco vai às estrelas. */
  function tirar() {
    salvar(undefined)
    linha.current?.querySelector<HTMLElement>('[role="slider"]')?.focus()
  }

  return (
    <div {...LIVRE_DO_AVISO}>
      <Cabecalho id={id} className="tipo-titulo">
        Sua nota
      </Cabecalho>
      <div
        ref={linha}
        className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2"
      >
        <EstrelasInterativas valor={valor} aoMudar={salvar} rotuladoPor={id} />
        {/* O slider já diz o valor; o texto é para quem vê. */}
        <output
          aria-hidden="true"
          className={
            valor === undefined
              ? 'text-tinta-suave'
              : 'min-w-[2.5ch] font-cartaz text-[28px] leading-none font-bold'
          }
        >
          {valor === undefined ? 'Sem nota' : textoDaNota(valor)}
        </output>
        {valor !== undefined && (
          <button
            type="button"
            onClick={tirar}
            className="-ml-3 inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold transition-colors hover:bg-superficie"
          >
            Tirar nota
          </button>
        )}
      </div>
      {explicacao && (
        <p className="mt-2 text-sm text-tinta-suave">{explicacao}</p>
      )}
    </div>
  )
}
