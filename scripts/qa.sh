#!/bin/bash
# Batería de calidad de cada fase: tipos, lint, tests y build.
# Uso: bash scripts/qa.sh   (desde la raíz del repo)
# Muestra el código de salida real de cada paso y termina con error si alguno falla.
cd "$(dirname "$0")/.." || exit 1
fallas=0
paso() {
  local nombre=$1; shift
  local salida; salida=$("$@" 2>&1); local codigo=$?
  if [ $codigo -eq 0 ]; then echo "OK    $nombre"; else echo "FALLA $nombre (código $codigo)"; echo "$salida" | tail -25; fallas=$((fallas + 1)); fi
  if [ "$nombre" = "lint" ]; then echo "$salida" | grep -E "problems? \(" | sed 's/^/      /'; fi
  if [ "$nombre" = "test" ]; then echo "$salida" | grep -E "Tests? +[0-9]|Test Files" | sed 's/^/      /'; fi
}
paso "tsc --noEmit" pnpm exec tsc --noEmit
paso "lint" pnpm lint
paso "test" pnpm test
paso "build" pnpm build
echo "---"; [ $fallas -eq 0 ] && echo "Todo en verde" || echo "$fallas paso(s) con falla"
exit $fallas
