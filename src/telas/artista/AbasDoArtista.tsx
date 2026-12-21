import { Abas } from '../../componentes/Abas'
import { ABAS, enderecoDaAba, idDaAba, idDoPainel, type Aba } from './abas'

/** Abas do cabeçalho do Artista. */
export function AbasDoArtista({ mbid, atual }: { mbid: string; atual: Aba }) {
  return (
    <Abas
      rotulo="Seções do artista"
      atual={atual}
      abas={ABAS.map(({ id, nome }) => ({
        id,
        nome,
        endereco: enderecoDaAba(mbid, id),
        idDaAba: idDaAba(id),
        idDoPainel: idDoPainel(id),
      }))}
    />
  )
}
