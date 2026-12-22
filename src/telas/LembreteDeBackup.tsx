// A faixa do Início que lembra do backup (história 84): mais de 30 dias desde
// a última exportação, com registro novo desde então.

import { useState } from 'react'
import { useAvisar } from '../componentes/avisos'
import { baixarBackup, textoDoBackup } from '../componentes/baixarBackup'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import { adiarLembrete } from '../dados/backup'
import { useBanco } from '../dados/contextoBanco'

export function LembreteDeBackup() {
  const banco = useBanco()
  const avisar = useAvisar()
  const [ocupado, setOcupado] = useState(false)

  // A faixa some quando o banco muda: o foco vai ao título da tela.
  async function executar(acao: () => Promise<void>, falha: string) {
    setOcupado(true)
    try {
      await acao()
      document.querySelector<HTMLElement>('main h1')?.focus()
    } catch {
      setOcupado(false)
      avisar({ texto: falha })
    }
  }

  return (
    <aside
      aria-label="Lembrete de backup"
      className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md border border-linha bg-superficie px-5 py-3.5 max-[760px]:mb-8 max-[760px]:px-4"
    >
      <p className="min-w-0 flex-1 basis-72">
        Seus registros ficam só neste navegador, e faz mais de 30 dias que não
        há um backup.
      </p>
      <div className="flex flex-wrap gap-x-2 gap-y-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={() =>
            void executar(
              async () =>
                avisar({ texto: textoDoBackup(await baixarBackup(banco)) }),
              'Não deu para exportar o backup. Tente de novo.',
            )
          }
          className={BOTAO_SECUNDARIO}
        >
          Exportar agora
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() =>
            void executar(
              () => adiarLembrete(banco),
              'Não deu para adiar o lembrete. Tente de novo.',
            )
          }
          className="inline-flex min-h-11 items-center rounded-md px-3 tipo-rotulo text-tinta-suave transition-colors hover:text-tinta"
        >
          Depois
        </button>
      </div>
    </aside>
  )
}
