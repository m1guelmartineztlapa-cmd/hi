# Los personajes de «hi»

Personajes propios, hechos por código en Blender 5.3. No hay arte copiado ni modelos descargados.

## Zuri: imágenes de cine en capas
Dentro del teléfono no hay 3D: Blender dibuja una vez a Zuri con pelo, tela y luz de estudio (Cycles) y la app mueve las capas.
Parte de una imagen de Miguel. **Esa imagen, el `.blend` y lo intermedio no están en este repositorio**: los scripts los buscan en la
carpeta que diga `HI_ZURI` (la nuestra es `plan/personaje-nuevo/`, y su `NOTAS-MODELO.md` cuenta el proceso entero).

Los scripts están en `zuri/`, en el orden en que se usan:
1. `base.py` (utilidades), `alinear.py` (cuadra las imágenes de partida), `cabeza.py` (forma de la cabeza), `piel.py` y `limpia_azul.py` (rayas y color).
2. `zuri.py` y `armar.py` (cara completa: ojos, boca, orejas, crin y pelo), `cuerpo.py` y `piernas.py` (chamarra, «H», parche, vaso, pantalón).
3. `escena.py` (cámara, luces y postura), `capas.py` (cada pieza por separado), `cafe.py` (la cafetería).
4. `medidas.py`: las imágenes con las que se mide el parecido.

- Todas las capas: `HI_ZURI=<carpeta> bash dev/personajes/zuri/capas.sh` (unos 20 minutos). Solo unas: añade `brazo`, `bocas`, `bocas:o`, `ojos`…
- Empaquetar para la app: `CHROMIUM=<módulo de Playwright> node dev/personajes/empacar.mjs <carpeta>/capas .`
  Escribe `modelos/zuri/*.webp`, `modelos/zuri.webp` y `js/zuri-capas.js`. Las anima `js/avatar-capas.js`.
- Después: `node dev/preparar.mjs <versión>`.

## Eva: 3D en vivo
`bash dev/personajes/hacer.sh eva` rehace `modelos/eva.glb` (`comun.py` + `eva.py`). La anima `js/avatar3d.js` con `vendor/three-zuri.min.js`
(three r187 reducido con esbuild desde `three-entrada.js`; licencia MIT en `vendor/three-LICENSE.txt`).
