// Trazer as notas do Rate Your Music e do Last.fm (decisão 0066): escolher o
// arquivo, esperar a Discoteca achar os discos, conferir e só então gravar.

import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import {
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  LINK,
} from '../../componentes/estilos'
import { Voltar } from '../../componentes/Voltar'
import { useConta } from '../../conta/useConta'
import { useBanco } from '../../dados/contextoBanco'
import {
  comecarVinda,
  pararVinda,
  tentarDeNovo,
  useVindaDasNotas,
  type EstadoDaVindaDasNotas,
} from '../../dados/trazerNotas'
import { ArquivoRecusado, FAIXAS_PARA_CONTAR } from '../../dominio/importacao'
import { contar } from '../../dominio/numeros'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { ConferirDiscos } from './ConferirDiscos'
import { Trazida } from './Trazida'

export function Importar() {
  useTituloDaPagina('Trazer as suas notas')
  const banco = useBanco()
  const { indice, musicbrainz } = useFontesDaBusca()
  const deQuem = useConta()?.usuario.id ?? ''
  const estado = useVindaDasNotas(deQuem)
  const deps = { banco, indice, musicbrainz }

  return (
    <section aria-labelledby="importar-titulo">
      <Voltar
        acima={{ para: '/configuracoes/conexoes', nome: 'Configurações' }}
      />
      <h1
        id="importar-titulo"
        tabIndex={-1}
        className="mt-6 tipo-display outline-none"
      >
        Trazer as suas notas
      </h1>
      <Fase estado={estado}>
        {estado.fase === 'conferir' ? (
          <ConferirDiscos
            estado={estado}
            aoTentarDeNovo={() => void tentarDeNovo(deps, estado, deQuem)}
          />
        ) : estado.fase === 'trazida' ? (
          <Trazida {...estado} />
        ) : estado.fase === 'parada' || estado.fase === 'erro' ? (
          <EscolherArquivo
            erro={estado.fase === 'erro' ? textoDoErro(estado.erro) : undefined}
            aoEscolher={(arquivo) => void comecarVinda(deps, arquivo, deQuem)}
          />
        ) : (
          <Procurando estado={estado} />
        )}
      </Fase>
    </section>
  )
}

const textoDoErro = (erro: unknown) =>
  erro instanceof ArquivoRecusado
    ? erro.message
    : 'Não deu para ler o arquivo. Tente de novo.'

/**
 * O pedaço da tela que muda de uma fase para outra. O botão tocado some com a
 * fase, então o foco vai ao
 * título (`data-foco`) da nova, e o leitor de tela o lê.
 */
function Fase({
  estado: { fase },
  children,
}: {
  estado: EstadoDaVindaDasNotas
  children: ReactNode
}) {
  // "Lendo" e "procurando" são a mesma espera.
  const etapa = fase === 'lendo' ? 'procurando' : fase
  const area = useRef<HTMLDivElement>(null)
  const anterior = useRef(etapa)
  useEffect(() => {
    if (anterior.current === etapa) return
    anterior.current = etapa
    const titulo =
      area.current?.querySelector<HTMLElement>('[data-foco]') ??
      document.getElementById('importar-titulo')
    titulo?.focus()
  }, [etapa])
  return <div ref={area}>{children}</div>
}

function EscolherArquivo({
  erro,
  aoEscolher,
}: {
  erro?: string
  aoEscolher: (arquivo: File) => void
}) {
  const campo = useRef<HTMLInputElement>(null)
  return (
    <div className="max-w-[60ch]">
      <p className="mt-4">
        Escolha o arquivo que o outro site exporta. A Discoteca acha cada disco
        e mostra a lista: nada entra antes de você conferir, e o que já está
        aqui não muda.
      </p>

      <input
        ref={campo}
        type="file"
        accept=".csv,text/csv"
        aria-label="Arquivo com as notas"
        className="sr-only"
        tabIndex={-1}
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0]
          if (arquivo) aoEscolher(arquivo)
          // O mesmo arquivo pode ser escolhido de novo.
          evento.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => campo.current?.click()}
        className={`mt-6 ${BOTAO_PRIMARIO}`}
      >
        Escolher o arquivo
      </button>
      {erro && (
        <p role="alert" className="mt-3 font-semibold text-erro">
          {erro}
        </p>
      )}
      <p className="mt-3 text-sm text-tinta-suave">
        O arquivo é lido no seu navegador e não é enviado. Só o título, o
        artista e o ano de cada disco saem dele, para achar o disco certo, como
        explica a{' '}
        <Link to="/privacidade" className={LINK}>
          Privacidade
        </Link>
        .
      </p>

      <h2 className="mt-12 tipo-headline max-[760px]:mt-10">Rate Your Music</h2>
      <p className="mt-3">
        Vêm as notas e as resenhas. Um 9 de lá vira 4,5 aqui. Os discos da lista
        de desejos podem ir para o Quero ouvir.
      </p>
      <p className="mt-3 text-tinta-suave">
        Para baixar o arquivo, abra o seu perfil no{' '}
        <a
          href="https://rateyourmusic.com/"
          target="_blank"
          rel="noreferrer"
          className={LINK}
        >
          Rate Your Music
        </a>
        , num computador, e procure a opção de exportar os seus dados em CSV.
      </p>

      <h2 className="mt-10 tipo-headline">Last.fm</h2>
      <p className="mt-3">
        O Last.fm não tem notas, só o que você tocou. Vêm os discos com pelo
        menos {FAIXAS_PARA_CONTAR} faixas diferentes ouvidas, do mais tocado ao
        menos, e você marca os que conhece.
      </p>
      <p className="mt-3 text-tinta-suave">
        O site não exporta o histórico. Use o{' '}
        <a
          href="https://lastfm.ghan.nl/export/"
          target="_blank"
          rel="noreferrer"
          className={LINK}
        >
          lastfm.ghan.nl
        </a>
        , feito por outra pessoa: escolha Scrobbles e CSV e ponha o seu nome de
        usuário.
      </p>
    </div>
  )
}

function Procurando({
  estado,
}: {
  estado: Extract<EstadoDaVindaDasNotas, { fase: 'lendo' | 'procurando' }>
}) {
  const { feitos, total } =
    estado.fase === 'procurando' ? estado : { feitos: 0, total: 0 }
  return (
    <div className="mt-8 max-w-[60ch]">
      <h2 data-foco tabIndex={-1} className="tipo-headline outline-none">
        {total === 0 ? 'Lendo o arquivo…' : 'Procurando os discos'}
      </h2>
      {total > 0 && (
        <>
          <progress
            value={feitos}
            max={total}
            aria-label="Discos procurados"
            className="barra-de-progresso mt-4 block w-full"
          />
          <p className="mt-2 text-tinta-suave tabular-nums">
            {feitos.toLocaleString('pt-BR')} de{' '}
            {contar(total, 'disco', 'discos')}
          </p>
          <p className="mt-4">
            A Discoteca procura um disco por segundo: num arquivo grande, leva
            alguns minutos. Dá para usar o app enquanto isso, só não o feche.
          </p>
        </>
      )}
      <button
        type="button"
        onClick={pararVinda}
        className={`mt-6 ${BOTAO_SECUNDARIO}`}
      >
        Parar
      </button>
    </div>
  )
}
