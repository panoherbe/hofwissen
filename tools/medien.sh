#!/bin/sh
# Bereitet die Medien der Erstbefüllung auf: aus jedem Bild in inhalte/medien/original/ werden WebP-Fassungen mit
# 480, 960 und 1600 px Breite (für srcset), und inhalte/medien/varianten.json nennt Maße und Dateien.
# Läuft in zwei Containern (ImageMagick, Node.js); auf dem Rechner wird nichts installiert.
#   sh tools/medien.sh [ImageMagick-Abbild, Standard dpokidov/imagemagick:7.1.1-47]
set -eu
cd "$(dirname "$0")/.."
BILD="${1:-dpokidov/imagemagick:7.1.1-47}"
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/inhalte/medien:/m" -w /m --entrypoint sh "$BILD" -c '
  : > masse.tsv
  for f in original/*.jpg original/*.jpeg original/*.png original/*.webp; do
    [ -e "$f" ] || continue
    s=$(basename "${f%.*}")
    for w in 480 960 1600; do magick "$f" -auto-orient -strip -resize "${w}x>" -quality 78 "$s-$w.webp"; done
    printf "%s %s\n" "$(basename "$f")" "$(magick identify -format "%w %h" "$f[0]")" >> masse.tsv
  done'
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/app" -w /app node:24-alpine node tools/varianten.js
