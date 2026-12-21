#!/usr/bin/env bash
# Renders assets/icon.svg into the PNG sizes the manifest lists. Needs rsvg-convert (librsvg).
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$root/public/icons"
for size in 16 32 48 128; do
  rsvg-convert -w "$size" -h "$size" "$root/assets/icon.svg" -o "$root/public/icons/icon-$size.png"
done
echo "Rendered public/icons/icon-{16,32,48,128}.png"
