// Correções (docs/correcoes.md): o que você sugeriu e as respostas; para os
// adms de informações, a fila; para a pessoa dona, os adms e as denúncias.

import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Abas } from '../../componentes/Abas'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { BOTAO_FANTASMA, LINK } from '../../componentes/estilos'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { Vazio } from '../../componentes/Vazio'
import { Voltar } from '../../componentes/Voltar'
import {
  ACEITAS_PARA_SER_ADM,
  type EuNasCorrecoes,
} from '../../conta/correcoes'
import {
  useEuNasCorrecoes,
  useMarcarRespostasVistas,
  useMinhasCorrecoes,
} from '../../conta/useCorrecoes'
import { useConta } from '../../conta/useConta'
import { nomeDaCorrecao } from '../../dominio/correcoes'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Adms } from './Adms'
import { Denuncias } from './Denuncias'
import { Fila } from './Fila'
import { useQuantasDenuncias } from '../comunidade/useConversa'
import { LinhaDaCorrecao } from './LinhaDaCorrecao'
import { useFazer } from './useFazer'

type Aba = 'suas' | 'fila' | 'adms' | 'denuncias'

export function Correcoes() {
  useTituloDaPagina('Correções')
  const conta = useConta()
  const { aba } = useParams()
  const consulta = useEuNasCorrecoes()
  const { data: eu, isError } = consulta
  const denuncias = useQuantasDenuncias(eu)

  const abas: { id: Aba; nome: string }[] = [
    { id: 'suas', nome: 'As suas' },
    ...(eu?.papel
      ? [{ id: 'fila' as const, nome: comNumero('Fila', eu.naFila) }]
      : []),
    ...(eu?.papel === 'dono'
      ? [
          { id: 'adms' as const, nome: comNumero('Adms', eu.pedidos) },
          {
            id: 'denuncias' as const,
            nome: comNumero('Denúncias', denuncias),
          },
        ]
      : []),
  ]
  const atual = abas.find((a) => a.id === aba)?.id ?? 'suas'

  return (
    <section aria-labelledby="correcoes-titulo" className="max-w-[48rem]">
      <Voltar acima={{ para: '/comunidade', nome: 'Comunidade' }} />
      <h1
        id="correcoes-titulo"
        tabIndex={-1}
        className="mt-4 tipo-display outline-none"
      >
        Correções
      </h1>
      <p className="mt-3 max-w-[60ch] text-tinta-suave">
        Quem usa a Discoteca corrige e completa a Discoteca. Para sugerir, abra
        um disco e toque em Sugerir correção, no fim da página. Num artista com
        dados faltando, toque em Completar informações. Leia as{' '}
        <Link to="/regras" className={LINK}>
          regras da comunidade
        </Link>
        .
      </p>
      {!conta ? (
        <div className="mt-6">
          <Vazio
            titulo="As correções precisam da conta"
            texto="Entre com a sua conta para sugerir e acompanhar correções."
          />
        </div>
      ) : isError ? (
        <NaoCarregou
          oQue="as correções"
          consultas={[consulta]}
          className="mt-6"
        />
      ) : !eu ? (
        <EscolhendoODisco texto="Carregando…" className="py-8" />
      ) : (
        <>
          {abas.length > 1 && (
            <div className="mt-8 border-b border-linha">
              <Abas
                rotulo="Correções"
                abas={abas.map(({ id, nome }) => ({
                  id,
                  nome,
                  endereco: id === 'suas' ? '/correcoes' : `/correcoes/${id}`,
                  idDaAba: `correcoes-aba-${id}`,
                  idDoPainel: 'correcoes-painel',
                }))}
                atual={atual}
              />
            </div>
          )}
          <div
            {...(abas.length > 1
              ? {
                  role: 'tabpanel',
                  id: 'correcoes-painel',
                  'aria-labelledby': `correcoes-aba-${atual}`,
                }
              : {})}
            className="mt-6"
          >
            {atual === 'suas' && <AsSuas eu={eu} />}
            {atual === 'fila' && <Fila />}
            {atual === 'adms' && <Adms />}
            {atual === 'denuncias' && <Denuncias />}
          </div>
        </>
      )}
    </section>
  )
}

const comNumero = (nome: string, n: number) => (n > 0 ? `${nome} (${n})` : nome)

function AsSuas({ eu }: { eu: EuNasCorrecoes }) {
  const consulta = useMinhasCorrecoes()
  const { data, isError } = consulta
  const { fazer, ocupado } = useFazer()
  const marcar = useMarcarRespostasVistas()
  // Abrir a lista marca as respostas mostradas como vistas.
  const maisNova = data?.reduce(
    (ate, c) => (c.decididaEm && c.decididaEm > ate ? c.decididaEm : ate),
    '',
  )
  useEffect(() => {
    if (maisNova) void marcar(maisNova)
  }, [maisNova, marcar])

  let lista: ReactNode
  if (isError)
    lista = <NaoCarregou oQue="as suas sugestões" consultas={[consulta]} />
  else if (!data)
    lista = <EscolhendoODisco texto="Carregando…" className="py-8" />
  else if (data.length === 0)
    lista = (
      <Vazio
        titulo="Nenhuma sugestão ainda"
        texto="Achou um gênero trocado, um link errado ou uma crítica que falta? Sugira na página do disco."
      />
    )
  else
    lista = (
      <ul>
        {data.map((c) => (
          <LinhaDaCorrecao key={c.id} correcao={c}>
            {c.estado === 'pendente' && (
              <button
                type="button"
                disabled={ocupado}
                aria-label={
                  c.artistaId
                    ? `Retirar ${nomeDaCorrecao(c)}`
                    : `Retirar a sugestão em ${c.retrato.titulo}`
                }
                onClick={() =>
                  void fazer((s) => s.retirar(c.id), 'Sugestão retirada.')
                }
                className={BOTAO_FANTASMA}
              >
                Retirar
              </button>
            )}
          </LinhaDaCorrecao>
        ))}
      </ul>
    )
  return (
    <>
      <VirarAdm eu={eu} />
      {lista}
    </>
  )
}

function VirarAdm({ eu }: { eu: EuNasCorrecoes }) {
  const { fazer, ocupado } = useFazer()
  if (eu.papel === 'dono') return null
  if (eu.papel === 'adm')
    return (
      <p className="mb-6 text-tinta-suave">
        Você é adm de informações: confere as sugestões das outras pessoas na
        Fila.
      </p>
    )
  if (eu.pediu)
    return (
      <p className="mb-6 text-tinta-suave">
        O seu pedido para ser adm de informações está à espera de resposta.
      </p>
    )
  if (!eu.podePedir)
    return eu.aceitas > 0 && eu.aceitas < ACEITAS_PARA_SER_ADM ? (
      <p className="mb-6 text-tinta-suave">
        {eu.aceitas} de {ACEITAS_PARA_SER_ADM} correções aceitas para pedir para
        ser adm de informações.
      </p>
    ) : null
  return (
    <div className="mb-6 rounded-md border border-linha bg-superficie p-5">
      <h2 className="tipo-titulo">Você já pode ajudar a conferir</h2>
      <p className="mt-1 text-tinta-suave">
        Com {eu.aceitas} correções aceitas, você pode pedir para ser adm de
        informações, quem aceita ou recusa as sugestões.
      </p>
      <button
        type="button"
        disabled={ocupado}
        onClick={() =>
          void fazer(
            (s) => s.pedirParaSerAdm(),
            'Pedido enviado. A resposta aparece aqui.',
          )
        }
        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover disabled:opacity-60"
      >
        Quero ser adm de informações
      </button>
    </div>
  )
}
