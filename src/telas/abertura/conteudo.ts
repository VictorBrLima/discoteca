// As quatro telas da abertura: capturas do próprio app, com dados de exemplo.
// Os quadros se trocam sozinhos; a captura comprida desce devagar.

import diario from './imagens/diario.webp'
import jornada1 from './imagens/jornada1.webp'
import jornada2 from './imagens/jornada2.webp'
import jornada3 from './imagens/jornada3.webp'
import nota1 from './imagens/nota1.webp'
import nota2 from './imagens/nota2.webp'
import nota3 from './imagens/nota3.webp'
import nota4 from './imagens/nota4.webp'
import nota5 from './imagens/nota5.webp'
import nota6 from './imagens/nota6.webp'
import nota7 from './imagens/nota7.webp'
import nota8 from './imagens/nota8.webp'
import nota9 from './imagens/nota9.webp'
import trilha from './imagens/trilha.webp'

export interface Tela {
  titulo: string
  texto: string
  quadros: readonly string[]
  /** Quanto cada quadro fica, em ms, menos o último, que fica de vez. */
  ritmo?: readonly number[]
}

export const TELAS: readonly Tela[] = [
  {
    titulo: 'Disco por disco, do primeiro ao último',
    texto: 'Escolha um artista e ouça a obra na ordem em que saiu.',
    quadros: [jornada1, jornada2, jornada3],
    ritmo: [1600, 1100],
  },
  {
    titulo: 'A sua nota vem primeiro',
    texto:
      'Dê as estrelas e escreva o que ficou. A crítica só se abre depois que você ouve.',
    quadros: [nota1, nota2, nota3, nota4, nota5, nota6, nota7, nota8, nota9],
    ritmo: [1200, 170, 170, 170, 170, 700, 450, 450],
  },
  {
    titulo: 'A história de um gênero, em discos',
    texto:
      'Do samba ao rock alternativo: os discos-chave, com o motivo de cada um estar ali.',
    quadros: [trilha],
  },
  {
    titulo: 'Tudo fica no seu diário',
    texto:
      'Data, nota, resenha e faixas favoritas. Só você vê, até decidir publicar.',
    quadros: [diario],
  },
]

/** A última tela: a escolha dos artistas. */
export const FINAL = TELAS.length
