// As frases livres em inglês do índice de busca, que a fórmula de
// descricaoDoArtista.ts não lê, já em português (decisão 0084). A chave é a
// descrição do MusicBrainz com o hífen comum. Sem país quando a linha de baixo
// já o diz, e sem palpite sobre o gênero da pessoa. O teste acusa a frase nova
// que um índice refeito trouxer.

export const DESCRICOES_PRONTAS: Readonly<Record<string, string>> = {
  // De quem é o nome ou de que grupo a pessoa é: não se traduz.
  BTS: 'BTS',
  Cyrus: 'Cyrus',
  'Dallon Weekes': 'Dallon Weekes',
  'Marcus Füreder': 'Marcus Füreder',
  'The Beatles': 'The Beatles',
  Vocaloid: 'Vocaloid',
  'Willow Smith': 'Willow Smith',
  Raimundos: 'Raimundos',
  'ex-Exaltasamba': 'ex-Exaltasamba',
  Manicongo: 'Manicongo',
  'O poetinha': 'O poetinha',
  'Dominique Dillon': 'Dominique Dillon',
  'Kiko Dinucci, Marcelo Cabral, Rodrigo Campos e Romulo Fróes':
    'Kiko Dinucci, Marcelo Cabral, Rodrigo Campos e Romulo Fróes',
  // Do Brasil.
  'aka Baby Consuelo': 'antes Baby Consuelo',
  'aka Jupiter Apple': 'também Jupiter Apple',
  'aka Orlandivo': 'também Orlandivo',
  'aka Udora': 'depois Udora',
  'Anna Miranda, DJ and producer from São Paulo, Brazil':
    'Anna Miranda, DJ que produz, de São Paulo',
  'band of Rodolfo Abrantes., former Raimundos':
    'banda de Rodolfo Abrantes, ex-Raimundos',
  'bossa nova singer from Brazil, guitar': 'canta bossa nova e toca violão',
  'Brazilian humoristic singer': 'canta com humor',
  'Brazilian lead singer of O Rappa': 'voz de O Rappa',
  'lead singer of Charlie Brown Jr.': 'voz do Charlie Brown Jr.',
  'Pagode & Samba band': 'banda de pagode e samba',
  'samba vocalist': 'canta samba',
  'banda de samba-reggae': 'banda de samba-reggae',
  'brazilian singer, "O Cantor das Multidões"':
    'canta, “O Cantor das Multidões”',
  'sertaneja duo': 'dupla sertaneja',
  'the father': 'o pai',
  'the son': 'o filho',
  "70's Brazilian satirical trio": 'trio de sátira dos anos 70',
  // Do mundo todo.
  'UK rock band, “The Fab Four”': 'banda de rock, “The Fab Four”',
  'virtual band': 'banda virtual',
  '1980s–1990s US grunge band': 'banda de grunge dos anos 80 e 90',
  '“King of Pop”': '“Rei do Pop”',
  '1980s English rock band': 'banda de rock dos anos 80, da Inglaterra',
  'UK electronic group, main member Liam Howlett':
    'grupo de música eletrônica de Liam Howlett',
  'Noel & Liam Gallagher': 'Noel e Liam Gallagher',
  '“Queen of Pop”': '“Rainha do Pop”',
  'alt rock, multi-instrumentalist Beck Hansen':
    'Beck Hansen, rock alternativo, toca vários instrumentos',
  'country music legend': 'lenda da música country',
  'Japanese-Australian singer-songwriter, rapper':
    'rapper que canta e compõe, do Japão e da Austrália',
  '70s–80s British punk rock band': 'banda de punk rock dos anos 70 e 80',
  'the band': 'a banda',
  'French electro house, Gaspard Augé & Xavier de Rosnay':
    'electro house, Gaspard Augé e Xavier de Rosnay',
  'American singer and actor, “Ol’ Blue Eyes”': 'canta e atua, “Ol’ Blue Eyes”',
  'NYC rock band': 'banda de rock, de Nova York',
  'Andre Young, rap producer': 'Andre Young, produz rap',
  '“The Artist Formerly Known as…”': '“O artista antes conhecido como…”',
  '“The King of Rock and Roll”': '“O Rei do Rock and Roll”',
  'American singer-producer': 'canta e produz',
  'SUGA of BTS': 'SUGA, do BTS',
  'Glaswegian electronic pop trio': 'trio de pop eletrônico, de Glasgow',
  'Lou Reed’s seminal rock band': 'a influente banda de rock de Lou Reed',
  'jazz trumpeter, bandleader, songwriter':
    'toca trompete de jazz, lidera banda e compõe',
  'American singer fka Ke$ha': 'canta, antes Ke$ha',
  'underground hip-hop duo Madlib and MF DOOM':
    'duo de hip-hop underground, Madlib e MF DOOM',
  'American progressive sludge metal band from Atlanta, Georgia':
    'banda de sludge metal progressivo, de Atlanta, Geórgia',
  'US hip hop producer, DJ & instrumentalist':
    'DJ que produz hip hop e toca instrumentos',
  'US groove metal band, Arlington, TX':
    'banda de groove metal, de Arlington, TX',
  'US, electronic': 'música eletrônica',
  'guitarist and back-up vocalist with The Internet; born 1998':
    'toca guitarra e faz vocais de apoio no The Internet; nasceu em 1998',
  'Russian-German producer': 'produz, da Rússia e da Alemanha',
  'of Genesis': 'do Genesis',
  'South Korean rapper, from BTS': 'rapper, do BTS',
  'US rapper Terrence Thornton, member of Clipse':
    'Terrence Thornton, rapper, do Clipse',
  'US post-genre artist, AKA That Poppy':
    'artista que mistura gêneros, ou That Poppy',
  'group founded by Walter Becker and Donald Fagen':
    'grupo fundado por Walter Becker e Donald Fagen',
  'Canadian singer-songwriter and poet': 'canta, compõe e escreve poesia',
  'British electro-pop artist': 'artista de electropop, do Reino Unido',
  'UK electronic duo Guy & Howard Lawrence':
    'duo de música eletrônica, Guy e Howard Lawrence',
  'US musician, composer, activist & filmmaker':
    'artista que compõe, dirige filmes e faz ativismo',
  'US electronic producer/songwriter Scott Hansen from SF':
    'Scott Hansen, compõe e produz música eletrônica, de São Francisco',
  'Norwegian DJ & producer Kyrre Gørvell-Dahll a.k.a. ※':
    'Kyrre Gørvell-Dahll, DJ que produz, ou ※',
  'American comedy rock duo': 'duo de rock cômico',
  'formerly of Genesis': 'ex-integrante do Genesis',
  'singer, songwriter & member of The Police':
    'canta e compõe, integrante do The Police',
  'Austin, TX rock band': 'banda de rock, de Austin, TX',
  'of Simon & Garfunkel': 'do Simon & Garfunkel',
  'US R&B/pop singer and dancer': 'canta R&B e pop, e dança',
  'glitch hop/pop artist': 'artista de glitch hop e pop',
  'Christian rock band': 'banda de rock cristão',
  'American score composer and conductor':
    'compõe trilhas sonoras e rege orquestra',
  'Iranian-German score composer':
    'compõe trilhas sonoras, do Irã e da Alemanha',
  'Texas post-rock': 'post-rock, do Texas',
  'US producer and rapper aka Jay Dee': 'rapper que produz, ou Jay Dee',
  'Franck Hueso’s electro rock/synthwave project':
    'projeto de electro rock e synthwave de Franck Hueso',
  'DE/US | pop': 'pop, da Alemanha e dos Estados Unidos',
  'electronic act from Dan Snaith':
    'projeto de música eletrônica de Dan Snaith',
  'Brighton UK two piece rock band': 'duo de rock, de Brighton',
  'Special Purpose Artist – Do not add releases here, if possible.':
    'para discos sem artista conhecido',
  'Leslie Feist – American-Canadian indie pop singer / of Broken Social Scene':
    'Leslie Feist, canta indie pop, do Broken Social Scene',
  'band led by the eponymous singer': 'a banda, com a voz de Sade Adu',
  'American comedian': 'humorista',
  'English-Irish pop boy band': 'boy band de pop, da Inglaterra e da Irlanda',
  'New York-based hip hop artist Ian Bavitz':
    'Ian Bavitz, artista de hip hop, de Nova York',
  'Daniel Lopatin, commonly abbreviated OPN': 'Daniel Lopatin, ou OPN',
  'New Jersey punk band': 'banda de punk, de Nova Jersey',
  'English DJ, record producer, and remixer':
    'DJ que produz e faz remixes, da Inglaterra',
  'Canadian instrumental band': 'banda instrumental',
  'rock & blues multi-instrumentalist, The White Stripes, Third Man Records':
    'toca vários instrumentos, do rock ao blues, The White Stripes, Third Man Records',
  'Atlanta rapper, member of Migos': 'rapper de Atlanta, do Migos',
  'British 1960s rock supergroup': 'supergrupo de rock dos anos 60',
  'Italian classical and score composer':
    'compõe música clássica e trilhas sonoras',
  'Atlanta US rapper & producer Clifford Harris':
    'Clifford Harris, rapper que produz, de Atlanta',
  'video game composer and sound designer':
    'compõe para videogames e cria efeitos sonoros',
  'London modern soul collective': 'coletivo de soul moderno, de Londres',
  'band with Ronnie James Dio': 'banda de Ronnie James Dio',
  'Scottish producer, songwriter, and DJ Sophie Xeon':
    'Sophie Xeon, DJ que compõe e produz, da Escócia',
  'Greek composer of electronic, new age and classical':
    'compõe música eletrônica, new age e música clássica',
  'industrial/noise rock band from California':
    'banda de rock industrial e noise rock, da Califórnia',
  "Michelle Zauner's solo project and band":
    'projeto solo e banda de Michelle Zauner',
  'US video game music composer': 'compõe música para videogames',
  'UK indie folk band fronted by Elena Tonra':
    'banda de indie folk com a voz de Elena Tonra',
  'Paramore vocalist': 'canta no Paramore',
  'Minnesota indie rock/slowcore band':
    'banda de indie rock e slowcore, de Minnesota',
  'in Australia known as The Saboteurs': 'na Austrália, The Saboteurs',
  'German metalcore, fka Eskimo Callboy': 'metalcore, antes Eskimo Callboy',
  'Modeselektor and Apparat': 'Modeselektor e Apparat',
  'Lebanese-born English pop singer':
    'canta pop, da Inglaterra, nasceu no Líbano',
  'US midwest emo': 'midwest emo',
  'Noah Lennox from Animal Collective': 'Noah Lennox, do Animal Collective',
  'Australian musical project': 'projeto musical',
  'Chicago-based electronic artist Randy Goffe':
    'Randy Goffe, artista de música eletrônica, de Chicago',
  'Kehlani Ashley Parrish, an American singer-songwriter':
    'Kehlani Ashley Parrish, canta e compõe',
  'Neil Cicierega project': 'projeto de Neil Cicierega',
  'US chiptune rock band': 'banda de rock com chiptune',
  'The Godfather of Soul': 'O Padrinho do Soul',
  'Berkeley, California punk band': 'banda de punk, de Berkeley, Califórnia',
  'indie rock duo Danger Mouse & James Mercer':
    'duo de indie rock, Danger Mouse e James Mercer',
  'Armenian-American rock musician and writer':
    'artista de rock que escreve, da Armênia e dos Estados Unidos',
  'French blackgaze': 'blackgaze',
  'US singer and actor, aka Max Schneider': 'canta e atua, ou Max Schneider',
  'Norwegian experimental electronica band': 'banda de eletrônica experimental',
  'US jazz pianist, keyboardist, bandleader and composer':
    'toca piano e teclado de jazz, lidera banda e compõe',
  'USA post-black metal/shoegaze': 'post-black metal e shoegaze',
  'rapper Colson Baker, fka Machine Gun Kelly':
    'Colson Baker, rapper, antes Machine Gun Kelly',
  'LA alt rock': 'rock alternativo, de Los Angeles',
  'video game, film & anime composer known for Final Fantasy':
    'compõe para videogames, filmes e animes, como Final Fantasy',
  'founder of Porcupine Tree': 'fundou o Porcupine Tree',
  'US experimental hip-hop': 'hip-hop experimental, dos Estados Unidos',
  'British/American rock band':
    'banda de rock, do Reino Unido e dos Estados Unidos',
  'London rapper': 'rapper de Londres',
  'American singer and actress aka J.Lo': 'canta e atua, ou J.Lo',
  'rock band, Ann and Nancy Wilson': 'banda de rock de Ann e Nancy Wilson',
  'Dutch electronic music trio Nik Roos, Thijs De Vlieger & Martijn Van Sonder':
    'trio de música eletrônica, Nik Roos, Thijs De Vlieger e Martijn Van Sonder',
  'composer & musical director': 'compõe e faz direção musical',
  'new-age project created by Michael Cretu':
    'projeto de new age criado por Michael Cretu',
  'Japanese experimental doom/sludge/drone/psych/metal band':
    'banda experimental de doom, sludge, drone, psicodelia e metal',
  'indie rock band 2008+': 'banda de indie rock, desde 2008',
  'Paul McCartney’s band': 'banda de Paul McCartney',
  'US power/progressive metal band': 'banda de power metal e metal progressivo',
  'rapper, producer, fka Rich Chigga': 'rapper que produz, antes Rich Chigga',
}
