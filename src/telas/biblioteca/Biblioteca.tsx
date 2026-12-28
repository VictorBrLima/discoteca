// Biblioteca (histórias 73 a 75, decisão 0026): todo disco que o usuário
// registrou, com filtros, contagens e ordem. Mostra e abre; não edita.

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeAbrir, IconeGrade, IconeLista } from '../../componentes/icones'
import { Vazio } from '../../componentes/Vazio'
import {
  guardarVisao,
  useBiblioteca,
  type BibliotecaDoUsuario,
  type VisaoDaBiblioteca,
} from '../../dados/consultasDaBiblioteca'
import { useBanco } from '../../dados/contextoBanco'
import {
  contarBiblioteca,
  filtrarBiblioteca,
  ordenarBiblioteca,
  SITUACOES,
  type OrdemDaBiblioteca,
} from '../../dominio/biblioteca'
import { NOMES_DAS_SITUACOES } from '../../dominio/registro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { BuscarUmArtista } from '../BuscarUmArtista'
import { Discos } from './Discos'
import {
  escreverEscolhas,
  lerEscolhas,
  ORDENS,
  type EscolhasDaBiblioteca,
} from './endereco'

export function Biblioteca() {
  useTituloDaPagina('Biblioteca')
  return (
    <section aria-labelledby="biblioteca-titulo">
      <h1
        id="biblioteca-titulo"
        tabIndex={-1}
        className="tipo-display outline-none"
      >
        Biblioteca
      </h1>
      <div className="mt-6 max-[760px]:mt-4">
        <DiscosGuardados />
      </div>
    </section>
  )
}

/** Os discos com registro; no celular, a aba Discos (decisão 0093). */
export function DiscosGuardados() {
  const biblioteca = useBiblioteca()
  if (!biblioteca) return null
  return biblioteca.discos.length === 0 ? (
    <Vazio
      titulo="Nenhum disco ainda"
      texto="Dê a um disco uma situação, uma nota ou o ♥, ou registre uma escuta, e ele aparece aqui."
    >
      <div className="flex flex-wrap gap-3">
        <BuscarUmArtista />
        <Link to="/importar" className={BOTAO_SECUNDARIO}>
          Trazer de outro site
        </Link>
      </div>
    </Vazio>
  ) : (
    <Colecao {...biblioteca} />
  )
}

function Colecao({ discos, visao }: BibliotecaDoUsuario) {
  const [parametros, mudarParametros] = useSearchParams()
  const chipTodos = useRef<HTMLButtonElement>(null)
  const filtros = useRef<HTMLDivElement>(null)
  const escolhas = lerEscolhas(parametros)
  const { situacao, soFavoritos, ordem } = escolhas
  const contagens = contarBiblioteca(discos, escolhas)
  const visiveis = ordenarBiblioteca(filtrarBiblioteca(discos, escolhas), ordem)

  // Troca o endereço sem criar um passo: o Voltar sai da Biblioteca.
  const mudar = (mudanca: Partial<EscolhasDaBiblioteca>) =>
    mudarParametros(escreverEscolhas({ ...escolhas, ...mudanca }), {
      replace: true,
    })

  // No celular, a fila rola para o lado: ao abrir já filtrada, o último filtro
  // ligado fica à vista.
  useEffect(() => {
    const marcados = filtros.current?.querySelectorAll('[aria-pressed="true"]')
    const fila = filtros.current
    const ultimo = [...(marcados ?? [])].at(-1) as HTMLElement | undefined
    if (fila && ultimo)
      fila.scrollLeft =
        ultimo.offsetLeft - (fila.clientWidth - ultimo.offsetWidth) / 2
  }, [])

  function verTodos() {
    mudar({ situacao: undefined, soFavoritos: false })
    // O botão some com a mensagem: o foco vai para o chip marcado.
    chipTodos.current?.focus()
  }

  return (
    <>
      <div
        ref={filtros}
        role="group"
        aria-label="Filtros"
        className={`${LINHA_DE_CHIPS} items-center border-linha min-[760px]:border-t min-[760px]:pt-3.5`}
      >
        <div role="group" aria-label="Situação" className="contents">
          <Chip
            ref={chipTodos}
            nome="Todos"
            quantos={contagens.todas}
            marcado={situacao === undefined}
            aoTocar={() => mudar({ situacao: undefined })}
          />
          {SITUACOES.map((s) => (
            <Chip
              key={s}
              nome={NOMES_DAS_SITUACOES[s]}
              quantos={contagens.porSituacao[s]}
              marcado={situacao === s}
              aoTocar={() =>
                mudar({ situacao: situacao === s ? undefined : s })
              }
            />
          ))}
        </div>
        {/* O fio separa o que soma do que troca. */}
        <span
          aria-hidden="true"
          className="mx-1.5 h-6 w-px flex-none bg-linha"
        />
        <Chip
          nome="Favoritos"
          quantos={contagens.favoritos}
          marcado={soFavoritos}
          aoTocar={() => mudar({ soFavoritos: !soFavoritos })}
        />
      </div>

      <div className="mt-5 mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-[760px]:mt-4">
        <p aria-live="polite" className="text-tinta-suave">
          {visiveis.length === 1 ? '1 disco' : `${visiveis.length} discos`}
        </p>
        <div className="flex items-center gap-x-4 max-[760px]:w-full max-[760px]:justify-between">
          <Ordem ordem={ordem} aoMudar={(nova) => mudar({ ordem: nova })} />
          <TrocaDeVisao visao={visao} />
        </div>
      </div>

      {visiveis.length === 0 ? (
        <Vazio
          titulo="Nenhum disco neste filtro"
          texto="Os números nos filtros dizem quantos discos há em cada um."
        >
          <button type="button" onClick={verTodos} className={BOTAO_SECUNDARIO}>
            Ver todos os discos
          </button>
        </Vazio>
      ) : (
        <Discos discos={visiveis} visao={visao} />
      )}
    </>
  )
}

function Ordem({
  ordem,
  aoMudar,
}: {
  ordem: OrdemDaBiblioteca
  aoMudar: (ordem: OrdemDaBiblioteca) => void
}) {
  const id = useId()
  return (
    <span className="flex min-w-0 items-center gap-x-3">
      <label
        htmlFor={id}
        className="text-sm whitespace-nowrap text-tinta-suave max-[480px]:sr-only"
      >
        Ordenar por
      </label>
      <span className="relative min-w-0">
        <select
          id={id}
          value={ordem}
          onChange={(evento) => {
            const nova = ORDENS.find((o) => o.ordem === evento.target.value)
            if (nova) aoMudar(nova.ordem)
          }}
          className="h-11 max-w-full cursor-pointer appearance-none truncate rounded-md border border-contorno bg-superficie pr-10 pl-3.5 text-[15px] font-medium transition-colors [field-sizing:content] hover:border-tinta"
        >
          {ORDENS.map((o) => (
            <option key={o.ordem} value={o.ordem}>
              {o.nome}
            </option>
          ))}
        </select>
        <IconeAbrir className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2" />
      </span>
    </span>
  )
}

/** Grade ou lista: a escolha vem do banco, e é ele que muda a tela. */
function TrocaDeVisao({ visao }: { visao: VisaoDaBiblioteca }) {
  const banco = useBanco()
  const avisar = useAvisar()

  async function escolher(nova: VisaoDaBiblioteca) {
    if (nova === visao) return
    try {
      await guardarVisao(banco, nova)
    } catch {
      avisar({ texto: 'Não deu para guardar a escolha. Tente de novo.' })
    }
  }

  const opcao = (valor: VisaoDaBiblioteca, nome: string, icone: ReactNode) => (
    <button
      type="button"
      aria-pressed={visao === valor}
      aria-label={nome}
      onClick={() => void escolher(valor)}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 tipo-rotulo transition-colors max-[760px]:w-12 max-[760px]:px-0 ${
        visao === valor
          ? 'border-contorno bg-fundo text-tinta'
          : 'border-transparent text-tinta-suave hover:text-tinta'
      }`}
    >
      {icone}
      <span className="max-[760px]:hidden">{nome}</span>
    </button>
  )

  return (
    <div
      role="group"
      aria-label="Mostrar em"
      className="flex flex-none rounded-full bg-superficie"
    >
      {opcao('grade', 'Grade', <IconeGrade />)}
      {opcao('lista', 'Lista', <IconeLista />)}
    </div>
  )
}
