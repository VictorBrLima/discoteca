// Os gêneros do MusicBrainz vêm em inglês e em minúsculas ("alternative
// rock", "idm"). Os mais comuns têm nome em português; os que o Brasil chama
// pelo nome de fora ficam como estão, com as siglas em maiúsculas.

const NOMES: Readonly<Record<string, string>> = {
  'acoustic rock': 'rock acústico',
  'african music': 'música africana',
  'alternative country': 'country alternativo',
  'alternative dance': 'dance alternativo',
  'alternative folk': 'folk alternativo',
  'alternative hip hop': 'hip hop alternativo',
  'alternative metal': 'metal alternativo',
  'alternative pop': 'pop alternativo',
  'alternative r&b': 'R&B alternativo',
  'alternative rock': 'rock alternativo',
  'avant-garde': 'vanguarda',
  'avant-garde jazz': 'jazz de vanguarda',
  'baroque pop': 'pop barroco',
  'brazilian rock': 'rock brasileiro',
  'chamber pop': 'pop de câmara',
  classical: 'música clássica',
  'classic rock': 'rock clássico',
  'conscious hip hop': 'hip hop consciente',
  'contemporary classical': 'clássica contemporânea',
  'contemporary country': 'country contemporâneo',
  'contemporary folk': 'folk contemporâneo',
  'contemporary r&b': 'R&B contemporâneo',
  'crossover prog': 'prog crossover',
  electronic: 'eletrônica',
  'electronic rock': 'rock eletrônico',
  'electric blues': 'blues elétrico',
  'experimental electronic': 'eletrônica experimental',
  'experimental hip hop': 'hip hop experimental',
  'experimental pop': 'pop experimental',
  'experimental rock': 'rock experimental',
  'film score': 'trilha de cinema',
  'garage rock': 'rock de garagem',
  'gothic metal': 'metal gótico',
  'gothic rock': 'rock gótico',
  'indie electronic': 'indie eletrônico',
  'industrial metal': 'metal industrial',
  'industrial rock': 'rock industrial',
  // Sozinhos, "latina" e "clássica" soavam cortados (decisão 0083).
  latin: 'música latina',
  'latin jazz': 'jazz latino',
  'latin pop': 'pop latino',
  'latin rock': 'rock latino',
  minimalism: 'minimalismo',
  'modern classical': 'clássica moderna',
  'neo-psychedelia': 'neopsicodelia',
  opera: 'ópera',
  orchestral: 'orquestral',
  'progressive house': 'house progressivo',
  'progressive metal': 'metal progressivo',
  'progressive pop': 'pop progressivo',
  'progressive rock': 'rock progressivo',
  'psychedelic folk': 'folk psicodélico',
  'psychedelic pop': 'pop psicodélico',
  'psychedelic rock': 'rock psicodélico',
  'psychedelic soul': 'soul psicodélico',
  psychedelia: 'psicodelia',
  'singer-songwriter': 'cantautor',
  soundtrack: 'trilha sonora',
  'southern hip hop': 'hip hop do sul dos EUA',
  'southern rock': 'rock sulista dos EUA',
  'symphonic metal': 'metal sinfônico',
  'symphonic rock': 'rock sinfônico',
  'traditional folk': 'folk tradicional',
  'traditional pop': 'pop tradicional',
  'vocal jazz': 'jazz vocal',
}

/** As siglas, onde aparecerem: "alternative r&b" sem tradução, "uk garage". */
const SIGLAS: ReadonlySet<string> = new Set([
  'aor',
  'ebm',
  'edm',
  'idm',
  'mpb',
  'nwobhm',
  'r&b',
  'uk',
  'us',
])

/**
 * O nome do gênero para a tela, em minúsculas como no meio de uma frase; quem
 * o mostra no começo da linha põe a maiúscula (`first-letter:uppercase`).
 */
export function nomeDoGenero(nome: string): string {
  const chave = nome.toLowerCase()
  // Só as chaves daqui: a palavra "constructor" acharia a do objeto.
  if (Object.hasOwn(NOMES, chave)) return NOMES[chave]
  return nome
    .split(' ')
    .map((palavra) =>
      SIGLAS.has(palavra.toLowerCase()) ? palavra.toUpperCase() : palavra,
    )
    .join(' ')
}
