// As 2 páginas da discografia da Radiohead (108 grupos), gravadas no mesmo
// dia só com os lançamentos oficiais (decisão 0023). A ordem das páginas muda
// de uma gravação para outra no MusicBrainz: teste que procura um disco pelo
// título deve procurar aqui, não numa página.
import pagina1 from './discografia-radiohead.json'
import pagina2 from './discografia-radiohead-2.json'

export const paginasDaRadiohead = [pagina1, pagina2]

export const gruposDaRadiohead = paginasDaRadiohead.flatMap(
  (pagina) => pagina['release-groups'],
)
