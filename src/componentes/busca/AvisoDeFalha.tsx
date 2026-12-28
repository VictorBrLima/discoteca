import { IconeAlerta, IconeSemRede } from '../icones'
import { TentarDeNovo } from './BotaoDaBusca'

/** A busca que falhou, nas sugestões e na página de resultados. */
export function AvisoDeFalha({
  texto,
  aoTentar,
  className = '',
}: {
  texto: string
  aoTentar: () => void
  className?: string
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-md border border-erro px-3 py-2.5 tipo-pequeno ${className}`}
    >
      <IconeAlerta className="size-5 flex-none text-erro" />
      <p role="status" className="min-w-0 flex-1 basis-48">
        {texto}
      </p>
      <TentarDeNovo aoTocar={aoTentar} />
    </div>
  )
}

/** Sem internet, a busca só mostra o que abre assim (decisão 0099). */
export function SemInternet({ className = '' }: { className?: string }) {
  return (
    <p
      role="status"
      className={`flex items-center gap-2 tipo-pequeno whitespace-nowrap text-tinta-suave max-[360px]:text-[13px] ${className}`}
    >
      <IconeSemRede />
      Sem internet: conecte-se para buscar
    </p>
  )
}
