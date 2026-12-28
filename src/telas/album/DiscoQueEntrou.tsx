import { useNavigate } from 'react-router'
import { discoQueEntrou, ehDaLoja } from '../../dominio/loja'
import { useDiscografia } from '../artista/useDiscografia'
import { useDiscosQueEntraram } from '../artista/useDiscosQueEntraram'

/**
 * Num disco da Apple: se ele já entrou no MusicBrainz, leva as notas e a
 * página para o disco de lá (decisão 0080). O endereço antigo segue valendo.
 */
export function DiscoQueEntrou({
  id,
  titulo,
  single,
  artista,
}: {
  id: string
  titulo: string
  single: boolean
  artista: { id: string; name: string }
}) {
  const ir = useNavigate()
  const { discos } = useDiscografia(artista.id).data ?? {}
  useDiscosQueEntraram(artista.id, artista.name, discos, () => {
    // Uma resenha ou anotação pela metade se perderia: fica para a próxima.
    if (document.querySelector('dialog[open], main textarea')) return
    const novo = discoQueEntrou({ titulo, single }, discos ?? [])
    if (novo && ehDaLoja(id)) void ir(`/album/${novo.id}`, { replace: true })
  })
  return null
}
