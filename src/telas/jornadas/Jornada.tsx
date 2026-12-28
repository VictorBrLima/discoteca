// A página de uma jornada criada pela pessoa (decisão 0089), vista por quem a
// criou: o próximo disco e o caminho, na ordem dela ou na de lançamento.

import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_PRIMARIO } from '../../componentes/estilos'
import { IconeEditar } from '../../componentes/icones'
import type { DiscoDaJornadaPropria } from '../../dados/banco'
import {
  useJornadaPropria,
  type JornadaPropriaLida,
} from '../../dados/consultasDasJornadasProprias'
import { useRegistro } from '../../dados/contextoBanco'
import {
  creditoDaJornada,
  resumoDosDiscos,
  textoDaOrdem,
} from '../../dominio/jornadasProprias'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { JORNADAS_ACIMA } from '../acima'
import {
  BotaoCompartilharJornada,
  CopiarLinkDaJornada,
} from './BotaoCompartilharJornada'
import { JornadaNaoEncontrada } from './JornadaNaoEncontrada'
import { DiscoEmDestaque, PaginaDaJornada } from './PaginaDaJornada'

/** Some a jornada inteira, e a tela muda: o Desfazer fica mais tempo. */
const DURACAO_AO_APAGAR = 10_000

export function JornadaPropria() {
  const { id = '' } = useParams()
  // A key volta à ordem da jornada quando só ela muda.
  return <Tela key={id} id={id} />
}

function Tela({ id }: { id: string }) {
  const lida = useJornadaPropria(id)
  // Entre apagar e trocar de tela, a jornada já não existe: não é um erro.
  const [apagando, setApagando] = useState(false)
  const sumiu = lida === null && !apagando
  useTituloDaPagina(sumiu ? 'Jornada não encontrada' : lida?.jornada.nome)
  if (sumiu)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <JornadaNaoEncontrada />
      </div>
    )
  if (!lida) return <h1 className="sr-only">Jornada</h1>
  return <Conteudo lida={lida} aoApagar={setApagando} />
}

function Conteudo({
  lida: { jornada, progresso },
  aoApagar,
}: {
  lida: JornadaPropriaLida
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const acima = JORNADAS_ACIMA

  async function apagar() {
    aoApagar(true)
    try {
      const desfazer = await registro.apagarJornadaPropria(jornada.id)
      // Substitui o endereço: o Voltar não leva a uma jornada que não existe.
      void navegar(acima.para, { replace: true })
      avisar({
        texto: `Jornada ${jornada.nome} apagada.`,
        desfazer,
        muda: [`jornada-propria:${jornada.id}`],
        duracao: DURACAO_AO_APAGAR,
      })
    } catch {
      aoApagar(false)
      avisar({ texto: 'Não deu para apagar a jornada. Tente de novo.' })
    }
  }

  return (
    <PaginaDaJornada
      acima={acima}
      nome={jornada.nome}
      descricao={jornada.descricao}
      meta={`${resumoDosDiscos(progresso.discos)} · ${creditoDaJornada(jornada)}`}
      discos={progresso.discos}
      estados={progresso.estados}
      acoes={
        jornada.de ? (
          <CopiarLinkDaJornada nome={jornada.nome} codigo={jornada.de.codigo} />
        ) : (
          <>
            <Link
              to={`/jornadas/${jornada.id}/editar`}
              className={`no-underline ${BOTAO_PRIMARIO}`}
            >
              <IconeEditar className="size-[18px]" />
              Editar jornada
            </Link>
            <BotaoCompartilharJornada jornada={jornada} />
          </>
        )
      }
      discoDaVez={
        <DiscoDaVez
          disco={progresso.proximo}
          ouvidos={progresso.ouvidos}
          total={progresso.total}
        />
      }
      propria={jornada.ordem === 'propria'}
      ordem={textoDaOrdem(jornada)}
      voltarAOrdem={
        jornada.de
          ? `Voltar à ordem de ${jornada.de.autor}`
          : 'Voltar à minha ordem'
      }
    >
      <button
        type="button"
        onClick={() => void apagar()}
        className="mt-10 -ml-3 inline-flex min-h-11 items-center rounded-md px-3 tipo-rotulo text-erro transition-colors hover:bg-superficie"
      >
        Apagar jornada
      </button>
    </PaginaDaJornada>
  )
}

/** O próximo da jornada; sem nenhum, o que já foi ouvido. */
function DiscoDaVez({
  disco,
  ouvidos,
  total,
}: {
  disco: DiscoDaJornadaPropria | null
  ouvidos: number
  total: number
}) {
  if (!disco)
    return (
      <div>
        <h2 className="tipo-headline">
          {ouvidos === total ? 'Jornada completa' : 'Nenhum disco à espera'}
        </h2>
        <p className="mt-2 text-tinta-suave">
          Você ouviu {ouvidos} de {total} discos.
        </p>
      </div>
    )
  return (
    <DiscoEmDestaque
      disco={disco}
      situacao={
        ouvidos === 0
          ? 'Comece por este'
          : `O próximo, com ${ouvidos} de ${total} ouvidos`
      }
    />
  )
}
