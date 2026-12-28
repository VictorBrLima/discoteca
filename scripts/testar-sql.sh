#!/usr/bin/env bash
# Roda os scripts do Supabase num Postgres temporário e confere as regras das
# correções, de quem vê cada publicação, dos cinco discos, dos comentários, do
# catálogo, da busca nas listas e do link das jornadas.
# Precisa do Postgres instalado; não toca no servidor de verdade.
#   bash scripts/testar-sql.sh
set -euo pipefail
raiz="$(cd "$(dirname "$0")/.." && pwd)"
bin="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)"
[ -n "$bin" ] && PATH="$bin:$PATH"
pasta="$(mktemp -d)"
como=()
# O Postgres não roda como root.
if [ "$(id -u)" = 0 ]; then
  chown postgres "$pasta"
  como=(runuser -u postgres --)
fi
fechar() {
  "${como[@]}" "$(command -v pg_ctl)" -D "$pasta/dados" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$pasta"
}
trap fechar EXIT
"${como[@]}" "$(command -v initdb)" -D "$pasta/dados" -U postgres --auth=trust \
  --encoding=UTF8 --locale=C.UTF-8 >/dev/null
"${como[@]}" "$(command -v pg_ctl)" -D "$pasta/dados" -w -l "$pasta/log" \
  -o "-k $pasta -c listen_addresses=''" start >/dev/null
rodar() { psql -h "$pasta" -U postgres -q -v ON_ERROR_STOP=1 "$@"; }

rodar -f "$raiz/supabase/testes/preparar.sql"
# Duas vezes: cada script pode rodar de novo.
for vez in 1 2; do
  rodar -o /dev/null -f "$raiz/supabase/esquema.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
  sed '/create extension if not exists pg_cron/d' "$raiz/supabase/comunidade.sql" |
    rodar -o /dev/null 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
  rodar -o /dev/null -f "$raiz/supabase/correcoes.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
  # Na segunda vez, sem ele por último: o comunidade.sql não pode desfazê-lo.
  [ "$vez" = 2 ] || rodar -o /dev/null -f "$raiz/supabase/perfil-e-listas.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
  # O mesmo com este: o correcoes.sql de novo não pode esquecer os comentários.
  [ "$vez" = 2 ] || rodar -o /dev/null -f "$raiz/supabase/conversar.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
  rodar -o /dev/null -f "$raiz/supabase/catalogo.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
done
rodar -o /dev/null -f "$raiz/supabase/testes/catalogo.sql"
rodar -o /dev/null -f "$raiz/supabase/testes/correcoes.sql"
rodar -o /dev/null -f "$raiz/supabase/testes/perfil-e-listas.sql"
rodar -o /dev/null -f "$raiz/supabase/perfil-e-listas.sql"
rodar -o /dev/null -f "$raiz/supabase/testes/perfil-e-listas.sql"
rodar -o /dev/null -f "$raiz/supabase/testes/conversar.sql"
rodar -o /dev/null -f "$raiz/supabase/conversar.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
rodar -o /dev/null -f "$raiz/supabase/testes/conversar.sql"
# Duas vezes: pode rodar de novo.
for _ in 1 2; do
  rodar -o /dev/null -f "$raiz/supabase/busca.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
done
rodar -o /dev/null -f "$raiz/supabase/testes/busca.sql"
# Duas vezes também.
for _ in 1 2; do
  rodar -o /dev/null -f "$raiz/supabase/jornadas.sql" 2>"$pasta/avisos" || { cat "$pasta/avisos"; exit 1; }
done
rodar -o /dev/null -f "$raiz/supabase/testes/jornadas.sql"
echo "SQL: tudo certo"
