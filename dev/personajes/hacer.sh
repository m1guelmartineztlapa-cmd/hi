#!/usr/bin/env bash
# Rehace los personajes: modelo en Blender → comprimido → modelos/<nombre>.glb.  Uso: bash dev/personajes/hacer.sh [eva] [zuri]
cd "$(dirname "$0")/../.." || exit 1
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; T="$(mktemp -d)"
uno() {
  "$B" --background --python "dev/personajes/$1.py" -- "$(cygpath -m "$T" 2>/dev/null || echo "$T")/$1.glb" 2>&1 | grep -E "Error|line [0-9]|OK"
  (cd "$T" && npx --yes @gltf-transform/cli@4.5 optimize "$1.glb" "$1-c.glb" --compress meshopt --flatten false --join false --instance false --palette false --simplify false --texture-compress webp >/dev/null 2>&1) && cp "$T/$1-c.glb" "modelos/$1.glb" && ls -l "modelos/$1.glb"
}
for p in "${@:-eva}"; do uno "$p" & done; wait; rm -rf "$T"
