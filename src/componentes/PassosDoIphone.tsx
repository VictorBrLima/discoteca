import { IconeCompartilhar } from './icones'

/** O iPhone não deixa um botão instalar: a pessoa segue estes passos. */
export function PassosDoIphone({ className = '' }: { className?: string }) {
  return (
    <ol className={`grid list-decimal gap-1.5 pl-5 ${className}`}>
      <li>
        Toque em{' '}
        <span className="font-semibold whitespace-nowrap">
          Compartilhar{' '}
          <IconeCompartilhar className="inline size-[18px] align-[-3px]" />
        </span>
        . Se ele não estiver à vista, abra antes o menu do navegador.
      </li>
      <li>
        Escolha <b className="font-semibold">Adicionar à Tela de Início</b>.
      </li>
      <li>
        Toque em <b className="font-semibold">Adicionar</b>. Ao abrir pelo
        ícone, entre com a mesma conta.
      </li>
    </ol>
  )
}
