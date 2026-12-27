// Datas de lançamento que a fonte erra (decisão 0072). O MusicBrainz tira a
// data do álbum da edição mais antiga, e às vezes ela é uma promocional, de
// antes do lançamento: a ordem da jornada e o ano ficariam errados. Entra aqui
// só o que foi conferido nas edições oficiais do próprio álbum. Os scripts que
// geram o índice e o Explorar também passam por aqui.

/** Pelo id do release group, a data da edição original. */
const DATAS_CORRIGIDAS: Readonly<Record<string, string>> = {
  // The Bends, do Radiohead: a de 1994-11-29 é promocional. Esta é a britânica,
  // com as 12 faixas do disco; a japonesa saiu cinco dias antes, com duas a
  // mais, e a data também escolhe a edição original.
  'b8048f24-c026-3398-b23a-b5e50716cbc7': '1995-03-13',
}

/** O mesmo álbum, com a data certa; o próprio, se não há correção. */
export function comDataCerta<
  T extends { id: string; 'first-release-date'?: string | null },
>(grupo: T): T {
  const data = DATAS_CORRIGIDAS[grupo.id]
  return data ? { ...grupo, 'first-release-date': data } : grupo
}
