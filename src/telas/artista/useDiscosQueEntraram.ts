import { useEffect } from 'react'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { useBanco } from '../../dados/contextoBanco'
import { trocarDiscosQueEntraram } from '../../dados/discosQueEntraram'
import type { DiscoDoArtista } from '../../dominio/discografia'

/**
 * Leva para o MusicBrainz o que a pessoa guardou nos discos da Apple que já
 * entraram lá (decisão 0079). `aoTerminar` vem depois da troca.
 */
export function useDiscosQueEntraram(
  artistaId: string,
  nome: string | undefined,
  discos: readonly DiscoDoArtista[] | undefined,
  aoTerminar?: () => void,
) {
  const banco = useBanco()
  const { musicbrainz } = useFontesDaBusca()
  useEffect(() => {
    if (!discos || nome === undefined) return
    let ligado = true
    trocarDiscosQueEntraram(
      banco,
      musicbrainz,
      { id: artistaId, nome },
      discos,
    ).then(
      // Quem já saiu da página não é levado a lugar nenhum.
      () => ligado && aoTerminar?.(),
      () => {},
    )
    return () => {
      ligado = false
    }
    // Só a chegada dos discos conta: a função muda a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banco, musicbrainz, artistaId, nome, discos])
}
