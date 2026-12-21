// Configurações (fase-1.md, Telas; história 84). Na F1-7: a exportação do
// backup e o aviso quando o navegador recusa guardar os dados. Na F1-11,
// "Sempre mostrar a crítica". A importação chega na F1-14.

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useAvisar } from '../componentes/avisos'
import { baixarArquivo } from '../componentes/baixarArquivo'
import { IconeAlerta } from '../componentes/icones'
import { exportarBackup, guardarUltimaExportacao } from '../dados/backup'
import { useBanco } from '../dados/contextoBanco'
import { guardarSempreMostrar } from '../dados/opiniao'
import { formatarData } from '../dominio/datas'
import { hojeLocal } from '../dominio/registro'
import { useTituloDaPagina } from '../tituloDaPagina'

export function Configuracoes() {
  useTituloDaPagina('Configurações')
  const banco = useBanco()
  const estado = useLiveQuery(async () => {
    const [persistencia, ultima, sempre] = await Promise.all([
      banco.configuracoes.get('persistencia'),
      banco.configuracoes.get('ultimaExportacao'),
      banco.configuracoes.get('sempreMostrarCritica'),
    ])
    return {
      sempreMostrar: sempre?.valor === true,
      recusada: persistencia?.valor === 'recusada',
      ultimaExportacao:
        typeof ultima?.valor === 'string' ? ultima.valor : undefined,
    }
  }, [banco])
  const [mensagem, setMensagem] = useState('')
  const avisar = useAvisar()
  const [exportando, setExportando] = useState(false)

  async function mudarSempreMostrar(valor: boolean) {
    try {
      await guardarSempreMostrar(banco, valor)
    } catch {
      avisar({ texto: 'Não deu para guardar a escolha. Tente de novo.' })
    }
  }

  async function exportar() {
    setExportando(true)
    try {
      const { nome, conteudo, exportadoEm } = await exportarBackup(banco)
      baixarArquivo(nome, conteudo)
      // O navegador não diz se o arquivo foi salvo: a pessoa confere.
      setMensagem(
        `Backup gerado: ${nome}. Confira se ele está nos seus downloads.`,
      )
      // O arquivo já saiu: falhar em guardar a data não é falhar em exportar.
      await guardarUltimaExportacao(banco, exportadoEm).catch(() => {})
    } catch {
      setMensagem('Não deu para exportar o backup. Tente de novo.')
    } finally {
      setExportando(false)
    }
  }

  return (
    <section aria-labelledby="configuracoes-titulo">
      <h1
        id="configuracoes-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Configurações
      </h1>

      {estado?.recusada && (
        <section
          aria-labelledby="armazenamento-titulo"
          className="mt-10 flex max-w-[60ch] items-start gap-3 rounded-md border border-sulco-atual px-5 py-4"
        >
          <IconeAlerta className="mt-0.5 size-5 flex-none text-sulco-atual" />
          <div>
            <h2 id="armazenamento-titulo" className="tipo-titulo">
              O navegador pode apagar seus dados
            </h2>
            <p className="mt-1 text-tinta-suave">
              Este navegador não garantiu guardar a Discoteca: se faltar espaço,
              ele pode apagar o que você registrou. Exporte um backup de vez em
              quando para não perder nada.
            </p>
          </div>
        </section>
      )}

      <section
        aria-labelledby="opiniao-titulo"
        className="mt-12 max-w-[60ch] max-[760px]:mt-10"
      >
        <h2 id="opiniao-titulo" className="tipo-headline">
          Opinião primeiro
        </h2>
        <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={estado?.sempreMostrar ?? false}
            disabled={!estado}
            aria-describedby="opiniao-texto"
            onChange={(e) => void mudarSempreMostrar(e.target.checked)}
            className="mt-0.5 size-5 flex-none accent-destaque"
          />
          <span className="font-semibold">Sempre mostrar a crítica</span>
        </label>
        <p id="opiniao-texto" className="text-tinta-suave">
          Desligada, a crítica de cada disco só abre depois da sua escuta.
          Ligada, as notas e os prêmios de todos os discos já aparecem abertos.
        </p>
      </section>

      <section
        aria-labelledby="backup-titulo"
        className="mt-12 max-w-[60ch] max-[760px]:mt-10"
      >
        <h2 id="backup-titulo" className="tipo-headline">
          Backup
        </h2>
        <p className="mt-4">
          Um arquivo JSON com tudo o que você registrou: escutas, notas,
          resenhas, situações, ♥ e os artistas que quer ouvir. O cache das
          consultas não entra. A importação chega numa próxima versão; guarde o
          arquivo.
        </p>
        {estado && (
          <p className="mt-2 text-tinta-suave">
            {estado.ultimaExportacao
              ? `Último backup: ${formatarData(hojeLocal(new Date(estado.ultimaExportacao)))}.`
              : 'Você ainda não exportou um backup.'}
          </p>
        )}
        <button
          type="button"
          onClick={() => void exportar()}
          disabled={exportando}
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover disabled:cursor-wait disabled:opacity-60"
        >
          Exportar backup
        </button>
        <p role="status" className="mt-3 min-h-6 text-tinta-suave">
          {mensagem}
        </p>
      </section>
    </section>
  )
}
