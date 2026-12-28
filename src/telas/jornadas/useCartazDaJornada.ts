// O cartaz da jornada pronto para ver, baixar e enviar. A mesma imagem serve à
// miniatura e à prévia: o que se vê é o que sai.

import { useEffect, useMemo, useState } from 'react'
import { useAmbiente } from '../../contextoAmbiente'
import type { DiscoDaJornadaPropria } from '../../dados/banco'
import { nomeDoArquivo } from '../../dominio/cartaz'
import { carregarCapa, gerarPng } from '../album/desenharCartaz'
import { pintarCartazDaJornada, type Formato } from './cartazDaJornada'

/** Passado isto, a imagem sai com as capas que chegaram. */
const ESPERA_DAS_CAPAS_MS = 5000

export interface CartazPronto {
  formato: Formato
  arquivo: File
  /** Um endereço temporário, para o <img>. */
  url: string
}

export function useCartazDaJornada(
  {
    nome,
    credito,
    ordem,
    discos,
  }: {
    nome: string
    credito: string
    ordem: string
    discos: readonly DiscoDaJornadaPropria[]
  },
  formato: Formato,
): { cartaz: CartazPronto | undefined; falhou: boolean } {
  const { base } = useAmbiente()
  const site = `${location.host}${base}`.replace(/\/$/, '')
  // Só o que se desenha: outra leitura do banco, igual, não pinta de novo.
  const chave = JSON.stringify(
    discos.map(({ albumId, titulo }) => ({ albumId, titulo })),
  )
  const doCartaz = useMemo(
    () => JSON.parse(chave) as { albumId: string; titulo: string }[],
    [chave],
  )
  const [capas, setCapas] =
    useState<ReadonlyMap<string, HTMLImageElement | null>>()
  const [cartaz, setCartaz] = useState<CartazPronto>()
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    let vale = true
    const chegaram = new Map<string, HTMLImageElement | null>()
    const mostrar = () => {
      if (vale) setCapas(new Map(chegaram))
    }
    const espera = setTimeout(mostrar, ESPERA_DAS_CAPAS_MS)
    void Promise.all(
      doCartaz.map(async ({ albumId }) => {
        chegaram.set(albumId, await carregarCapa(albumId, 500))
      }),
    ).then(() => {
      clearTimeout(espera)
      mostrar()
    })
    return () => {
      vale = false
      clearTimeout(espera)
    }
  }, [doCartaz])

  useEffect(() => {
    if (!capas) return
    let vale = true
    const tela = document.createElement('canvas')
    pintarCartazDaJornada(
      tela,
      formato,
      { nome, credito, ordem, discos: doCartaz, site },
      capas,
    )
      .then(() => gerarPng(tela))
      .then((png) => {
        if (!vale) return
        const arquivo = new File([png], nomeDoArquivo(nome), {
          type: 'image/png',
        })
        setFalhou(false)
        setCartaz({ formato, arquivo, url: URL.createObjectURL(arquivo) })
      })
      .catch(() => {
        if (vale) setFalhou(true)
      })
    return () => {
      vale = false
    }
  }, [nome, credito, ordem, doCartaz, site, capas, formato])

  // O endereço vale até outro cartaz entrar no lugar, ou a janela fechar.
  useEffect(
    () => () => {
      if (cartaz) URL.revokeObjectURL(cartaz.url)
    },
    [cartaz],
  )

  // O do outro formato não serve: o que se envia é o que está na tela.
  return { cartaz: cartaz?.formato === formato ? cartaz : undefined, falhou }
}
