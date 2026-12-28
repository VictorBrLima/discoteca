// A página de uma pessoa (Fase 9, docs/fase-9.md, #/pessoa/:arroba): o perfil
// público, quantos seguem e são seguidos, Seguir e o que ela publicou.

import { useState } from 'react'
import { useParams } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { CincoDiscos } from '../../componentes/CincoDiscos'
import { useAvisar } from '../../componentes/avisos'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
} from '../../componentes/estilos'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Vazio } from '../../componentes/Vazio'
import { Voltar } from '../../componentes/Voltar'
import { useConta } from '../../conta/useConta'
import { contar } from '../../dominio/numeros'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Avatar } from './Avatar'
import { CartaoDaPublicacao } from './CartaoDaPublicacao'
import { GostoEmComum } from './GostoEmComum'
import { useAcoesDaComunidade, useDaPessoa } from './useComunidade'

const COMUNIDADE = { para: '/comunidade', nome: 'Comunidade' }

export function Pessoa() {
  const { arroba = '' } = useParams()
  useTituloDaPagina(`@${arroba}`)
  const consulta = useDaPessoa(arroba)
  const { data, isPending, isError } = consulta
  const acoes = useAcoesDaComunidade()
  const eu = useConta()?.usuario.id
  const avisar = useAvisar()
  const [ocupado, setOcupado] = useState(false)

  if (!acoes)
    return (
      <>
        <Voltar acima={COMUNIDADE} />
        <Vazio
          titulo="A comunidade precisa da conta"
          texto="Entre com a sua conta para ver as pessoas da comunidade."
        />
      </>
    )
  if (isPending)
    return (
      <>
        <Voltar acima={COMUNIDADE} />
        <EscolhendoODisco texto="Carregando…" className="py-8" />
      </>
    )
  if (isError)
    return (
      <>
        <Voltar acima={COMUNIDADE} />
        <NaoCarregou oQue="este perfil" consultas={[consulta]} />
      </>
    )
  if (!data)
    return (
      <NaoEncontrado
        titulo="Pessoa não encontrada"
        texto={`Ninguém na comunidade usa @${arroba}.`}
        volta={COMUNIDADE}
      />
    )

  const { perfil, euSigo, bloqueei } = data
  const minha = perfil.id === eu

  async function executar(acao: () => Promise<void>, falha: string) {
    setOcupado(true)
    try {
      await acao()
    } catch {
      avisar({ texto: falha })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <section aria-labelledby="pessoa-titulo" className="max-w-[48rem]">
      <Voltar acima={COMUNIDADE} />
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Avatar perfil={perfil} className="size-20 max-[760px]:size-16" />
        <div className="min-w-0">
          <h1
            id="pessoa-titulo"
            tabIndex={-1}
            className="tipo-display-compacto break-words outline-none"
          >
            {perfil.nome ?? `@${perfil.arroba}`}
          </h1>
          <p className="mt-1 text-tinta-suave">
            @{perfil.arroba} ·{' '}
            {contar(data.seguidores, 'seguidor', 'seguidores')} · segue{' '}
            {data.seguindo}
          </p>
        </div>
      </div>
      {!minha && (
        <div className="mt-6 flex flex-wrap gap-3">
          {bloqueei ? (
            <button
              type="button"
              disabled={ocupado}
              onClick={() =>
                void executar(
                  () => acoes.desbloquear(perfil.id),
                  'Não deu para desbloquear. Tente de novo.',
                )
              }
              className={BOTAO_SECUNDARIO}
            >
              Desbloquear
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={ocupado}
                aria-pressed={euSigo}
                onClick={() =>
                  void executar(
                    () =>
                      euSigo
                        ? acoes.deixarDeSeguir(perfil.id)
                        : acoes.seguir(perfil.id),
                    'Não deu para mudar. Tente de novo.',
                  )
                }
                className={euSigo ? BOTAO_SECUNDARIO : BOTAO_PRIMARIO}
              >
                {euSigo ? 'Seguindo' : 'Seguir'}
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  void executar(
                    () => acoes.bloquear(perfil.id),
                    'Não deu para bloquear. Tente de novo.',
                  )
                }
                className={BOTAO_FANTASMA}
              >
                Bloquear
              </button>
            </>
          )}
        </div>
      )}
      {bloqueei ? (
        <p className="mt-8 text-tinta-suave">
          Você bloqueou @{perfil.arroba}: vocês não veem o que o outro publica e
          não podem se seguir.
        </p>
      ) : (
        <>
          {!minha && <GostoEmComum pessoa={perfil} />}
          {data.cincoDiscos.length > 0 && (
            <section aria-labelledby="pessoa-cinco" className="mt-10">
              <h2
                id="pessoa-cinco"
                className="border-b border-linha pb-2 tipo-titulo"
              >
                Discos escolhidos
              </h2>
              <div className="mt-5">
                <CincoDiscos discos={data.cincoDiscos} />
              </div>
            </section>
          )}
          <section aria-labelledby="pessoa-publicacoes" className="mt-10">
            <h2
              id="pessoa-publicacoes"
              className="border-b border-linha pb-2 tipo-titulo"
            >
              Publicações
            </h2>
            {data.publicacoes.length === 0 ? (
              <p className="mt-4 text-tinta-suave">
                {minha
                  ? 'Você ainda não publicou nada. Use Publicar numa escuta ou numa lista.'
                  : `@${perfil.arroba} ainda não publicou nada.`}
              </p>
            ) : (
              data.publicacoes.map((p) => (
                <CartaoDaPublicacao key={p.id} publicacao={p} semAutor />
              ))
            )}
          </section>
        </>
      )}
    </section>
  )
}
