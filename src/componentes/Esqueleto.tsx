/**
 * O lugar de um campo que ainda está chegando (DESIGN.md, Carregamento): o
 * degradê passa por ele. Decorativo: quem avisa é o EscolhendoODisco ou um
 * texto só para leitores de tela.
 */
export function Esqueleto({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`esqueleto block ${className}`} />
}

const LARGURAS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3', 'w-3/4', 'w-2/5']

/** Linhas de uma lista de faixas, da altura das de verdade. */
export function EsqueletoDeFaixas({
  quantas,
  grande = false,
}: {
  quantas: number
  grande?: boolean
}) {
  return (
    <ul aria-hidden="true">
      {Array.from({ length: quantas }, (_, i) => (
        <li
          key={i}
          className={`grid grid-cols-[2rem_minmax(0,1fr)_7rem] items-center gap-x-2 border-linha/60 pl-2 not-first:border-t ${grande ? 'h-16' : 'h-12'}`}
        >
          <Esqueleto className="h-3 w-3" />
          <Esqueleto className={`h-3.5 ${LARGURAS[i % LARGURAS.length]}`} />
          <Esqueleto className="h-3.5 w-full" />
        </li>
      ))}
    </ul>
  )
}

/**
 * Um texto que está chegando, quando a cena da espera já está em outro ponto
 * da tela.
 */
export function EsqueletoDeTexto({ texto }: { texto: string }) {
  return (
    <div className="grid max-w-[60ch] gap-3 py-2">
      <p role="status" className="sr-only">
        {texto}
      </p>
      {['w-1/3', 'w-full', 'w-11/12', 'w-4/5'].map((largura) => (
        <Esqueleto key={largura} className={`h-4 ${largura}`} />
      ))}
    </div>
  )
}

/** Linhas com capa e dois textos: listas de discos, de artistas, de pessoas. */
export function EsqueletoDeLinhas({ quantas }: { quantas: number }) {
  return (
    <ul aria-hidden="true" className="grid gap-4">
      {Array.from({ length: quantas }, (_, i) => (
        <li key={i} className="flex items-center gap-3">
          <Esqueleto className="size-11 flex-none" />
          <span className="grid flex-1 gap-2">
            <Esqueleto className={`h-3.5 ${LARGURAS[i % LARGURAS.length]}`} />
            <Esqueleto className="h-3 w-1/4" />
          </span>
        </li>
      ))}
    </ul>
  )
}
