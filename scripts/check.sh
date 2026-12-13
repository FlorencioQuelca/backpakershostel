#!/usr/bin/env bash
# Revisión automática antes de publicar (se ejecuta también en GitHub Actions).
#  1. Que cada archivo referenciado en HTML/CSS exista.
#  2. Que los JavaScript no tengan errores de sintaxis (requiere Node.js).
#  3. Que cada texto de i18n.js tenga los 7 idiomas.
#  4. Que ninguna imagen pese más de 600 KB.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; PUB="$ROOT/public"; fail=0
err() { echo "✗ $*"; fail=1; }

echo "1) Enlaces locales"
for f in "$PUB"/*.html "$PUB"/assets/css/*.css; do
  dir="$(dirname "$f")"
  grep -oE '(src|href)="[^"]+"|url\([^)]+\)' "$f" | sed -E 's/^(src|href)="//; s/"$//; s/^url\(//; s/\)$//' |
  grep -vE '^(https?:|mailto:|tel:|#|data:|\$\{)' | sed 's/[?#].*$//' | sort -u | while read -r ref; do
    [[ -z "$ref" ]] && continue
    if [[ "$ref" == /* ]]; then p="$PUB$ref"; else p="$dir/$ref"; fi
    [[ "$ref" == "/" ]] && p="$PUB/index.html"
    [[ -e "$p" ]] || echo "✗ $(basename "$f"): no existe $ref"
  done
done | tee /tmp/check-links.$$; [[ -s /tmp/check-links.$$ ]] && fail=1; rm -f /tmp/check-links.$$
# Imágenes que el JavaScript arma por nombre
for r in 1 2 3 4 5 5_5 6 7 8; do [[ -f "$PUB/assets/img/rooms/room-$r.jpg" ]] || echo "  aviso: falta rooms/room-$r.jpg (se mostrará el número)"; done
for n in 1 2 3 4 5 6 7 8; do [[ -f "$PUB/assets/img/gallery/0$n.jpg" && -f "$PUB/assets/img/gallery/thumbs/0$n.jpg" ]] || echo "  aviso: falta gallery/0$n.jpg o su miniatura"; done

echo "2) Sintaxis JavaScript"
if command -v node >/dev/null; then
  for f in "$PUB"/assets/js/*.js; do node --check "$f" || err "error de sintaxis en $(basename "$f")"; done
  cp "$ROOT/apps-script/Codigo.gs" /tmp/codigo-check.$$.js && { node --check /tmp/codigo-check.$$.js || err "error de sintaxis en Codigo.gs"; }; rm -f /tmp/codigo-check.$$.js
else echo "  (Node.js no instalado: se omite)"; fi

echo "3) Traducciones"
awk -F'|' '/^[a-zA-Z0-9]+\|/ && NF!=8 {print "✗ i18n.js línea " NR ": " NF-1 " idiomas en vez de 7 (" $1 ")"; bad=1} END{exit bad}' "$PUB/assets/js/i18n.js" || fail=1

echo "4) Peso de imágenes"
while IFS= read -r f; do err "imagen pesada (>600 KB): ${f#$PUB/}"; done < <(find "$PUB/assets/img" -type f -size +600k)

[[ $fail == 0 ]] && echo "✓ Todo correcto" || { echo "Hay errores"; exit 1; }
