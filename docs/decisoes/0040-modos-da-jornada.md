# 0040. Os modos da jornada

Data: 24/12/2026

## Contexto

Até aqui, o Completo juntava estúdio, EPs e discos ao vivo, e o Arqueólogo juntava tudo, inclusive coletâneas e trilhas sonoras. O usuário pediu outra divisão: os singles fazem parte da obra antes dos discos ao vivo, e coletâneas só repetem faixas que a jornada já tem.

## Decisão

- **Essencial:** os álbuns de estúdio.
- **Completo:** os álbuns de estúdio, os EPs e os singles.
- **Arqueólogo:** também os discos ao vivo, os remixes e as demos.
- Coletâneas, trilhas sonoras e "outros" (entrevistas, mixtapes) não entram em nenhum modo. Continuam na discografia, com o filtro ligado.
- Cada modo contém o anterior, e a sugestão de passar para o modo seguinte continua valendo.

## Consequências

- A jornada guarda a lista inteira de discos do artista e filtra pelo modo ao ler, então as jornadas já começadas seguem a regra nova sem migração. Uma jornada no Completo perde os discos ao vivo da contagem e ganha os singles. As escutas não mudam.
- Na fase-1.md, a história 26 e a regra dos modos foram atualizadas. A especificacao.md fica como registro da visão original.
