#!/usr/bin/env bash
# Optimiza las fotos originales para la web: las reduce al tamaño que la página
# realmente usa, las recomprime y les quita los metadatos (incluido el GPS).
#
# Uso:   ./scripts/optimize-images.sh <carpeta-con-fotos-originales>
# Ej.:   ./scripts/optimize-images.sh "../oruro-backpackers-web 5/img"
#
# Requiere ffmpeg (brew install ffmpeg). Las fotos originales NO se modifican.
# Nombres esperados en la carpeta de origen: ver docs/FOTOS.md
set -euo pipefail

SRC="${1:?Indica la carpeta con las fotos originales}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/assets/img"
Q=4   # calidad JPEG de ffmpeg: 2 = máxima, 31 = mínima. 4 ≈ calidad 80-85.

command -v ffmpeg >/dev/null || { echo "Falta ffmpeg (brew install ffmpeg)"; exit 1; }
mkdir -p "$OUT"/{brand,home,rooms,gallery/thumbs}

# resize <origen> <destino> <lado-mayor-máximo> [calidad]
resize() {
  local in="$SRC/$1" out="$OUT/$2" max="$3" q="${4:-$Q}"
  [[ -f "$in" ]] || { echo "  (falta $1, se omite)"; return; }
  ffmpeg -loglevel error -y -i "$in" -map_metadata -1 \
    -vf "scale='if(gt(iw,ih),min($max,iw),-2)':'if(gt(iw,ih),-2,min($max,ih))':flags=lanczos" \
    -q:v "$q" "$out"
  # Si la foto ya era liviana y recomprimir la agranda, se usa la original sin metadatos.
  if (( $(wc -c <"$out") > $(wc -c <"$in") )); then
    ffmpeg -loglevel error -y -i "$in" -map_metadata -1 -c:v copy "$out"
  fi
  printf "  %-34s %5s KB\n" "$2" "$(( $(wc -c <"$out") / 1024 ))"
}

# crop <origen> <destino> <ancho> <alto>: recorta al centro con esa proporción exacta
crop() {
  local in="$SRC/$1" out="$OUT/$2" w="$3" h="$4"
  [[ -f "$in" ]] || { echo "  (falta $1, se omite)"; return; }
  ffmpeg -loglevel error -y -i "$in" -map_metadata -1 \
    -vf "scale=$w:$h:force_original_aspect_ratio=increase:flags=lanczos,crop=$w:$h" \
    -q:v "$Q" "$out"
  printf "  %-34s %5s KB\n" "$2" "$(( $(wc -c <"$out") / 1024 ))"
}

echo "Marca"
[[ -f "$SRC/logo.png" ]] && cp "$SRC/logo.png" "$OUT/brand/logo.png" && echo "  brand/logo.png (copiado)"
crop og-image.jpg brand/og-image.jpg 1200 630          # vista previa en WhatsApp/Facebook

echo "Inicio"
resize hero-entrada.jpg         home/hero-entrada.jpg         1920
resize inicio-jardin.jpg        home/inicio-jardin.jpg        1200
resize habitaciones-portada.jpg home/habitaciones-portada.jpg 1200
resize desayuno-cocina.jpg      home/desayuno-cocina.jpg      1200
resize tours-traslados.jpg      home/tours-traslados.jpg      1200

echo "Habitaciones"
for r in 1 2 3 4 5 5_5 6 7 8; do resize "room-$r.jpg" "rooms/room-$r.jpg" 900; done

echo "Galería (foto grande + miniatura)"
for n in 1 2 3 4 5 6 7 8; do
  resize "galeria-0$n.jpg" "gallery/0$n.jpg" 1400 6
  crop   "galeria-0$n.jpg" "gallery/thumbs/0$n.jpg" 480 480
done

echo "Total: $(du -sh "$OUT" | cut -f1)"
