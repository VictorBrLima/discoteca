// Uma lista de discos (decisões 0065 e 0088): a ordem é da pessoa, com a alça
// que arrasta e o X que tira em cada linha.

import { useState, type ReactNode } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { IconeFechar } from '../../componentes/icones'
import { Vazio } from '../../componentes/Vazio'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'
import {
  contarOsDiscos,
  discosParaCopiar,
  type ListaDeDiscos,
} from '../../dominio/colecoes'
import { AcoesDaLista } from './AcoesDaLista'
import { BotaoCopiar } from './BotaoCopiar'
import { LinhaDoDisco } from './LinhaDoDisco'
import { MudarDeLugar } from './MudarDeLugar'
import { useFocoNaVizinha } from './useFocoNaVizinha'
import { usePuxarLinha } from './usePuxarLinha'

const BOTAO_DA_LINHA =
  'inline-flex size-11 items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta'

export function DiscosDaLista({
  lista,
  idDoTitulo,
  adicionar,
  aoApagar,
}: {
  lista: ListaDeDiscos
  idDoTitulo: string
  /** O botão que abre o painel. */
  adicionar: ReactNode
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const { linhas, focarVizinha } = useFocoNaVizinha(idDoTitulo)
  // O que mudou de lugar, para quem não vê a linha andar.
  const [andou, setAndou] = useState('')
  const { discos } = lista

  const puxar = usePuxarLinha(
    discos.map((d) => d.albumId),
    mover,
  )

  async function mover(de: number, para: number) {
    const disco = discos[de]
    try {
      await registro.moverDiscoNaLista(lista.id, disco.albumId, para)
      setAndou(`${disco.titulo} agora é o ${para + 1}º de ${discos.length}.`)
    } catch (falha) {
      avisar({ texto: 'Não deu para mudar a ordem. Tente de novo.' })
      throw falha
    }
  }

  async function tirar(disco: RetratoDeAlbum) {
    try {
      const desfazer = await registro.tirarDiscoDaLista(lista.id, disco.albumId)
      const emOrdem = discos.map((d) => ({ id: d.albumId }))
      focarVizinha(emOrdem, emOrdem[discos.indexOf(disco)])
      avisar({
        texto: `${disco.titulo} saiu da lista ${lista.nome}.`,
        desfazer,
        muda: ['faixa-na-lista'],
      })
    } catch {
      avisar({ texto: 'Não deu para mudar a lista. Tente de novo.' })
    }
  }

  return (
    <>
      <div className="mt-6">
        <AcoesDaLista
          lista={lista}
          vazia={discos.length === 0}
          aoApagar={aoApagar}
          principal={adicionar}
          copiar={
            <BotaoCopiar
              texto={discosParaCopiar(discos)}
              aviso={`${contarOsDiscos(discos.length)} ${discos.length === 1 ? 'copiado' : 'copiados'}.`}
            />
          }
        />
      </div>
      <p role="status" className="sr-only">
        {andou}
      </p>
      <div ref={linhas} className="mt-8">
        {discos.length === 0 ? (
          <Vazio
            titulo="Nenhum disco ainda"
            texto="Busque um disco ou escolha da sua Biblioteca. O botão de listas, na página de um álbum, também põe o disco aqui."
          />
        ) : (
          <ol
            ref={puxar.lista}
            aria-label="Discos da lista"
            className="border-y border-linha"
          >
            {discos.map((disco, i) => (
              <LinhaDoDisco
                key={disco.albumId}
                disco={disco}
                lugar={i + 1}
                data-faixa={disco.albumId}
              >
                {discos.length > 1 && (
                  <MudarDeLugar
                    titulo={disco.titulo}
                    lugar={i}
                    quantos={discos.length}
                    aoPegar={(evento) => puxar.pegar(i, evento)}
                    arrastou={puxar.arrastou}
                    mover={(para) => void mover(i, para).catch(() => {})}
                  />
                )}
                <button
                  type="button"
                  data-tirar
                  aria-label={`Tirar ${disco.titulo} da lista`}
                  title="Tirar da lista"
                  onClick={() => void tirar(disco)}
                  className={BOTAO_DA_LINHA}
                >
                  <IconeFechar />
                </button>
              </LinhaDoDisco>
            ))}
          </ol>
        )}
      </div>
    </>
  )
}
