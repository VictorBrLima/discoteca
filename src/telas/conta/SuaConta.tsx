// Configurações › Sua conta (Fase 8, docs/fase-8.md, F8-3): quem está dentro,
// como anda a sincronização, sair deste navegador e apagar a conta. Exportar
// é o backup, logo abaixo.

import { useState } from 'react'
import { Confirmar } from '../../componentes/Confirmar'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { Iniciais } from '../../componentes/Iniciais'
import { useConta, useSincronizacao } from '../../conta/useConta'
import type { EstadoDoSincronizador } from '../../conta/sincronizador'
import { useAmbiente } from '../../contextoAmbiente'
import { ComunidadeNaConta } from '../comunidade/ComunidadeNaConta'

function textoDa({ situacao, ultimaEm }: EstadoDoSincronizador): string {
  const hora = ultimaEm?.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  switch (situacao) {
    case 'sincronizando':
      return 'Sincronizando…'
    case 'sem-rede':
      return 'Sem internet: o que você registrar sobe quando a conexão voltar.'
    case 'erro':
      return hora
        ? `A última sincronização falhou; a anterior foi às ${hora}. A Discoteca tenta de novo sozinha.`
        : 'A sincronização falhou. A Discoteca tenta de novo sozinha.'
    default:
      return hora ? `Tudo sincronizado às ${hora}.` : 'Tudo sincronizado.'
  }
}

export function SuaConta() {
  const conta = useConta()
  const estado = useSincronizacao()
  const { nome: ambiente } = useAmbiente()
  const [pergunta, setPergunta] = useState<'sair' | 'apagar' | null>(null)
  const [mensagem, setMensagem] = useState('')
  const [ocupado, setOcupado] = useState(false)
  if (!conta) return null
  const { usuario } = conta

  async function sair(mesmoSemSincronizar = false) {
    setOcupado(true)
    setMensagem('')
    try {
      if (!(await conta!.sair(mesmoSemSincronizar))) setPergunta('sair')
    } catch {
      setMensagem('Não deu para sair. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  async function apagar() {
    try {
      await conta!.apagar()
    } catch {
      setMensagem(
        'Não deu para apagar a conta. Confira a conexão e tente de novo.',
      )
    }
  }

  return (
    <section
      aria-labelledby="conta-titulo"
      className="mt-10 max-w-[60ch] max-[760px]:mt-8"
    >
      <h2 id="conta-titulo" className="tipo-headline">
        Sua conta
      </h2>
      <div className="mt-4 flex items-center gap-4">
        {usuario.foto ? (
          <img
            src={usuario.foto}
            alt=""
            referrerPolicy="no-referrer"
            className="size-12 flex-none rounded-full bg-superficie object-cover"
          />
        ) : (
          <Iniciais
            texto={usuario.nome ?? usuario.email ?? '?'}
            redondo
            className="size-12 flex-none"
          />
        )}
        <div className="min-w-0">
          {usuario.nome && <p className="font-semibold">{usuario.nome}</p>}
          <p className="break-all text-tinta-suave">{usuario.email}</p>
        </div>
      </div>
      <p role="status" className="mt-4 min-h-6 text-tinta-suave">
        {textoDa(estado)}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={estado.situacao === 'sincronizando'}
          onClick={() => void conta.sincronizador.agora()}
          className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
        >
          Sincronizar agora
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => void sair()}
          className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
        >
          Sair
        </button>
        <button
          type="button"
          onClick={() => setPergunta('apagar')}
          className="inline-flex min-h-11 items-center px-1 tipo-rotulo text-erro hover:underline"
        >
          Apagar a conta
        </button>
      </div>
      <p className="mt-3 text-tinta-suave">
        Sair apaga a cópia deste navegador; tudo continua na conta.
      </p>
      {mensagem && (
        <p role="alert" className="mt-3 font-semibold">
          {mensagem}
        </p>
      )}
      <ComunidadeNaConta />

      {pergunta === 'sair' && (
        <Confirmar
          titulo="Sair sem sincronizar?"
          confirmar="Sair mesmo assim"
          cancelar="Ficar"
          aoConfirmar={() => sair(true)}
          aoFechar={() => setPergunta(null)}
        >
          A sincronização não terminou. O que você registrou desde a última vez
          ainda não subiu e se perde ao sair.
        </Confirmar>
      )}
      {pergunta === 'apagar' && (
        <Confirmar
          titulo="Apagar a conta?"
          confirmar="Apagar para sempre"
          cancelar="Cancelar"
          aoConfirmar={apagar}
          aoFechar={() => setPergunta(null)}
        >
          {ambiente === 'prd'
            ? 'Apaga a conta, tudo o que você registrou e o que publicou na comunidade, neste e nos outros aparelhos. Não tem como desfazer: se quiser guardar, exporte o backup antes.'
            : 'No QA, apaga só os dados de testes deste ambiente; a conta continua valendo para a Discoteca. Não tem como desfazer.'}
        </Confirmar>
      )}
    </section>
  )
}
