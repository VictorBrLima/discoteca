// Configurações (fase-1.md, Telas; história 84). Na F1-7: a exportação do
// backup e o aviso quando o navegador recusa guardar os dados. Na F1-11,
// "Sempre mostrar a crítica"; na F1-14, a importação.

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../componentes/avisos'
import { useBaixarBackup } from '../componentes/baixarBackup'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import { IconeAlerta } from '../componentes/icones'
import { useConta } from '../conta/useConta'
import { useBanco } from '../dados/contextoBanco'
import { guardarSempreMostrar } from '../dados/opiniao'
import { formatarData } from '../dominio/datas'
import { hojeLocal } from '../dominio/registro'
import { escolherTema, useTemaEscolhido, type EscolhaDeTema } from '../tema'
import { useTituloDaPagina } from '../tituloDaPagina'
import { AppEAvisos } from './AppEAvisos'
import { SpotifyNasConfiguracoes } from './SpotifyNasConfiguracoes'
import { SuaConta } from './conta/SuaConta'
import { ImportarBackup } from './ImportarBackup'

const TEMAS: ReadonlyArray<{ tema: EscolhaDeTema; nome: string }> = [
  { tema: 'aparelho', nome: 'Do aparelho' },
  { tema: 'claro', nome: 'Claro' },
  { tema: 'escuro', nome: 'Escuro' },
]

/** O tema deste aparelho (decisão 0053). */
function Aparencia() {
  const atual = useTemaEscolhido()
  return (
    <section
      aria-labelledby="aparencia-titulo"
      className="mt-12 max-w-[60ch] max-[760px]:mt-10"
    >
      <h2 id="aparencia-titulo" className="tipo-headline">
        Aparência
      </h2>
      <fieldset className="mt-4 min-w-0">
        <legend className="text-tinta-suave">
          O tema da Discoteca neste aparelho.
        </legend>
        <div className="mt-2 flex flex-wrap gap-x-6">
          {TEMAS.map(({ tema, nome }) => (
            <label
              key={tema}
              className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold"
            >
              <input
                type="radio"
                name="tema"
                value={tema}
                checked={tema === atual}
                onChange={() => escolherTema(tema)}
                className="size-5 flex-none"
              />
              {nome}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

export function Configuracoes() {
  const conta = useConta()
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
  const baixarBackup = useBaixarBackup()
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
      setMensagem(await baixarBackup())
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

      <SuaConta />

      {/* Com conta, o servidor guarda tudo (decisão 0058). */}
      {estado?.recusada && !conta && (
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

      <Aparencia />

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

      <AppEAvisos />
      <SpotifyNasConfiguracoes />

      <section
        aria-labelledby="outros-sites-titulo"
        className="mt-12 max-w-[60ch] max-[760px]:mt-10"
      >
        <h2 id="outros-sites-titulo" className="tipo-headline">
          Outros sites
        </h2>
        <p className="mt-4">
          Já tem notas no Rate Your Music ou um histórico no Last.fm? Traga os
          discos pelo arquivo que eles exportam.
        </p>
        <Link to="/importar" className={`mt-4 ${BOTAO_SECUNDARIO}`}>
          Trazer as suas notas
        </Link>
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
          resenhas, situações, ♥, listas, jornadas e os artistas que quer ouvir.
          As capas e os dados dos discos não entram: a Discoteca os busca de
          novo.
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
        <ImportarBackup />
      </section>
    </section>
  )
}
