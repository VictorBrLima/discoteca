import { useEffect, useState } from 'react'
import type { PedidoDePacote } from '../api/catalogo'
import { ehDaLoja } from '../dominio/loja'
import { useFontesDaBusca } from './busca/fontes'

/** O que já está no navegador chega antes disto, e nem se pergunta. */
const ESPERA_MS = 500

/**
 * Ninguém abriu este artista ou disco na Discoteca ainda, e a espera é maior
 * (decisão 0080). Falso até o servidor dizer; o pedido é o mesmo dos discos.
 */
export function usePrimeiraVisita(pedido: PedidoDePacote | undefined): boolean {
  const { catalogo } = useFontesDaBusca()
  const [novo, setNovo] = useState<string>()
  // O servidor não guarda os discos da Apple, e perguntar os poria na fila.
  const { tipo, id } = pedido && !ehDaLoja(pedido.id) ? pedido : {}
  const alvo = tipo && `${tipo}/${id}`
  useEffect(() => {
    if (!tipo || !id) return
    let ligado = true
    const relogio = setTimeout(() => {
      void catalogo?.aindaNaoTem?.({ tipo, id }).then((r) => {
        if (ligado && r) setNovo(`${tipo}/${id}`)
      })
    }, ESPERA_MS)
    return () => {
      ligado = false
      clearTimeout(relogio)
    }
  }, [catalogo, tipo, id])
  return novo !== undefined && novo === alvo
}
