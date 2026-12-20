import { useId } from 'react'
import { IconeAbrir } from '../../componentes/icones'
import {
  gruposDoSeletor,
  nomeDaEdicao,
  type OpcaoDeEdicao,
} from '../../dominio/edicoes'

/**
 * O seletor de edição do cabeçalho (história 35; DESIGN.md, Seletor de
 * edição), por tipo e com as que não têm link marcadas. Enquanto as edições
 * não chegam, guarda o lugar na faixa.
 */
export function EdicaoExibida({
  seletor,
  original,
  exibida,
  semLink = [],
  aoEscolher,
}: {
  seletor?: readonly OpcaoDeEdicao[]
  original?: OpcaoDeEdicao | null
  exibida?: OpcaoDeEdicao | null
  semLink?: readonly OpcaoDeEdicao[]
  aoEscolher: (opcao: OpcaoDeEdicao) => void
}) {
  const id = useId()
  const grupos = gruposDoSeletor(seletor ?? [])
  const opcoes = (lista: readonly OpcaoDeEdicao[]) =>
    lista.map((opcao) => (
      <option key={opcao.edicao.id} value={opcao.edicao.id}>
        {nomeDaEdicao(opcao, original ?? null)}
        {semLink.includes(opcao) && ' · sem link no Spotify'}
      </option>
    ))
  return (
    <span className="flex max-w-full items-center gap-3 max-[760px]:w-full">
      <label htmlFor={id} className="text-sm text-tinta-suave">
        Edição
      </label>
      <span className="relative min-w-0 max-[760px]:flex-1">
        <select
          id={id}
          aria-label="Edição exibida"
          disabled={!seletor}
          value={exibida?.edicao.id ?? ''}
          onChange={(evento) => {
            const opcao = seletor?.find(
              (o) => o.edicao.id === evento.target.value,
            )
            if (opcao) aoEscolher(opcao)
          }}
          className="h-11 max-w-full cursor-pointer appearance-none truncate rounded-md border border-contorno bg-superficie pr-10 pl-3.5 text-[15px] font-medium text-tinta transition-colors [field-sizing:content] hover:border-tinta disabled:cursor-wait disabled:border-dashed disabled:text-tinta-suave max-[760px]:w-full"
        >
          {!seletor && <option value="">Buscando as edições…</option>}
          {grupos.length > 1
            ? grupos.map(({ nome, opcoes: doGrupo }) => (
                <optgroup key={nome} label={nome}>
                  {opcoes(doGrupo)}
                </optgroup>
              ))
            : opcoes(seletor ?? [])}
        </select>
        <IconeAbrir className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2" />
      </span>
    </span>
  )
}
