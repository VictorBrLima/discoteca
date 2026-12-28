// Criar e editar uma jornada (decisão 0089): nome, discos e ordem. A mesma tela
// serve às duas; editar abre na ordem. Só Guardar jornada grava.

import { useEffect, useId, useRef, useState } from 'react'
import {
  Navigate,
  useBeforeUnload,
  useBlocker,
  useNavigate,
  useParams,
} from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { useCaminho } from '../../componentes/caminho'
import { Confirmar } from '../../componentes/Confirmar'
import {
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
} from '../../componentes/estilos'
import { useJornadaPropria } from '../../dados/consultasDasJornadasProprias'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import { contarOsDiscos } from '../../dominio/colecoes'
import {
  alternarDisco,
  conferirJornada,
  discosNaOrdem,
  LIMITES_DA_JORNADA,
  type DadosDaJornada,
} from '../../dominio/jornadasProprias'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { GradeDaOrdem } from './GradeDaOrdem'
import { JornadaNaoEncontrada } from './JornadaNaoEncontrada'
import { PassoDosDiscos } from './PassoDosDiscos'

const PASSOS = [
  { id: 'nome', nome: 'Nome', titulo: 'Que história você quer contar?' },
  { id: 'discos', nome: 'Discos', titulo: 'Quais discos entram?' },
  { id: 'ordem', nome: 'Ordem', titulo: 'A ordem está boa?' },
] as const

const EM_BRANCO: DadosDaJornada = { nome: '', discos: [], ordem: 'lancamento' }

export function NovaJornada() {
  useTituloDaPagina('Nova jornada')
  return <Formulario titulo="Nova jornada" inicial={EM_BRANCO} />
}

export function EditarJornada() {
  const { id = '' } = useParams()
  // A key recomeça o rascunho quando só a jornada muda.
  return <Edicao key={id} id={id} />
}

function Edicao({ id }: { id: string }) {
  const lida = useJornadaPropria(id)
  useTituloDaPagina(lida === null ? 'Jornada não encontrada' : 'Editar jornada')
  if (lida === undefined) return <h1 className="sr-only">Editar jornada</h1>
  if (lida === null) return <JornadaNaoEncontrada />
  // A de outra pessoa não se edita: o crédito e a ordem deixariam de ser dela.
  if (lida.jornada.de) return <Navigate to={`/jornadas/${id}`} replace />
  return <Formulario titulo="Editar jornada" inicial={lida.jornada} id={id} />
}

function Formulario({
  titulo,
  inicial,
  id,
}: {
  titulo: string
  inicial: DadosDaJornada
  /** De uma jornada que já existe. */
  id?: string
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const { anterior } = useCaminho()
  const campos = useId()
  // A leitura do banco troca o objeto a cada escuta: vale o da chegada.
  const [partida] = useState(inicial)
  const [rascunho, setRascunho] = useState(partida)
  const [passo, setPasso] = useState(id === undefined ? 0 : 2)
  const [erro, setErro] = useState('')
  const [guardando, setGuardando] = useState(false)
  const tituloDoPasso = useRef<HTMLHeadingElement>(null)
  const passoVisto = useRef(passo)
  const mudar = (mudanca: Partial<DadosDaJornada>) => {
    setErro('')
    setRascunho((atual) => ({ ...atual, ...mudanca }))
  }

  // Trocou o passo, trocou a tela: o foco vai ao título dela.
  useEffect(() => {
    if (passoVisto.current === passo) return
    passoVisto.current = passo
    tituloDoPasso.current?.focus()
  }, [passo])

  const { saida, sairSemPerguntar } = useSaida({
    mudou: rascunho !== partida,
    // O Voltar do navegador volta um passo, como o da tela.
    voltarUmPasso:
      id === undefined && passo > 0 ? () => setPasso(passo - 1) : undefined,
  })

  async function guardar() {
    const conferida = conferirJornada(rascunho)
    if ('recusa' in conferida) {
      setErro(conferida.recusa)
      setPasso(PASSOS.findIndex((p) => p.id === conferida.onde))
      return
    }
    setGuardando(true)
    try {
      const { jornada, desfazer } = await registro.guardarJornadaPropria(
        conferida.dados,
        id,
      )
      sairSemPerguntar()
      // Quem veio da página da jornada volta a ela, sem repeti-la no caminho.
      if (id !== undefined && anterior) void navegar(-1)
      else void navegar(`/jornadas/${jornada.id}`, { replace: true })
      avisar({
        texto:
          id === undefined
            ? `Jornada ${jornada.nome} criada.`
            : 'Jornada guardada.',
        // Criar não se desfaz por aqui: a página dela sumiria com a pessoa lá.
        ...(id !== undefined && { desfazer }),
        muda: [`jornada-propria:${jornada.id}`],
      })
    } catch (falha) {
      setGuardando(false)
      setErro(
        textoDaFalha(falha, 'Não deu para guardar a jornada. Tente de novo.'),
      )
    }
  }

  const { discos } = rascunho
  const atual = PASSOS[passo]
  return (
    <section aria-labelledby={`${campos}-titulo`}>
      <h1
        id={`${campos}-titulo`}
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        {titulo}
      </h1>
      <nav aria-label="Passos" className="mt-7 max-w-[760px]">
        <ol className="flex gap-1.5">
          {PASSOS.map((p, i) => (
            <li key={p.id} className="flex-1">
              <button
                type="button"
                aria-current={i === passo ? 'step' : undefined}
                onClick={() => {
                  setErro('')
                  setPasso(i)
                }}
                className={`min-h-11 w-full border-t-[3px] pt-2.5 text-left tipo-rotulo transition-colors hover:text-tinta ${
                  i === passo
                    ? 'border-destaque text-tinta'
                    : i < passo
                      ? 'border-tinta text-tinta'
                      : 'border-linha text-tinta-suave'
                }`}
              >
                {i + 1}. {p.nome}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <form
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault()
          if (passo < 2) {
            setErro('')
            setPasso(passo + 1)
          } else void guardar()
        }}
        className="mt-7"
      >
        <h2
          ref={tituloDoPasso}
          tabIndex={-1}
          className="scroll-mt-36 tipo-headline outline-none"
        >
          {atual.titulo}
        </h2>
        {erro && (
          <p role="alert" className="mt-3 font-semibold text-erro">
            {erro}
          </p>
        )}
        <div className={`mt-5 ${passo < 2 ? 'max-w-[760px]' : ''}`}>
          {atual.id === 'nome' && (
            <div className="grid gap-5">
              <label className="block font-semibold">
                Nome da jornada
                <input
                  type="text"
                  autoComplete="off"
                  maxLength={LIMITES_DA_JORNADA.nome}
                  value={rascunho.nome}
                  onChange={(e) => mudar({ nome: e.target.value })}
                  className={`mt-1.5 font-normal ${CAMPO}`}
                />
              </label>
              <label className="block font-semibold">
                Para quem é (opcional)
                <textarea
                  rows={3}
                  maxLength={LIMITES_DA_JORNADA.descricao}
                  value={rascunho.descricao ?? ''}
                  onChange={(e) => mudar({ descricao: e.target.value })}
                  className="mt-1.5 block w-full resize-y rounded-md border border-contorno bg-fundo px-3 py-2.5 font-normal focus:border-destaque"
                />
              </label>
            </div>
          )}
          {atual.id === 'discos' && (
            <PassoDosDiscos
              discos={discos}
              aoAlternar={(disco) => {
                setErro('')
                // Pelo rascunho de agora: o disco pode ter vindo da rede.
                setRascunho((r) => ({ ...r, discos: alternarDisco(r, disco) }))
              }}
            />
          )}
          {atual.id === 'ordem' &&
            (discos.length === 0 ? (
              <p className="text-tinta-suave">
                Nenhum disco na jornada ainda. Escolha os discos no passo 2.
              </p>
            ) : (
              <PassoDaOrdem rascunho={rascunho} aoMudar={mudar} />
            ))}
        </div>
        {/* As listas são longas: os botões ficam à vista. */}
        <div
          className={`mt-7 flex flex-wrap items-center gap-3 ${
            passo > 0
              ? `sticky bottom-(--barra) -mx-1 px-1 z-20 border-t border-linha bg-fundo py-3 ${atual.id === 'discos' ? 'max-w-[760px]' : ''}`
              : ''
          }`}
        >
          {atual.id === 'discos' && (
            <p role="status" className="mr-auto font-semibold tabular-nums">
              {discos.length === 0
                ? 'Nenhum disco escolhido'
                : `${contarOsDiscos(discos.length)} ${discos.length === 1 ? 'escolhido' : 'escolhidos'}`}
            </p>
          )}
          {passo > 0 && (
            <button
              type="button"
              onClick={() => {
                setErro('')
                setPasso(passo - 1)
              }}
              className={BOTAO_SECUNDARIO}
            >
              Voltar
            </button>
          )}
          <button type="submit" disabled={guardando} className={BOTAO_PRIMARIO}>
            {passo < 2 ? 'Continuar' : 'Guardar jornada'}
          </button>
        </div>
      </form>
      {saida}
    </section>
  )
}

function PassoDaOrdem({
  rascunho,
  aoMudar,
}: {
  rascunho: DadosDaJornada
  aoMudar: (mudanca: Partial<DadosDaJornada>) => void
}) {
  const propria = rascunho.ordem === 'propria'
  const discos = discosNaOrdem(rascunho)
  return (
    <div>
      <p>
        <span className="[@media(pointer:coarse)]:hidden">
          Arraste a capa, ou clique no número e digite.
        </span>
        <span className="hidden [@media(pointer:coarse)]:inline">
          Segure a capa e arraste, ou toque no número e digite.
        </span>
      </p>
      <div className="mt-3 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2.5">
        <p role="status" className="font-semibold">
          {propria ? 'Ordem escolhida por você' : 'Ordem de lançamento'}
        </p>
        {rascunho.montada && (
          <button
            type="button"
            onClick={() =>
              aoMudar({ ordem: propria ? 'lancamento' : 'propria' })
            }
            className={BOTAO_SECUNDARIO}
          >
            {propria ? 'Pôr na ordem de lançamento' : 'Voltar à minha ordem'}
          </button>
        )}
      </div>
      {propria && (
        <label className="mt-4 block max-w-[520px] font-semibold">
          Que ordem é esta? (opcional)
          <input
            type="text"
            autoComplete="off"
            placeholder="do mais fácil ao mais difícil"
            maxLength={LIMITES_DA_JORNADA.fraseDaOrdem}
            value={rascunho.fraseDaOrdem ?? ''}
            onChange={(e) => aoMudar({ fraseDaOrdem: e.target.value })}
            className={`mt-1.5 font-normal placeholder:text-tinta-suave ${CAMPO}`}
          />
        </label>
      )}
      <div className="mt-6">
        <GradeDaOrdem
          discos={discos}
          aoMudar={(novos) =>
            aoMudar({ discos: novos, ordem: 'propria', montada: true })
          }
          aoEscrever={(albumId, motivo) =>
            aoMudar({
              discos: rascunho.discos.map((d) =>
                d.albumId === albumId ? { ...d, motivo } : d,
              ),
            })
          }
        />
      </div>
    </div>
  )
}

/** Sair com o rascunho mudado pergunta antes. */
function useSaida({
  mudou,
  voltarUmPasso,
}: {
  mudou: boolean
  voltarUmPasso?: () => void
}) {
  const liberada = useRef(false)
  /** O bloqueio já respondido: ele demora um desenho para se desfazer. */
  const tratado = useRef<unknown>(undefined)
  // Decidido na hora de sair: depois de voltar o passo, a resposta seria outra.
  const [soUmPasso, setSoUmPasso] = useState(false)
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) => {
      const bloqueia =
        mudou &&
        !liberada.current &&
        currentLocation.pathname !== nextLocation.pathname
      if (bloqueia)
        setSoUmPasso(historyAction === 'POP' && voltarUmPasso !== undefined)
      return bloqueia
    },
  )
  useBeforeUnload((evento) => {
    if (mudou && !liberada.current) evento.preventDefault()
  })
  useEffect(() => {
    if (bloqueio.state !== 'blocked') {
      tratado.current = undefined
      return
    }
    if (!soUmPasso || tratado.current === bloqueio.location) return
    tratado.current = bloqueio.location
    bloqueio.reset()
    voltarUmPasso?.()
  }, [bloqueio, soUmPasso, voltarUmPasso])

  const saida = bloqueio.state === 'blocked' && !soUmPasso && (
    <Confirmar
      titulo="Sair sem guardar?"
      confirmar="Sair sem guardar"
      cancelar="Continuar aqui"
      aoConfirmar={async () => {
        liberada.current = true
        bloqueio.proceed?.()
      }}
      aoFechar={() => {
        if (!liberada.current) bloqueio.reset?.()
      }}
    >
      O que você mudou nesta jornada se perde.
    </Confirmar>
  )
  const sairSemPerguntar = () => {
    liberada.current = true
  }
  return { saida, sairSemPerguntar }
}
