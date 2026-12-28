import { BOTAO_SECUNDARIO } from './estilos'
import { IconeAlerta } from './icones'

/** Acima da tela que ficaria vazia esperando o banco (decisão 0109). */
export function BancoParado({ className = '' }: { className?: string }) {
  return (
    <div role="alert" className={className}>
      <div className="flex max-w-[60ch] items-start gap-3">
        <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
        <div>
          <p className="font-semibold">
            A Discoteca não conseguiu abrir seus dados neste aparelho.
          </p>
          <p className="mt-1 text-tinta-suave">
            Pode haver outra aba dela aberta no navegador. Feche as outras e
            tente de novo.
          </p>
          <button
            type="button"
            onClick={() => location.reload()}
            className={`mt-4 ${BOTAO_SECUNDARIO}`}
          >
            Tentar de novo
          </button>
        </div>
      </div>
    </div>
  )
}
