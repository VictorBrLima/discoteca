// A volta do backup (histórias 85 e 86, decisão 0030): escolher, conferir o
// arquivo inteiro, confirmar, baixar uma cópia do estado atual e só então
// trocar tudo.

import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { baixarArquivo } from '../componentes/baixarArquivo'
import { Confirmar } from '../componentes/Confirmar'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import {
  exportarBackup,
  importarBackup,
  temRegistros,
  type Backup,
} from '../dados/backup'
import { useBanco } from '../dados/contextoBanco'
import { BackupInvalido, lerBackup } from '../dados/validarBackup'
import { formatarData } from '../dominio/datas'
import { hojeLocal } from '../dominio/registro'

const quantos = (n: number, um: string, varios: string) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

/** "12 escutas, 40 discos na Biblioteca, 85 faixas com ♥ e 3 listas". */
const resumo = ({ dados }: Backup) =>
  new Intl.ListFormat('pt-BR').format([
    quantos(dados.escutas.length, 'escuta', 'escutas'),
    quantos(dados.jornadas.length, 'jornada', 'jornadas'),
    quantos(dados.favoritas.length, 'faixa com ♥', 'faixas com ♥'),
    quantos(dados.listas.length, 'lista', 'listas'),
  ])

export function ImportarBackup() {
  const banco = useBanco()
  const arquivo = useRef<HTMLInputElement>(null)
  const temDados = useLiveQuery(() => temRegistros(banco), [banco])
  const [backup, setBackup] = useState<Backup>()
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean }>()

  async function escolher(escolhido: File | undefined) {
    if (!escolhido) return
    setMensagem(undefined)
    try {
      setBackup(lerBackup(await escolhido.text()))
    } catch (falha) {
      setMensagem({
        texto:
          falha instanceof BackupInvalido
            ? falha.message
            : 'Não deu para ler o arquivo. Seus dados não mudaram.',
        erro: true,
      })
    }
  }

  async function importar(novo: Backup) {
    try {
      if (await temRegistros(banco)) {
        const { nome, conteudo } = await exportarBackup(banco)
        baixarArquivo(
          nome.replace('.json', '-antes-de-importar.json'),
          conteudo,
        )
      }
      await importarBackup(banco, novo)
      setMensagem({ texto: `Backup importado: ${resumo(novo)}.`, erro: false })
    } catch {
      setMensagem({
        texto: 'Não deu para importar o backup. Seus dados não mudaram.',
        erro: true,
      })
    }
  }

  return (
    <>
      <p className="mt-8">
        Para voltar um backup, escolha o arquivo exportado por aqui. Ele
        substitui tudo o que está neste navegador.
      </p>
      <input
        ref={arquivo}
        type="file"
        accept="application/json,.json"
        aria-label="Arquivo de backup"
        className="sr-only"
        tabIndex={-1}
        onChange={(evento) => {
          void escolher(evento.target.files?.[0])
          // O mesmo arquivo pode ser escolhido de novo.
          evento.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => arquivo.current?.click()}
        className={`mt-4 ${BOTAO_SECUNDARIO}`}
      >
        Importar backup
      </button>
      <p
        role={mensagem?.erro ? 'alert' : 'status'}
        className={`mt-3 min-h-6 break-words ${mensagem?.erro ? 'text-erro' : 'text-tinta-suave'}`}
      >
        {mensagem?.texto}
      </p>
      {backup && (
        <Confirmar
          titulo="Substituir tudo por este backup?"
          confirmar="Substituir tudo"
          cancelar="Cancelar"
          aoConfirmar={() => importar(backup)}
          aoFechar={() => setBackup(undefined)}
        >
          <p>
            O backup de {formatarData(hojeLocal(new Date(backup.exportadoEm)))}{' '}
            tem {resumo(backup)}.
          </p>
          <p className="mt-2">
            {temDados
              ? 'O que está neste navegador sai. Antes, a Discoteca baixa uma cópia dele, para você poder voltar atrás.'
              : 'Não há registros neste navegador para perder.'}
          </p>
        </Confirmar>
      )}
    </>
  )
}
