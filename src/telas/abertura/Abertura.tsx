// A abertura do app instalado (decisão 0105): a marca se forma, quatro telas
// mostram o app e, na última, a pessoa escolhe os artistas que quer
// acompanhar. Cada um ganha a própria jornada, e todas se salvam juntas.

import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { JornadaAComecar } from '../../conta/intencao'
import { useVisitante } from '../../conta/useVisitante'
import { useAmbiente } from '../../contextoAmbiente'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { PARA_COMECAR_O_DIARIO } from '../apresentacao/irPara'
import { PartesDaMarca } from '../apresentacao/PartesDaMarca'
import { useSemMovimento } from '../apresentacao/rolagem'
import { useDiscografias } from '../artista/useDiscografia'
import './abertura.css'
import { guardarRascunho, lerRascunho, type ArtistaEscolhido } from './estado'
import { SuasJornadas } from './SuasJornadas'
import { Telas } from './Telas'
import { FINAL } from './conteudo'
import type { Etapa } from './useAbertura'

/** No histórico: o Voltar do aparelho leva das jornadas à escolha. */
const NAS_JORNADAS = { abertura: 'jornadas' }

interface Props {
  etapa: NonNullable<Etapa>
  aoFechar: () => void
  aoSalvar: (jornadas: readonly JornadaAComecar[]) => Promise<void>
}

export function Abertura(props: Props) {
  useTituloDaPagina('Boas-vindas')
  return props.etapa === 'esperando' ? <Esperando /> : <Passos {...props} />
}

function Passos({ etapa, aoFechar, aoSalvar }: Props) {
  const ambiente = useAmbiente()
  const visitante = useVisitante()
  const semMovimento = useSemMovimento()
  const navegar = useNavigate()
  const estado = useLocation().state as Partial<typeof NAS_JORNADAS> | null
  const soEscolha = etapa === 'escolha'
  const [guardado] = useState(() => lerRascunho(ambiente))
  const [tela, setTela] = useState(soEscolha ? FINAL : (guardado?.tela ?? 0))
  const [artistas, setArtistas] = useState<ArtistaEscolhido[]>(
    guardado?.artistas ?? [],
  )
  // Quem volta do login ou das jornadas não revê a animação.
  const [animar, setAnimar] = useState(!soEscolha && !guardado && !semMovimento)
  // Pedidas ao escolher: na tela seguinte, já estão chegando.
  const discografias = useDiscografias(artistas.map((a) => a.mbid))

  useEffect(() => {
    if (tela > 0 || artistas.length > 0)
      guardarRascunho(ambiente, { tela, artistas })
  }, [ambiente, tela, artistas])

  function alternar(artista: ArtistaEscolhido) {
    setArtistas((antes) =>
      antes.some((a) => a.mbid === artista.mbid)
        ? antes.filter((a) => a.mbid !== artista.mbid)
        : [
            ...antes,
            { mbid: artista.mbid, nome: artista.nome, foto: artista.foto },
          ],
    )
  }

  function salvar(jornadas: JornadaAComecar[]) {
    if (!visitante) return aoSalvar(jornadas)
    visitante.pedirConta(
      jornadas.length === 1
        ? 'salvar a sua jornada'
        : 'salvar as suas jornadas',
      { tipo: 'jornadas', jornadas },
    )
  }

  if (estado?.abertura === 'jornadas' && artistas.length > 0)
    return (
      <SuasJornadas
        artistas={artistas}
        discografias={discografias}
        aoTirar={alternar}
        aoVoltar={() => void navegar(-1)}
        aoSalvar={salvar}
      />
    )
  return (
    <Telas
      soEscolha={soEscolha}
      animar={animar}
      aoAbrir={() => setAnimar(false)}
      tela={tela}
      aoTrocarDeTela={setTela}
      artistas={artistas}
      aoAlternar={alternar}
      aoVerJornadas={() => {
        setAnimar(false)
        void navegar('/', { state: NAS_JORNADAS })
      }}
      aoCriarConta={() =>
        visitante?.pedirConta(PARA_COMECAR_O_DIARIO, {
          tipo: 'escolher-artistas',
        })
      }
      aoEntrar={() =>
        visitante?.pedirConta(undefined, { tipo: 'escolher-artistas' })
      }
      aoFechar={aoFechar}
    />
  )
}

/** Entre o login e a conta chegar: a marca no azul, sem o app piscar atrás. */
function Esperando() {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => titulo.current?.focus(), [])
  return (
    <main className="abertura abertura-espera">
      <span aria-hidden="true" className="marca">
        <PartesDaMarca />
      </span>
      <h1 ref={titulo} tabIndex={-1} className="tipo-corpo outline-none">
        Abrindo a sua conta…
      </h1>
    </main>
  )
}
