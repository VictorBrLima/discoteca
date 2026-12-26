// A ficha do disco (decisão 0064): gêneros e tags do álbum, e a gravadora e os
// créditos da edição exibida, como o MusicBrainz os tem.

import type { AlbumMB, ContagemMB, EdicaoComFaixasMB } from '../api/musicbrainz'
import { MAXIMO_DE_TAGS } from './correcoes'

const MAXIMO_DE_GENEROS = 4

const maisVotados = (lista: readonly ContagemMB[] | undefined) =>
  (lista ?? [])
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1))
    .map((c) => c.name.toLowerCase())

/** Os gêneros mais votados, como o MusicBrainz os escreve. */
export const generosDoDisco = (album: Pick<AlbumMB, 'genres'>): string[] =>
  maisVotados(album.genres).slice(0, MAXIMO_DE_GENEROS)

/**
 * As tags do MusicBrainz são texto livre: vêm paradas de sucesso, coleções de
 * alguém e grafias do mesmo gênero. Só entram as que dizem como o disco soa, e
 * a lista já é a tradução delas.
 */
const TAGS: Readonly<Record<string, string>> = {
  acoustic: 'acústico',
  aggressive: 'agressivo',
  alienation: 'alienação',
  angry: 'raivoso',
  anxious: 'ansioso',
  atmospheric: 'atmosférico',
  bittersweet: 'agridoce',
  calm: 'calmo',
  ceremonial: 'cerimonial',
  cold: 'frio',
  complex: 'complexo',
  'concept album': 'álbum conceitual',
  dark: 'sombrio',
  death: 'morte',
  dense: 'denso',
  depressive: 'depressivo',
  dramatic: 'dramático',
  dreamy: 'onírico',
  eclectic: 'eclético',
  emotional: 'emotivo',
  energetic: 'enérgico',
  epic: 'épico',
  ethereal: 'etéreo',
  existential: 'existencial',
  fantasy: 'fantasia',
  'female vocals': 'voz feminina',
  'female vocalist': 'voz feminina',
  'female vocalists': 'voz feminina',
  funny: 'engraçado',
  futuristic: 'futurista',
  groovy: 'com groove',
  happy: 'alegre',
  heavy: 'pesado',
  hypnotic: 'hipnótico',
  improvisation: 'improviso',
  instrumental: 'instrumental',
  introspective: 'introspectivo',
  ironic: 'irônico',
  'lo-fi': 'lo-fi',
  lonely: 'solitário',
  longing: 'saudoso',
  love: 'amor',
  lush: 'exuberante',
  'male vocals': 'voz masculina',
  'male vocalist': 'voz masculina',
  'male vocalists': 'voz masculina',
  melancholic: 'melancólico',
  melancholy: 'melancólico',
  mellow: 'suave',
  melodic: 'melódico',
  minimalistic: 'minimalista',
  mysterious: 'misterioso',
  nature: 'natureza',
  nocturnal: 'noturno',
  noisy: 'ruidoso',
  nostalgic: 'nostálgico',
  ominous: 'ameaçador',
  passionate: 'apaixonado',
  party: 'festa',
  pastoral: 'pastoral',
  philosophical: 'filosófico',
  playful: 'brincalhão',
  poetic: 'poético',
  political: 'político',
  polyphonic: 'polifônico',
  progressive: 'progressivo',
  protest: 'protesto',
  psychedelic: 'psicodélico',
  quirky: 'excêntrico',
  raw: 'cru',
  rebellious: 'rebelde',
  religious: 'religioso',
  repetitive: 'repetitivo',
  rhythmic: 'rítmico',
  romantic: 'romântico',
  sad: 'triste',
  sampling: 'samples',
  sarcastic: 'sarcástico',
  'science fiction': 'ficção científica',
  sensual: 'sensual',
  serious: 'sério',
  soothing: 'tranquilizante',
  sombre: 'sombrio',
  spiritual: 'espiritual',
  suspenseful: 'de suspense',
  surreal: 'surreal',
  technical: 'técnico',
  uplifting: 'inspirador',
  urban: 'urbano',
  war: 'guerra',
  warm: 'quente',
}

/** As tags que dizem como o disco soa, em português, da mais votada em diante. */
export function tagsDoDisco(album: Pick<AlbumMB, 'genres' | 'tags'>): string[] {
  const generos = new Set((album.genres ?? []).map((g) => g.name.toLowerCase()))
  const nomes = maisVotados(album.tags).flatMap((t) =>
    !generos.has(t) && Object.hasOwn(TAGS, t) ? TAGS[t] : [],
  )
  return [...new Set(nomes)].slice(0, MAXIMO_DE_TAGS)
}

/** As funções da ficha, na ordem em que o disco se faz. */
const FUNCOES: ReadonlyArray<{ rotulo: string; tipos: readonly string[] }> = [
  { rotulo: 'Produção', tipos: ['producer'] },
  {
    rotulo: 'Arranjos',
    tipos: [
      'arranger',
      'instrument arranger',
      'vocal arranger',
      'orchestrator',
    ],
  },
  { rotulo: 'Regência', tipos: ['conductor'] },
  {
    rotulo: 'Gravação',
    tipos: ['recording', 'engineer', 'audio', 'sound'],
  },
  { rotulo: 'Mixagem', tipos: ['mix'] },
  { rotulo: 'Masterização', tipos: ['mastering'] },
  {
    rotulo: 'Arte da capa',
    tipos: [
      'art direction',
      'design/illustration',
      'design',
      'graphic design',
      'illustration',
      'artwork',
    ],
  },
  { rotulo: 'Fotografia', tipos: ['photography'] },
]

export interface CreditoDaFicha {
  rotulo: string
  artistas: { id: string; nome: string }[]
}

export interface FichaDaEdicao {
  /** Vazia quando o MusicBrainz não diz; "Independente" sem gravadora. */
  gravadoras: string[]
  creditos: CreditoDaFicha[]
}

/** O selo que o MusicBrainz usa para dizer que não há gravadora. */
const SEM_GRAVADORA = '157afde4-4bf5-4039-8ad2-5a15acc85176'

export function fichaDaEdicao(edicao: EdicaoComFaixasMB): FichaDaEdicao {
  const gravadoras = (edicao['label-info'] ?? []).flatMap(({ label }) =>
    !label ? [] : label.id === SEM_GRAVADORA ? 'Independente' : label.name,
  )
  const creditos = FUNCOES.flatMap(({ rotulo, tipos }) => {
    const artistas = new Map<string, string>()
    for (const { type, artist } of edicao.relations ?? [])
      if (artist && tipos.includes(type)) artistas.set(artist.id, artist.name)
    return artistas.size === 0
      ? []
      : {
          rotulo,
          artistas: [...artistas].map(([id, nome]) => ({ id, nome })),
        }
  })
  return { gravadoras: [...new Set(gravadoras)], creditos }
}
