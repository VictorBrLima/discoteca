// O que abre quem recebe o link de uma jornada (decisão 0107), com ou sem conta:
// um convite, com o primeiro disco, o caminho e o Começar.

import { useQuery } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_FANTASMA, BOTAO_PRIMARIO, LINK } from '../../componentes/estilos'
import { IconeCadeado } from '../../componentes/icones'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import type { JornadaRecebida } from '../../conta/jornadas'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useConta } from '../../conta/useConta'
import { useExigirConta, useVisitante } from '../../conta/useVisitante'
import { useBanco, useRegistro } from '../../dados/contextoBanco'
import {
  codigoDoLink,
  discosNaOrdem,
  resumoDosDiscos,
  textoDaOrdem,
} from '../../dominio/jornadasProprias'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BUSCAR_ACIMA } from '../acima'
import { DialogoDeDenuncia } from '../comunidade/AcoesNaComunidade'
import { RAIZ } from '../comunidade/useConversa'
import { CopiarLinkDaJornada } from './BotaoCompartilharJornada'
import { DiscoEmDestaque, PaginaDaJornada } from './PaginaDaJornada'
import { useServicoDeJornadas } from './useJornadasPublicas'

export function JornadaDoLink() {
  const [busca] = useSearchParams()
  const codigo = codigoDoLink(busca.get('ver'))
  // A key volta à ordem da jornada quando só ela muda.
  return <Tela key={codigo} codigo={codigo} />
}

function Tela({ codigo }: { codigo: string | null }) {
  const conta = useConta()
  const servico = useServicoDeJornadas()
  const consulta = useQuery({
    // Quem entra pode ver o que, sem conta, estava fechado.
    // Dentro da Comunidade: bloquear quem criou a fecha.
    queryKey: [RAIZ, 'jornada-do-link', codigo, conta?.usuario.id ?? null],
    queryFn: () => servico!.abrir(codigo!),
    enabled: servico !== undefined && codigo !== null,
    staleTime: 60_000,
  })
  const { comecar, comecando } = useComecar()
  useAoEntrar('jornada-recebida', ({ recebida }) => {
    if (recebida.codigo !== codigo) return false
    // Lida sem conta, ela não dizia se é de quem acabou de entrar.
    void servico!
      .abrir(recebida.codigo)
      .catch(() => null)
      .then((atual) =>
        comecar(atual && atual !== 'restrita' ? atual : recebida),
      )
  })

  const { data } = consulta
  const naoHa = !servico || !codigo || data === null
  useTituloDaPagina(
    naoHa
      ? 'Jornada não encontrada'
      : data === 'restrita'
        ? 'Jornada fechada'
        : data?.jornada.nome,
  )
  if (data && data !== 'restrita')
    return (
      <Convite
        recebida={data}
        comecando={comecando}
        aoComecar={() => void comecar(data)}
      />
    )
  return (
    <div className="conteudo pt-12 max-[760px]:pt-8">
      {naoHa ? (
        <NaoEncontrado
          titulo="Jornada não encontrada"
          texto="Quem criou pode ter fechado ou apagado a jornada, ou o link está incompleto."
          volta={BUSCAR_ACIMA}
        />
      ) : data === 'restrita' ? (
        <Fechada />
      ) : (
        <>
          <h1 tabIndex={-1} className="tipo-headline outline-none">
            Jornada
          </h1>
          {consulta.isError ? (
            <NaoCarregou oQue="esta jornada" consultas={[consulta]} />
          ) : (
            <p role="status" className="mt-3 text-tinta-suave">
              Carregando…
            </p>
          )}
        </>
      )}
    </div>
  )
}

/** Guarda a cópia na conta e leva a ela; sem conta, a pede antes. */
function useComecar() {
  const registro = useRegistro()
  const exigirConta = useExigirConta()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const [comecando, setComecando] = useState(false)

  async function comecar(recebida: JornadaRecebida) {
    if (
      exigirConta('começar esta jornada', {
        tipo: 'jornada-recebida',
        recebida,
      })
    )
      return
    if (recebida.origem) {
      void navegar(`/jornadas/${recebida.origem}`)
      return
    }
    setComecando(true)
    try {
      const { id } = await registro.comecarJornadaRecebida(recebida.jornada, {
        codigo: recebida.codigo,
        autor: recebida.autor,
      })
      avisar({ texto: 'Jornada começada. Ela já está no seu Início.' })
      void navegar(`/jornadas/${id}`)
    } catch {
      avisar({ texto: 'Não deu para começar a jornada. Tente de novo.' })
      setComecando(false)
    }
  }
  return { comecar, comecando }
}

function Convite({
  recebida: { codigo, autor, arroba, origem, temNotas, jornada },
  comecando,
  aoComecar,
}: {
  recebida: JornadaRecebida
  comecando: boolean
  aoComecar: () => void
}) {
  const banco = useBanco()
  // A minha: a que criei ou a cópia que já comecei.
  const minha = useLiveQuery(
    async () =>
      origem ??
      (
        await banco.jornadasProprias
          .filter((j) => j.de?.codigo === codigo)
          .first()
      )?.id ??
      null,
    [banco, origem, codigo],
  )
  const discos = discosNaOrdem(jornada)
  return (
    <PaginaDaJornada
      nome={jornada.nome}
      descricao={jornada.descricao}
      meta={`${resumoDosDiscos(discos)} · Jornada de ${autor}`}
      discos={discos}
      acoes={
        <>
          {minha ? (
            <Link
              to={`/jornadas/${minha}`}
              className={`no-underline ${BOTAO_PRIMARIO}`}
            >
              {origem ? 'Abrir a sua jornada' : 'Continuar esta jornada'}
            </Link>
          ) : (
            <button
              type="button"
              disabled={comecando}
              onClick={aoComecar}
              className={BOTAO_PRIMARIO}
            >
              Começar esta jornada
            </button>
          )}
          <CopiarLinkDaJornada nome={jornada.nome} codigo={codigo} />
        </>
      }
      discoDaVez={
        <DiscoEmDestaque disco={discos[0]} situacao="Comece por este" />
      }
      propria={jornada.ordem === 'propria'}
      ordem={textoDaOrdem(jornada, false)}
      voltarAOrdem={`Voltar à ordem de ${autor}`}
    >
      {temNotas && !origem && (
        <p className="mt-10 flex items-start gap-3 rounded-md border border-dashed border-contorno p-4 text-sm text-tinta-suave">
          <IconeCadeado className="size-5 flex-none text-tinta" />
          <span className="min-w-0 break-words">
            <b className="font-semibold text-tinta">
              As notas de {autor} estão escondidas.
            </b>{' '}
            Cada uma abre quando você ouvir o disco.
          </span>
        </p>
      )}
      {!origem && (
        <DeOutraPessoa codigo={codigo} autor={autor} arroba={arroba} />
      )}
    </PaginaDaJornada>
  )
}

/** No fim da página: quem criou e o Denunciar, que pede a conta (0110). */
function DeOutraPessoa({
  codigo,
  autor,
  arroba,
}: Pick<JornadaRecebida, 'codigo' | 'autor' | 'arroba'>) {
  const servico = useServicoDeJornadas()
  const visitante = useVisitante()
  const [denunciando, setDenunciando] = useState(false)
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-4">
      {arroba && (
        <Link
          to={`/pessoa/${arroba}`}
          className={`${LINK} inline-flex min-h-11 items-center break-words`}
        >
          Ver o perfil de {autor}
        </Link>
      )}
      <button
        type="button"
        onClick={() =>
          visitante
            ? visitante.pedirConta('denunciar esta jornada')
            : setDenunciando(true)
        }
        className={BOTAO_FANTASMA}
      >
        Denunciar esta jornada
      </button>
      {denunciando && servico && (
        <DialogoDeDenuncia
          sobre="esta jornada"
          depois={
            arroba
              ? 'A denúncia vai ser lida; se quiser parar de ver essa pessoa, bloqueie no perfil dela.'
              : 'A denúncia vai ser lida.'
          }
          aoEnviar={(motivo, detalhe) =>
            servico.denunciar(codigo, motivo, detalhe)
          }
          aoFechar={() => setDenunciando(false)}
        />
      )}
    </div>
  )
}

function Fechada() {
  const visitante = useVisitante()
  return (
    <>
      <h1 tabIndex={-1} className="tipo-headline outline-none">
        Esta jornada é só para algumas pessoas
      </h1>
      <p className="mt-3 max-w-[60ch]">
        Quem criou deixou a jornada aberta só para quem segue na Discoteca.
        {visitante && ' Se for o seu caso, entre na sua conta para ver.'}
      </p>
      {visitante ? (
        <button
          type="button"
          onClick={() => visitante.pedirConta()}
          className={`mt-5 ${BOTAO_PRIMARIO}`}
        >
          Entrar
        </button>
      ) : (
        <Link to="/" className={`mt-5 no-underline ${BOTAO_PRIMARIO}`}>
          Ir para o Início
        </Link>
      )}
    </>
  )
}
