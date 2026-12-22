# Los personajes de «hi»

Personajes propios, hechos por código en Blender 5.3. No hay arte copiado ni modelos descargados.

## Zuri: imágenes de cine en capas
Dentro del teléfono no hay 3D: Blender dibuja una vez a Zuri con pelo, tela y luz de estudio (Cycles) y la app mueve las capas.

- `cine.py`: materiales, pelo, luces y cámara. `cabina.py`: el decorado. `zuri_cine.py`: Zuri.
- Una boca: `BOCA=risa MODO=capas LADO=800 MUESTRAS=40 blender --background --python dev/personajes/zuri_cine.py -- <carpeta>/risa.png`
  Bocas: media, poco, abierta, o, e, sonrisa, risa, duda. `BOCA=media` saca además cabeza, cuerpo, brazo, ojos y `capas.json`.
  Para ensayar en 2 minutos antes del render largo: `LADO=400 MUESTRAS=8 TEX=512`. Solo cabeza y unos ojos: `CUADROS=c11,c30,c100`.
  Opciones: `GAFAS=1` (apagadas: Miguel no quiere accesorios), `CAMX` y `GIRO` (hacia dónde mira), `LENTE` y `MIRA_Z` (encuadre; hay que repetir también el decorado).
- El decorado y el micrófono: `LADO=800 MUESTRAS=40 blender --background --python dev/personajes/cabina.py -- <carpeta>/fondo.png`
- Empaquetar para la app: `CHROMIUM=<módulo con chromium de Playwright> node dev/personajes/empacar.mjs <carpeta>`
  Escribe `modelos/zuri/*.webp`, `modelos/zuri.webp` y `js/zuri-capas.js`. Las anima `js/avatar-capas.js`.
- Sin procesador gráfico, todo el render tarda unos 25 minutos. Después: subir `VERSION` en `sw.js`.

## Eva: 3D en vivo
`bash dev/personajes/hacer.sh eva` rehace `modelos/eva.glb` (`comun.py` + `eva.py`). La anima `js/avatar3d.js` con `vendor/three-zuri.min.js`
(three r187 reducido con esbuild desde `three-entrada.js`; licencia MIT en `vendor/three-LICENSE.txt`).
