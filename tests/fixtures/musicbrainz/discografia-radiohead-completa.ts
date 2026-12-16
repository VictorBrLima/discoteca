// As 6 páginas da discografia da Radiohead (589 grupos), gravadas no mesmo
// dia. A ordem das páginas muda de uma gravação para outra no MusicBrainz:
// teste que procura um disco pelo título deve procurar aqui, não numa página.
import pagina1 from './discografia-radiohead.json'
import pagina2 from './discografia-radiohead-2.json'
import pagina3 from './discografia-radiohead-3.json'
import pagina4 from './discografia-radiohead-4.json'
import pagina5 from './discografia-radiohead-5.json'
import pagina6 from './discografia-radiohead-6.json'

export const paginasDaRadiohead = [
  pagina1,
  pagina2,
  pagina3,
  pagina4,
  pagina5,
  pagina6,
]

export const gruposDaRadiohead = paginasDaRadiohead.flatMap(
  (pagina) => pagina['release-groups'],
)
