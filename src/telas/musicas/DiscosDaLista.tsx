// Uma lista de discos (decisão 0065): a ordem é da pessoa, com subir, descer e
// tirar em cada linha, e Pôr discos, que traz os da Biblioteca.

import { useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeFechar, IconeMais, IconeSeta } from '../../componentes/icones'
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
import { PorDiscos } from './PorDiscos'
import { useFocoNaVizinha } from './useFocoNaVizinha'

const BOTAO_DA_LINHA =
  'inline-flex size-11 items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta aria-disabled:cursor-not-allowed aria-disabled:opacity-40'

export function DiscosDaLista({
  lista,
  idDoTitulo,
  aoApagar,
}: {
  lista: ListaDeDiscos
  idDoTitulo: string
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const { linhas, focarVizinha } = useFocoNaVizinha(idDoTitulo)
  const [pondo, setPondo] = useState(false)
  // O que mudou de lugar, para quem não vê a linha andar.
  const [andou, setAndou] = useState('')
  const { discos } = lista

  async function mover(disco: RetratoDeAlbum, sentido: -1 | 1) {
    const lugar = discos.indexOf(disco) + 1 + sentido
    // Na ponta o botão fica, sem efeito: desligado, ele perderia o foco.
    if (lugar < 1 || lugar > discos.length) return
    try {
      await registro.moverDiscoNaLista(lista.id, disco.albumId, sentido)
      setAndou(`${disco.titulo} agora é o ${lugar}º de ${discos.length}.`)
    } catch {
      avisar({ texto: 'Não deu para mudar a ordem. Tente de novo.' })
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
      <p className="mt-3 text-tinta-suave">{contarOsDiscos(discos.length)}</p>
      <div className="mt-6">
        <AcoesDaLista
          lista={lista}
          vazia={discos.length === 0}
          aoApagar={aoApagar}
          principal={
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setPondo(true)}
              className={BOTAO_SECUNDARIO}
            >
              <IconeMais className="size-[18px]" />
              Pôr discos
            </button>
          }
          copiar={
            <BotaoCopiar
              texto={discosParaCopiar(discos)}
              aviso={`${contarOsDiscos(discos.length)} ${discos.length === 1 ? 'copiado' : 'copiados'}.`}
            />
          }
        />
        {pondo && <PorDiscos lista={lista} aoFechar={() => setPondo(false)} />}
      </div>
      <p role="status" className="sr-only">
        {andou}
      </p>
      <div ref={linhas} className="mt-8">
        {discos.length === 0 ? (
          <Vazio
            titulo="Nenhum disco ainda"
            texto="Use Pôr discos para escolher da sua Biblioteca ou, na página de um álbum, toque no botão de listas e marque esta."
          />
        ) : (
          <ol aria-label="Discos da lista" className="border-y border-linha">
            {discos.map((disco, i) => (
              <LinhaDoDisco
                key={disco.albumId}
                disco={disco}
                lugar={i + 1}
                data-faixa={disco.albumId}
              >
                <button
                  type="button"
                  aria-label={`Subir ${disco.titulo}`}
                  title="Subir"
                  aria-disabled={i === 0}
                  onClick={() => void mover(disco, -1)}
                  className={BOTAO_DA_LINHA}
                >
                  <IconeSeta className="size-5 rotate-90" />
                </button>
                <button
                  type="button"
                  aria-label={`Descer ${disco.titulo}`}
                  title="Descer"
                  aria-disabled={i === discos.length - 1}
                  onClick={() => void mover(disco, 1)}
                  className={BOTAO_DA_LINHA}
                >
                  <IconeSeta className="size-5 -rotate-90" />
                </button>
                <button
                  type="button"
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
