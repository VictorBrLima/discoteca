// O diálogo de escuta (DESIGN.md, Escutas; decisão 0019): o dia, a nota
// daquele dia e a resenha. Só grava em Salvar; na edição, também exclui. A
// tabela da Discografia o abre na F1-7, e o Álbum na F1-9. É um <dialog>
// modal: o navegador prende o foco, fecha com Esc e escurece o fundo.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Nota, RetratoDeAlbum } from '../dados/banco'
import { textoDaFalha, type DadosDaEscuta } from '../dados/registro'
import { diaValido, textoDaNota } from '../dominio/registro'
import { contar } from '../dominio/numeros'
import { EstrelasInterativas } from './Estrelas'
import { Capa } from './Capa'
import { LINK } from './estilos'
import { FOLHA_NO_CELULAR, tocouFora } from './folha'
import { IconeFechar, IconeRegistrar } from './icones'
import type { Rascunho } from './registroDeEscuta'
import { useCelular } from './useCelular'

export type ModoDoDialogo = 'registrar' | 'reescuta' | 'editar'

const TITULOS: Record<ModoDoDialogo, string> = {
  registrar: 'Registrar escuta',
  reescuta: 'Registrar reescuta',
  editar: 'Editar escuta',
}

const CAMPO =
  'w-full rounded-md border border-contorno bg-fundo px-3 text-tinta focus:border-destaque focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque'
const BOTAO =
  'inline-flex min-h-11 items-center justify-center rounded-md px-4 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque disabled:cursor-wait disabled:opacity-60'

export function DialogoDeEscuta({
  modo,
  retrato,
  inicial,
  rascunho,
  umaNotaSo,
  podeSemDia = false,
  hoje,
  aoSalvar,
  aoExcluir,
  aoTrocarDeDisco,
  aoFechar,
}: {
  modo: ModoDoDialogo
  retrato: RetratoDeAlbum
  /** Na edição, a escuta como está; numa nota só, a que o disco já tem. */
  inicial?: { data?: string; nota?: Nota; resenha?: string }
  /** O que a pessoa trouxe de outro disco; vale mais que `inicial`. */
  rascunho?: Rascunho
  /** Até a primeira reescuta, a nota da escuta é Sua nota (decisão 0082). */
  umaNotaSo: boolean
  /** Oferece "Já conhecia, não sei o dia": só a primeira escuta do disco. */
  podeSemDia?: boolean
  /** AAAA-MM-DD; o dia padrão e o limite da data. */
  hoje: string
  /** Pode recusar com uma mensagem, que o diálogo mostra. */
  aoSalvar: (dados: DadosDaEscuta) => Promise<void>
  /** Só na edição. */
  aoExcluir?: () => Promise<void>
  /** No celular: era outro disco. Leva o que a pessoa já escreveu. */
  aoTrocarDeDisco?: (rascunho: Rascunho) => void
  /** Fechou sem salvar (Cancelar, Esc) ou depois de salvar. */
  aoFechar: () => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()
  const celular = useCelular()
  const comoEra = {
    data: inicial?.data ?? hoje,
    semDia: modo === 'editar' && !inicial?.data,
    nota: inicial?.nota,
    resenha: inicial?.resenha ?? '',
  }
  // Uma reescuta precisa do dia, e quem não o sabia no outro disco o escolhe.
  const faltaODia = rascunho?.semDia === true && !podeSemDia
  const [data, setData] = useState(
    faltaODia ? '' : (rascunho?.data ?? comoEra.data),
  )
  // Já conhecia o disco e não sabe o dia (decisão 0051).
  // Quase sempre é hoje: a data só vira campo quando se quer outro dia. Na
  // edição, trocar o dia é um motivo comum para abrir, e o campo já vem.
  const [trocandoODia, setTrocandoODia] = useState(
    modo === 'editar' || data !== hoje,
  )
  const campoDoDia = useRef<HTMLInputElement>(null)
  const [semDia, setSemDia] = useState(
    (rascunho?.semDia && podeSemDia) || comoEra.semDia,
  )
  const [nota, setNota] = useState<Nota | undefined>(
    rascunho?.nota ?? comoEra.nota,
  )
  const [resenha, setResenha] = useState(rascunho?.resenha ?? comoEra.resenha)
  const [erro, setErro] = useState<string>()
  const [ocupado, setOcupado] = useState(false)
  // A caixa cresce com o texto; ampliada, fica sozinha na janela, com o dia e
  // a nota guardados até reduzir (decisão 0058).
  const [ampliada, setAmpliada] = useState(false)
  const caracteres = [...resenha].length
  const mexeu =
    data !== comoEra.data ||
    semDia !== comoEra.semDia ||
    nota !== comoEra.nota ||
    resenha !== comoEra.resenha

  // Montado = aberto: quem usa o diálogo o monta quando precisa dele.
  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento || elemento.open) return
    elemento.showModal()
    // A nota é o que se veio dar; na edição, o foco fica no primeiro campo.
    if (modo !== 'editar')
      elemento.querySelector<HTMLElement>('[role="slider"]')?.focus()
  }, [modo])

  // Só o Trocar leva o foco ao campo, que entra no lugar dele.
  const tocouEmTrocar = useRef(false)
  useEffect(() => {
    if (!trocandoODia || !tocouEmTrocar.current) return
    tocouEmTrocar.current = false
    campoDoDia.current?.focus()
  }, [trocandoODia])

  /** Roda a ação; a mensagem de uma recusa fica no diálogo, que não fecha. */
  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro(undefined)
    try {
      await acao()
      dialogo.current?.close()
    } catch (falha) {
      setErro(
        textoDaFalha(falha, 'Não deu para guardar a mudança. Tente de novo.'),
      )
    } finally {
      setOcupado(false)
    }
  }

  function trocarDeDisco() {
    const texto = resenha.trim()
    dialogo.current?.close()
    aoTrocarDeDisco?.({
      ...(semDia ? { semDia } : { data }),
      // A nota que o disco já tinha é dele, e não do próximo.
      ...(nota === undefined ||
      (nota === comoEra.nota && nota !== rascunho?.nota)
        ? {}
        : { nota }),
      ...(texto ? { resenha: texto } : {}),
    })
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!semDia && !diaValido(data, hoje)) {
      // O campo com o problema precisa estar à vista.
      setAmpliada(false)
      return setErro(
        diaValido(data, '9999-12-31')
          ? 'A data da escuta não pode ser no futuro.'
          : 'Escolha o dia em que você ouviu.',
      )
    }
    const texto = resenha.trim()
    void executar(() =>
      aoSalvar({
        ...(semDia ? {} : { data }),
        ...(nota === undefined ? {} : { nota }),
        ...(texto ? { resenha: texto } : {}),
      }),
    )
  }

  const disco = [
    `${retrato.titulo} · ${retrato.artista}`,
    retrato.ano ?? undefined,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-disco`}
      onClose={aoFechar}
      // Com o registro pela metade, um toque fora não o joga fora.
      onClick={(evento) => {
        if (celular && tocouFora(evento) && !mexeu) dialogo.current?.close()
      }}
      className={`m-auto ${ampliada ? 'w-[min(960px,calc(100vw-32px))]' : 'w-[min(560px,calc(100vw-32px))]'} rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] ${FOLHA_NO_CELULAR}`}
    >
      <form onSubmit={salvar} noValidate>
        {celular ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2
                id={`${id}-titulo`}
                className="flex items-center gap-2.5 tipo-titulo"
              >
                <IconeRegistrar className="size-7 text-destaque" />
                {TITULOS[modo]}
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => dialogo.current?.close()}
                className="-mr-2.5 grid size-11 flex-none place-items-center rounded-md"
              >
                <IconeFechar />
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3.5">
              <Capa
                titulo={retrato.titulo}
                releaseGroup={retrato.albumId}
                className="size-14 flex-none"
              />
              <p id={`${id}-disco`} className="min-w-0 flex-1">
                <span className="block font-semibold break-words">
                  {retrato.titulo}
                </span>{' '}
                <span className="block text-sm break-words text-tinta-suave">
                  {[retrato.artista, retrato.ano].filter(Boolean).join(' · ')}
                </span>
              </p>
              {aoTrocarDeDisco && (
                <button
                  type="button"
                  aria-label="Trocar de disco"
                  onClick={trocarDeDisco}
                  className={`${LINK} min-h-11 flex-none font-semibold`}
                >
                  Trocar
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <h2 id={`${id}-titulo`} className="tipo-titulo">
              {TITULOS[modo]}
            </h2>
            <p id={`${id}-disco`} className="mt-2 text-tinta-suave">
              {disco}
            </p>
          </>
        )}

        <div className="mt-5 grid gap-5">
          <div className={ampliada ? 'hidden' : 'grid gap-1.5'}>
            {trocandoODia ? (
              <>
                <label htmlFor={`${id}-data`} className="font-semibold">
                  Quando você ouviu
                </label>
                <input
                  ref={campoDoDia}
                  id={`${id}-data`}
                  type="date"
                  value={semDia ? '' : data}
                  max={hoje}
                  required={!semDia}
                  disabled={semDia}
                  onChange={(e) => setData(e.target.value)}
                  className={`${CAMPO} h-10 w-fit tabular-nums disabled:opacity-60`}
                />
              </>
            ) : (
              <p className="flex flex-wrap items-center gap-x-3">
                <span className="font-semibold">Quando você ouviu</span>
                <span className={semDia ? 'text-tinta-suave' : ''}>
                  {semDia ? 'Dia não marcado' : 'Hoje'}
                </span>
                {!semDia && (
                  <button
                    type="button"
                    aria-label="Trocar o dia"
                    onClick={() => {
                      tocouEmTrocar.current = true
                      setTrocandoODia(true)
                    }}
                    className={`${LINK} min-h-11 font-semibold`}
                  >
                    Trocar
                  </button>
                )}
              </p>
            )}
            {podeSemDia && (
              <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={semDia}
                  onChange={(e) => setSemDia(e.target.checked)}
                  className="size-[18px] flex-none"
                />
                Já conhecia, não sei o dia
              </label>
            )}
          </div>

          <div className={ampliada ? 'hidden' : 'grid gap-1.5'}>
            <span id={`${id}-nota`} className="font-semibold">
              {umaNotaSo ? 'Sua nota' : 'Nota desta escuta'}
            </span>
            <div className="flex items-center gap-3">
              <EstrelasInterativas
                valor={nota}
                aoMudar={setNota}
                rotuladoPor={`${id}-nota`}
              />
              <output
                aria-hidden="true"
                className={
                  nota === undefined ? 'text-tinta-suave' : 'font-semibold'
                }
              >
                {nota === undefined ? 'Sem nota' : textoDaNota(nota)}
              </output>
            </div>
            {!umaNotaSo && (
              <p className="text-sm text-tinta-suave">
                Se esta for a escuta mais recente, a nota vira Sua nota do
                disco.
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={`${id}-resenha`} className="font-semibold">
                Resenha{' '}
                <span className="font-normal text-tinta-suave">(opcional)</span>
              </label>
              <button
                type="button"
                aria-pressed={ampliada}
                onClick={() => setAmpliada(!ampliada)}
                className={`${LINK} min-h-11 font-semibold`}
              >
                {ampliada ? 'Reduzir a caixa' : 'Ampliar a caixa'}
              </button>
            </div>
            <textarea
              id={`${id}-resenha`}
              value={resenha}
              rows={4}
              placeholder="O que ficou deste disco?"
              aria-describedby={caracteres > 0 ? `${id}-contador` : undefined}
              onChange={(e) => setResenha(e.target.value)}
              className={`${CAMPO} field-sizing-content resize-y py-2 leading-relaxed ${ampliada ? 'h-[calc(100dvh-20rem)] min-h-40' : 'max-h-[40dvh] min-h-28'}`}
            />
            {caracteres > 0 && (
              <span
                id={`${id}-contador`}
                className="text-right text-sm text-tinta-suave tabular-nums"
              >
                {contar(caracteres, 'caractere', 'caracteres')}
              </span>
            )}
          </div>
        </div>

        {erro && (
          <p role="alert" className="mt-4 font-semibold text-erro">
            {erro}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {modo === 'editar' && aoExcluir && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => void executar(aoExcluir)}
              className={`${BOTAO} -ml-2 px-2 text-erro hover:bg-superficie-elevada`}
            >
              Excluir escuta
            </button>
          )}
          {/* No celular, o X do alto faz as vezes de Cancelar. */}
          {!celular && (
            <>
              <span className="flex-1" />
              <button
                type="button"
                onClick={() => dialogo.current?.close()}
                className={`${BOTAO} border border-contorno hover:border-tinta hover:bg-superficie-elevada`}
              >
                Cancelar
              </button>
            </>
          )}
          <button
            type="submit"
            disabled={ocupado}
            className={`${BOTAO} gap-2.5 bg-primario text-primario-tinta hover:bg-primario-hover max-[760px]:min-h-12 max-[760px]:flex-1`}
          >
            {celular && modo !== 'editar' && <IconeRegistrar />}
            {modo === 'editar' ? 'Salvar alterações' : 'Salvar escuta'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
