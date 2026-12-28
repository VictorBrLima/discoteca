/** A altura do selo, de 1 (no centro do disco) a 0: cai e pinga duas vezes. */
export function alturaDoSelo(t: number): number {
  const pingo = (inicio: number, fim: number, altura: number) =>
    altura * (1 - ((2 * (t - inicio)) / (fim - inicio) - 1) ** 2)
  if (t < 0.46) return 1 - (t / 0.46) ** 2
  if (t < 0.78) return pingo(0.46, 0.78, 0.3)
  return pingo(0.78, 1, 0.1)
}
