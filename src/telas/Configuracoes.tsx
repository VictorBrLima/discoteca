// Configurações (fase-1.md, Telas; história 84; decisão 0083): quatro abas,
// cada uma com o seu endereço. Conta só existe com a conta ligada no build.

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Abas } from '../componentes/Abas'
import { useAvisar } from '../componentes/avisos'
import { useBaixarBackup } from '../componentes/baixarBackup'
import { BOTAO_SECUNDARIO, LINK } from '../componentes/estilos'
import { IconeAlerta } from '../componentes/icones'
import { useConta } from '../conta/useConta'
import { useBanco } from '../dados/contextoBanco'
import { guardarSempreMostrar } from '../dados/opiniao'
import { formatarData } from '../dominio/datas'
import { hojeLocal } from '../dominio/registro'
import { escolherTema, useTemaEscolhido, type EscolhaDeTema } from '../tema'
import { useTituloDaPagina } from '../tituloDaPagina'
import { AppEAvisos } from './AppEAvisos'
import { ComunidadeNaConta } from './comunidade/ComunidadeNaConta'
import { SuaConta } from './conta/SuaConta'
import { ImportarBackup } from './ImportarBackup'
import { SecaoDasConfiguracoes } from './SecaoDasConfiguracoes'
import { SpotifyNasConfiguracoes } from './SpotifyNasConfiguracoes'

const aba = (id: string, nome: string, endereco = `/configuracoes/${id}`) => ({
  id,
  nome,
  endereco,
  idDaAba: `configuracoes-aba-${id}`,
  idDoPainel: `configuracoes-painel-${id}`,
})
const CONTA = aba('conta', 'Conta', '/configuracoes')
const PREFERENCIAS = aba('preferencias', 'Preferências')
const CONEXOES = aba('conexoes', 'Conexões')
const BACKUP = aba('backup', 'Backup')

export function Configuracoes() {
  useTituloDaPagina('Configurações')
  const temConta = useConta() !== null
  const { aba: pedida } = useParams()
  const banco = useBanco()
  const recusada = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('persistencia'))?.valor === 'recusada',
    [banco],
  )
  const abas = [...(temConta ? [CONTA] : []), PREFERENCIAS, CONEXOES, BACKUP]
  const atual = abas.find((a) => a.id === pedida) ?? abas[0]

  return (
    <section aria-labelledby="configuracoes-titulo" className="max-w-[72rem]">
      <h1
        id="configuracoes-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Configurações
      </h1>

      {/* Com conta, o servidor guarda tudo (decisão 0058). */}
      {recusada && !temConta && (
        <section
          aria-labelledby="armazenamento-titulo"
          className="mt-8 flex max-w-[60ch] items-start gap-3 rounded-md border border-sulco-atual px-5 py-4"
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

      <div className="mt-6 border-b border-linha max-[760px]:mt-4">
        <Abas rotulo="Configurações" abas={abas} atual={atual.id} />
      </div>
      {/* Todas montadas: um envio ao Spotify em curso, ou o resultado dele, não
          se perde ao trocar de aba. */}
      {abas.map((a) => (
        <div
          key={a.id}
          role="tabpanel"
          id={a.idDoPainel}
          aria-labelledby={a.idDaAba}
          hidden={a !== atual}
        >
          {a === CONTA && (
            <>
              <SuaConta />
              <ComunidadeNaConta />
              <Sobre />
            </>
          )}
          {a === PREFERENCIAS && (
            <>
              <Aparencia />
              <OpiniaoPrimeiro />
              <AppEAvisos />
            </>
          )}
          {a === CONEXOES && (
            <>
              <SpotifyNasConfiguracoes />
              <OutrosSites />
            </>
          )}
          {a === BACKUP && <Backup />}
        </div>
      ))}
    </section>
  )
}

function Sobre() {
  return (
    <SecaoDasConfiguracoes id="sobre-titulo" titulo="Sobre">
      <p className="flex flex-wrap gap-x-6">
        {[
          { para: '/regras', nome: 'Regras da comunidade' },
          { para: '/privacidade', nome: 'Privacidade' },
          { para: '/fontes', nome: 'De onde vêm os dados' },
        ].map(({ para, nome }) => (
          <Link
            key={para}
            to={para}
            className={`inline-flex min-h-11 items-center ${LINK}`}
          >
            {nome}
          </Link>
        ))}
      </p>
    </SecaoDasConfiguracoes>
  )
}

const TEMAS: ReadonlyArray<{ tema: EscolhaDeTema; nome: string }> = [
  { tema: 'aparelho', nome: 'Do aparelho' },
  { tema: 'claro', nome: 'Claro' },
  { tema: 'escuro', nome: 'Escuro' },
]

/** O tema deste aparelho (decisão 0053). */
function Aparencia() {
  const atual = useTemaEscolhido()
  return (
    <SecaoDasConfiguracoes id="aparencia-titulo" titulo="Aparência">
      <fieldset className="min-w-0">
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
    </SecaoDasConfiguracoes>
  )
}

function OpiniaoPrimeiro() {
  const banco = useBanco()
  const avisar = useAvisar()
  const sempre = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('sempreMostrarCritica'))?.valor === true,
    [banco],
  )

  async function mudar(valor: boolean) {
    try {
      await guardarSempreMostrar(banco, valor)
    } catch {
      avisar({ texto: 'Não deu para guardar a escolha. Tente de novo.' })
    }
  }

  return (
    <SecaoDasConfiguracoes id="opiniao-titulo" titulo="Opinião primeiro">
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={sempre ?? false}
          disabled={sempre === undefined}
          aria-describedby="opiniao-texto"
          onChange={(e) => void mudar(e.target.checked)}
          className="mt-0.5 size-5 flex-none accent-destaque"
        />
        <span className="font-semibold">Sempre mostrar a crítica</span>
      </label>
      <p id="opiniao-texto" className="text-tinta-suave">
        Desligada, a crítica de cada disco só abre depois da sua escuta. Ligada,
        as notas e os prêmios de todos os discos já aparecem abertos.
      </p>
    </SecaoDasConfiguracoes>
  )
}

function OutrosSites() {
  return (
    <SecaoDasConfiguracoes id="outros-sites-titulo" titulo="Outros sites">
      <p>
        Já tem notas no Rate Your Music ou um histórico no Last.fm? Traga os
        discos pelo arquivo que eles exportam.
      </p>
      <Link to="/importar" className={`mt-4 ${BOTAO_SECUNDARIO}`}>
        Trazer as suas notas
      </Link>
    </SecaoDasConfiguracoes>
  )
}

function Backup() {
  const banco = useBanco()
  const baixarBackup = useBaixarBackup()
  const [mensagem, setMensagem] = useState('')
  const [exportando, setExportando] = useState(false)
  // null: nunca exportou; undefined: o banco ainda não respondeu.
  const ultima = useLiveQuery(async () => {
    const valor = (await banco.configuracoes.get('ultimaExportacao'))?.valor
    return typeof valor === 'string' ? valor : null
  }, [banco])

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
    <>
      <SecaoDasConfiguracoes id="exportar-titulo" titulo="Guardar uma cópia">
        <p>
          Um arquivo JSON com tudo o que você registrou: escutas, notas,
          resenhas, situações, ♥, listas, jornadas e os artistas que quer ouvir.
          As capas e os dados dos discos não entram: a Discoteca os busca de
          novo.
        </p>
        {ultima !== undefined && (
          <p className="mt-2 text-tinta-suave">
            {ultima
              ? `Último backup: ${formatarData(hojeLocal(new Date(ultima)))}.`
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
      </SecaoDasConfiguracoes>
      <SecaoDasConfiguracoes id="importar-titulo" titulo="Recuperar um backup">
        <ImportarBackup />
      </SecaoDasConfiguracoes>
    </>
  )
}
