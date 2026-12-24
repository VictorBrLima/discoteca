// A sincronização com a conta (Fase 8, docs/fase-8.md, decisão 0037), na parte
// que não lê nem grava: a marca de um registro e o que mudou desde a última
// vez. Cada registro é um item próprio no servidor, e vale o alterado por
// último.

/** Um registro como o servidor guarda: a tabela, a chave e os dados. */
export interface RegistroRemoto {
  tabela: string
  chave: string
  /** Nulo quando foi apagado. */
  dados: unknown
  excluido: boolean
  /** ISO 8601: quando o registro mudou no aparelho em que mudou. */
  alterado_em: string
  /** ISO 8601, do servidor: quando o registro chegou lá. */
  sincronizado_em?: string
}

/** O que sobe: um registro novo, alterado ou apagado neste navegador. */
export type Mudanca = Omit<RegistroRemoto, 'sincronizado_em'>

/** O id do espelho de um registro. */
export function idDoEspelho(tabela: string, chave: string): string {
  return `${tabela}/${chave}`
}

/** JSON com as chaves em ordem: o mesmo registro dá sempre o mesmo texto. */
export function jsonEstavel(valor: unknown): string {
  if (valor === null || typeof valor !== 'object')
    return JSON.stringify(valor) ?? 'null'
  if (Array.isArray(valor)) return `[${valor.map(jsonEstavel).join(',')}]`
  const campos = Object.entries(valor as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${jsonEstavel(v)}`)
  return `{${campos.join(',')}}`
}

/**
 * A marca de um registro: muda quando qualquer campo muda. Um resumo de 53
 * bits (cyrb53) basta para notar a mudança sem guardar uma segunda cópia.
 */
export function marcaDe(registro: unknown): string {
  const texto = jsonEstavel(registro)
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** Um registro local, já com a tabela e a chave. */
export interface RegistroLocal {
  tabela: string
  chave: string
  dados: Record<string, unknown>
}

/** O que o espelho sabe de um registro: a marca e a data da versão. */
export interface NoEspelho {
  marca: string
  alterado?: string
}

/** Um milissegundo depois: o apagado vence só a versão que este aparelho viu. */
function logoDepois(iso: string | undefined, agora: string): string {
  if (!iso) return agora
  return new Date(Date.parse(iso) + 1).toISOString()
}

/**
 * O que sobe: o que é novo ou mudou desde o espelho, e o que o espelho tem e
 * o banco não (apagado aqui).
 *
 * - A data de um registro alterado é o `alteradoEm` dele, quando muda junto;
 *   um registro que mudou sem mudar a data (ou que não a tem) leva a hora da
 *   rodada, para não perder para a própria versão anterior.
 * - O apagado leva a data da versão que o espelho conhece, mais 1 ms: vence
 *   essa versão, mas perde para uma edição feita depois em outro aparelho.
 */
export function mudancasLocais(
  registros: RegistroLocal[],
  espelho: Map<string, NoEspelho>,
  agora: string,
): Mudanca[] {
  const vistos = new Set<string>()
  const mudancas: Mudanca[] = []
  for (const { tabela, chave, dados } of registros) {
    const id = idDoEspelho(tabela, chave)
    vistos.add(id)
    const conhecido = espelho.get(id)
    if (conhecido?.marca === marcaDe(dados)) continue
    const alterado = dados.alteradoEm
    const dataPropria =
      typeof alterado === 'string' &&
      (conhecido?.alterado === undefined ||
        Date.parse(alterado) !== Date.parse(conhecido.alterado))
    mudancas.push({
      tabela,
      chave,
      dados,
      excluido: false,
      alterado_em: dataPropria ? alterado : agora,
    })
  }
  for (const [id, conhecido] of espelho) {
    if (vistos.has(id)) continue
    const barra = id.indexOf('/')
    mudancas.push({
      tabela: id.slice(0, barra),
      chave: id.slice(barra + 1),
      dados: null,
      excluido: true,
      alterado_em: logoDepois(conhecido.alterado, agora),
    })
  }
  return mudancas
}

/** Quanto voltar no recebimento, para não perder o que chegou junto. */
export const FOLGA_DO_RECEBIMENTO_MS = 60_000

/** Desde quando pedir ao servidor: o último recebido, menos a folga. */
export function recebimentoDesde(recebidoAte: string | undefined): string {
  if (!recebidoAte) return new Date(0).toISOString()
  return new Date(
    Date.parse(recebidoAte) - FOLGA_DO_RECEBIMENTO_MS,
  ).toISOString()
}
