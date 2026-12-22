import type { DiscoDoArtista } from '../../dominio/discografia'

/**
 * "9 discos de estúdio, de 1993 a 2016"; com um ano só, "em 2001". Vai na
 * faixa do cabeçalho, embaixo do país e do tipo.
 */
export function resumoDosDiscos(discos: readonly DiscoDoArtista[]): string {
  const quantos =
    discos.length === 1
      ? '1 disco de estúdio'
      : `${discos.length} discos de estúdio`
  const anos = discos.map((d) => d.ano).filter((a) => a !== null)
  if (anos.length === 0) return quantos
  const primeiro = Math.min(...anos)
  const ultimo = Math.max(...anos)
  return primeiro === ultimo
    ? `${quantos}, em ${primeiro}`
    : `${quantos}, de ${primeiro} a ${ultimo}`
}
