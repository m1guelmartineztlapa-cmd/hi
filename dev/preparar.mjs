// Deja lista una versión para publicar, sin pasos a mano que se puedan olvidar:
//   node dev/preparar.mjs 3.5.0       pone la versión en sw.js y js/version.js, rehace la lista de archivos que se guardan
//                                     en el teléfono y la precarga de index.html, y lo comprueba todo.
//   node dev/preparar.mjs --comprobar  solo comprueba (lo usan las pruebas); sale con error si algo no cuadra.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { modulosDeArranque, bloque } from './precarga.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const leer = (f) => readFileSync(join(RAIZ, f), 'utf8');
const INI = '  // lista:inicio (node dev/preparar.mjs)';
const FIN = '  // lista:fin';

/** Todo lo que la app necesita sin conexión: lo que carga al arrancar, los estilos y las imágenes de Zuri. */
export function lista() {
  const css = [...leer('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  const zuri = readdirSync(join(RAIZ, 'modelos/zuri')).filter((f) => f.endsWith('.webp')).map((f) => `modelos/zuri/${f}`);
  // Fase 7C: las palabras se cargan al usarlas, pero también se guardan para tenerlas sin internet. 9C: el resto de la lista y las extras.
  const contenido = ['js/correcciones.js', 'js/palabras-motor.js', 'js/palabras-ngsl.js', 'js/palabras-ngsl-2.js', 'js/palabras-diario.js', 'js/lecturas-a1a2.js', 'js/ejercicios.js', 'js/ejercicios-a1.js', 'js/ejercicios-a2.js', 'js/dialogos-a1.js', 'js/dialogos-a2.js', 'js/generador.js', 'js/audios.js', 'css/escucha.css', 'js/sobre-ti.js', 'css/taller.css', 'css/nivel.css', 'js/hablado.js'];
  // Las pruebas de nivel se cargan solo al abrirlas, pero se guardan en el teléfono: funcionan sin internet.
  const sueltos = ['js/pantallas/prueba.js', 'js/pantallas/ubicacion.js', 'js/pantallas/examen.js', 'js/pantallas/prueba-palabras.js', 'js/pantallas/calculo.js', 'js/pantallas/semana.js', 'js/pantallas/nube.js', 'js/pantallas/escucha.js', 'js/pantallas/reto.js', 'js/pantallas/leccion.js', 'js/pantallas/leccion-tuya.js', 'js/pantallas/conversacion.js'].flatMap((f) => [f, ...modulosDeArranque(f)]);
  const modulos = [...new Set([...modulosDeArranque(), ...sueltos, ...contenido])].filter((f) => f !== 'js/app.js').sort();
  return ['./', 'index.html', 'manifest.webmanifest', 'js/tema.js', 'js/app.js', ...modulos, ...css, 'modelos/zuri.webp', 'modelos/eva.webp', ...zuri, 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
}
const pintar = () => [INI, ...lista().map((f) => `  '${f}',`), FIN].join('\n');
const tramo = (t) => t.slice(t.indexOf(INI), t.indexOf(FIN) + FIN.length);

const arg = process.argv[2];
if (process.argv[1] && process.argv[1].endsWith('preparar.mjs')) {
  if (arg && arg !== '--comprobar') {
    if (!/^\d+\.\d+\.\d+$/.test(arg)) throw new Error('Uso: node dev/preparar.mjs 3.5.0');
    writeFileSync(join(RAIZ, 'js/version.js'), leer('js/version.js').replace(/VERSION = '[^']+'/, `VERSION = '${arg}'`));
    const sw = leer('sw.js');
    writeFileSync(join(RAIZ, 'sw.js'), sw.replace(/const VERSION = '[^']+'/, `const VERSION = 'hi-v${arg.replaceAll('.', '-')}'`).replace(tramo(sw), () => pintar()));
    execFileSync(process.execPath, [join(RAIZ, 'dev/precarga.mjs')], { stdio: 'inherit' });
  }
  const mal = [];
  const v = leer('js/version.js').match(/VERSION = '([^']+)'/)[1];
  const enSw = leer('sw.js').match(/const VERSION = '([^']+)'/)[1];
  if (enSw !== `hi-v${v.replaceAll('.', '-')}`) mal.push(`sw.js dice ${enSw} y js/version.js dice ${v}`);
  if (tramo(leer('sw.js')) !== pintar()) mal.push('la lista de sw.js no está al día');
  if (!leer('index.html').includes(bloque())) mal.push('la precarga de index.html no está al día');
  for (const f of lista()) if (f !== './' && !existsSync(join(RAIZ, f))) mal.push(`falta el archivo ${f}`);
  if (mal.length) {
    console.log(`❌ ${mal.join('\n❌ ')}`);
    process.exitCode = 1;
  } else console.log(`✅ versión ${v}: ${lista().length} archivos guardados en el teléfono, todo cuadra`);
}
