import { IconeAbrir } from '../../componentes/icones'
import { nomeDaEdicao, type OpcaoDeEdicao } from '../../dominio/edicoes'

/**
 * O seletor de edição do cabeçalho (história 35; DESIGN.md, Seletor de
 * edição). Enquanto as edições não chegam, guarda o lugar na faixa.
 */
export function EdicaoExibida({
  seletor,
  original,
  exibida,
  aoEscolher,
}: {
  seletor?: readonly OpcaoDeEdicao[]
  original?: OpcaoDeEdicao | null
  exibida?: OpcaoDeEdicao | null
  aoEscolher: (opcao: OpcaoDeEdicao) => void
}) {
  return (
    <span className="relative inline-block max-w-full max-[760px]:w-full">
      <select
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
        {seletor ? (
          seletor.map((opcao) => (
            <option key={opcao.edicao.id} value={opcao.edicao.id}>
              {nomeDaEdicao(opcao, original ?? null)}
            </option>
          ))
        ) : (
          <option value="">Buscando as edições…</option>
        )}
      </select>
      <IconeAbrir className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2" />
    </span>
  )
}
