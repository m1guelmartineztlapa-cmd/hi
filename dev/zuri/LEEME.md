# Zuri en 3D: cómo se rehace el modelo

Zuri es un personaje propio de «hi», hecho por código. No hay arte copiado ni modelos descargados.

1. Generar el modelo con Blender 5.3, sin abrir la ventana:
   `blender --background --python dev/zuri/zuri.py -- salida/zuri.glb`
2. Comprimirlo con `@gltf-transform/cli` 4.5:
   `gltf-transform optimize zuri.glb modelos/zuri.glb --compress meshopt --texture-compress webp --texture-size 1024 --flatten false --join false --instance false --palette false --simplify true --simplify-error 0.001`
   - El resultado pesa unos 340 KB. El límite es 1,5 MB.
   - No hay que «aplanar» ni «unir» piezas: la app las mueve por su nombre (Cabeza, CejaI, ParpadoD, Boca…).
3. Hacer la imagen fija `modelos/zuri.webp`, que se usa en móviles lentos y con «reducir movimiento»:
   `FONDO=no LADO=360 node plan/capturas-hi/fase-2c/visor.mjs fija <carpeta>`
4. Rehacer three.js (`vendor/three-zuri.min.js`) con esbuild, partiendo de `three-entrada.js`:
   - versión de three: r187;
   - lleva la cabecera de la licencia MIT;
   - la licencia completa está en `vendor/three-LICENSE.txt`.

Para cambiar el diseño basta con reemplazar `modelos/zuri.glb` y `modelos/zuri.webp`, conservando los nombres de las piezas y de las formas de la boca. El código de la app (`js/avatar3d.js`) no cambia.
