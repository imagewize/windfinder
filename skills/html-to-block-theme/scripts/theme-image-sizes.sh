#!/bin/bash
# Write 800px and 1200px copies of a theme's photos, for the srcset that
# assets/theme-images/images.php adds. The originals are not changed.
#
# Usage: theme-image-sizes.sh <theme>/assets/img
#
# Uses sips (macOS) or ImageMagick. QUALITY sets the JPEG and WebP quality (default 70).
# A copy that is newer than its original is kept, so run it again after adding photos.

set -euo pipefail

dir="${1:?usage: theme-image-sizes.sh <theme>/assets/img}"
quality="${QUALITY:-70}"
[ -d "$dir" ] || { echo "no such folder: $dir" >&2; exit 1; }

shopt -s nullglob nocaseglob

for file in "$dir"/*.{jpg,jpeg,png,webp}; do
  if command -v magick >/dev/null; then
    width=$(magick identify -format '%w' "$file")
  else
    width=$(sips -g pixelWidth "$file" | awk '/pixelWidth/ {print $2}')
  fi
  for size in 800 1200; do
    [ "$width" -gt "$size" ] || continue
    out="$dir/$size/$(basename "$file")"
    if [ -f "$out" ] && [ "$out" -nt "$file" ]; then
      continue
    fi
    mkdir -p "$dir/$size"
    if command -v magick >/dev/null; then
      magick "$file" -auto-orient -resize "${size}x" -strip -quality "$quality" "$out"
    else
      case "$file" in
        *.[jJ][pP]*) sips --resampleWidth "$size" -s formatOptions "$quality" "$file" --out "$out" >/dev/null ;;
        *.[pP][nN][gG]) sips --resampleWidth "$size" "$file" --out "$out" >/dev/null ;;
        *) echo "skip  $file: sips cannot write WebP, install ImageMagick" >&2; continue ;;
      esac
    fi
    echo "ok    $out"
  done
done
