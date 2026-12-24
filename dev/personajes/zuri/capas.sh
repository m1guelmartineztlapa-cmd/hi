#!/usr/bin/env bash
# Todas las capas de Zuri a tamaño final (≈20 min sin procesador gráfico). Uso: HI_ZURI=<carpeta con las imágenes de partida> bash dev/personajes/zuri/capas.sh [cuerpo orejas brazo bocas ojos]
cd "$(dirname "$0")" || exit 1
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; export ANCHO="${ANCHO:-1200}" MU="${MU:-40}" PELO=1; : "${HI_ZURI:?falta la carpeta con las imágenes de partida}"
b() { "$B" --background --factory-startup --python "$@" 2>&1 | grep -E "rror|line |FOTO|fin"; }
for q in ${*:-cuerpo orejas brazo bocas ojos}; do echo "== $q"; b capas.py -- "$q"; done
[ -z "$*" ] && MU=128 b cafe.py -- "$HI_ZURI/capas/fondo.png"
echo LISTO
