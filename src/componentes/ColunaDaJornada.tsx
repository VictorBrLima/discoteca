import type { ReactNode } from 'react'
import type { EstadoNaJornada } from '../dominio/jornada'
import { Sulcos } from './Sulcos'

/**
 * A coluna Sua jornada dos cabeçalhos de Artista e Álbum (DESIGN.md,
 * Cabeçalho em faixa): os sulcos grandes e o texto embaixo deles, à direita de
 * um fio. Até 1180px, desce para baixo do texto, em linha, com os pequenos.
 */
export function ColunaDaJornada({
  estados,
  rotulo,
  acao,
  titulo = 'Sua jornada',
  capa,
  className = '',
  children,
}: {
  estados?: readonly EstadoNaJornada[]
  /** O nome dos sulcos para leitores de tela. */
  rotulo?: string
  /** Um botão, abaixo do texto ou, em linha, à direita dele. */
  acao?: ReactNode
  titulo?: string
  /** No lugar dos sulcos: a capa de outro disco. */
  capa?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <aside
      aria-labelledby="sua-jornada-titulo"
      className={`col-start-3 row-span-2 row-start-2 grid grid-cols-[minmax(0,1fr)] content-start items-center gap-x-4 gap-y-3 self-stretch border-l border-contorno/55 pl-8 max-[1180px]:col-span-full max-[1180px]:col-start-1 max-[1180px]:row-span-1 max-[1180px]:row-start-auto max-[1180px]:grid-cols-[56px_minmax(0,1fr)_auto] max-[1180px]:border-t max-[1180px]:border-l-0 max-[1180px]:pt-5 max-[1180px]:pl-0 max-[760px]:gap-x-3 ${className}`}
    >
      {/* Dois desenhos: encolhido, o grande teria os anéis finos demais. */}
      {capa}
      {estados && (
        <div role="img" aria-label={rotulo}>
          <Sulcos
            discos={estados}
            tamanho={152}
            className="max-[1180px]:hidden"
          />
          <Sulcos
            discos={estados}
            tamanho={56}
            className="min-[1181px]:hidden"
          />
        </div>
      )}
      <div className="min-w-0">
        <h2 id="sua-jornada-titulo" className="mb-1 text-sm text-tinta-suave">
          {titulo}
        </h2>
        {children}
      </div>
      {acao}
    </aside>
  )
}
