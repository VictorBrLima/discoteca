// O vai e vem da abertura do app instalado (decisão 0105): aparece sem conta,
// espera o login terminar e conclui o que a pessoa escolheu nela.

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import {
  intencaoGuardada,
  type Intencao,
  type JornadaAComecar,
} from '../../conta/intencao'
import type { IntencaoPendente } from '../../conta/useAoEntrar'
import { useSincronizacao } from '../../conta/useConta'
import { useVisitante } from '../../conta/useVisitante'
import { useAmbiente } from '../../contextoAmbiente'
import type { BancoDoUsuario } from '../../dados/banco'
import { useBanco, useRegistro } from '../../dados/contextoBanco'
import {
  cabeAbertura,
  comoApp,
  lerRascunho,
  marcarAberturaVista,
} from './estado'

/**
 * `telas`: a animação e as telas, sem conta. `esperando`: o login terminou e a
 * conta ainda está chegando. `escolha`: já com a conta, só a escolha dos
 * artistas. null: o app.
 */
export type Etapa = 'telas' | 'esperando' | 'escolha' | null

/** Sem a primeira sincronização até aqui, o app abre e ela segue por trás. */
export const ESPERA_DA_CONTA_MS = 12_000
/** Com a conta já aqui e nada a concluir (outra aba concluiu), não espera. */
const SEM_NADA_A_CONCLUIR_MS = 1000

const DA_ABERTURA: ReadonlySet<Intencao['tipo'] | null> = new Set([
  'jornadas',
  'escolher-artistas',
] as const)

const contaVazia = async (banco: BancoDoUsuario) =>
  (await banco.escutas.count()) +
    (await banco.jornadas.count()) +
    (await banco.jornadasProprias.count()) ===
  0

export function useAbertura(pendente: IntencaoPendente | null) {
  const ambiente = useAmbiente()
  const visitante = useVisitante()
  const banco = useBanco()
  const registro = useRegistro()
  const avisar = useAvisar()
  const { pathname, search } = useLocation()
  const semConta = visitante !== null
  const chegou = useSincronizacao().primeira !== undefined

  const aoChegarAConta = (): Etapa =>
    comoApp(ambiente) && DA_ABERTURA.has(intencaoGuardada(ambiente))
      ? 'esperando'
      : null
  const [etapa, setEtapa] = useState<Etapa>(() =>
    semConta
      ? cabeAbertura(ambiente, { pathname, search })
        ? 'telas'
        : null
      : aoChegarAConta(),
  )
  const [estavaSemConta, setEstavaSemConta] = useState(semConta)
  if (estavaSemConta !== semConta) {
    setEstavaSemConta(semConta)
    setEtapa(semConta ? null : aoChegarAConta())
  }

  function fechar() {
    marcarAberturaVista(ambiente)
    setEtapa(null)
  }

  async function salvar(jornadas: readonly JornadaAComecar[]) {
    try {
      for (const jornada of jornadas) await registro.comecarJornada(jornada)
    } catch {
      avisar({ texto: 'Não deu para salvar as jornadas. Tente de novo.' })
      setEtapa('escolha')
      return
    }
    avisar({
      texto:
        jornadas.length === 1
          ? `Jornada de ${jornadas[0].nome} salva.`
          : `${jornadas.length} jornadas salvas.`,
    })
    fechar()
  }

  /** O app já abriu sem esperar: a escolha não pode cobrir a tela depois. */
  const seguiuSemEsperar = useRef(false)
  useEffect(() => {
    if (etapa !== 'esperando') return
    const relogio = setTimeout(
      () => {
        seguiuSemEsperar.current = true
        setEtapa(null)
      },
      chegou && !pendente ? SEM_NADA_A_CONCLUIR_MS : ESPERA_DA_CONTA_MS,
    )
    return () => clearTimeout(relogio)
  }, [etapa, chegou, pendente])

  const concluir = useEffectEvent(async (vez: IntencaoPendente) => {
    const { intencao } = vez
    if (vez.feita || !DA_ABERTURA.has(intencao.tipo)) return
    vez.feita = true
    // A abertura já contou o que as páginas depois do cadastro contam.
    await banco.configuracoes
      .put({ chave: 'boasVindas', valor: true })
      .catch(() => undefined)
    if (intencao.tipo === 'jornadas') return salvar(intencao.jornadas)
    const escolheu = (lerRascunho(ambiente)?.artistas.length ?? 0) > 0
    const falta = escolheu || (await contaVazia(banco).catch(() => false))
    if (falta && !seguiuSemEsperar.current) setEtapa('escolha')
    else fechar()
  })
  useEffect(() => {
    // Fora do efeito, para não renderizar em cascata.
    if (pendente) queueMicrotask(() => void concluir(pendente))
  }, [pendente])

  return { etapa: pathname === '/' ? etapa : null, fechar, salvar }
}
