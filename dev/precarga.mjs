// Fase 3B: escribe en index.html un <link rel="modulepreload"> por cada módulo que app.js importa al arrancar
// (importaciones fijas, siguiendo la cadena entera). Así el navegador los pide todos a la vez en vez de en tandas.
// Uso: node dev/precarga.mjs        (después de añadir o quitar un import)
//      node dev/precarga.mjs --comprobar   (sale con error si index.html no está al día; lo usan las pruebas)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const IMPORT = /(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|(?:^|\n)\s*import\s*['"](\.[^'"]+)['"]/g;

export function modulosDeArranque(entrada = 'js/app.js') {
  const vistos = new Set();
  const pila = [entrada];
  while (pila.length) {
    const rel = pila.pop();
    if (vistos.has(rel)) continue;
    vistos.add(rel);
    const codigo = readFileSync(join(RAIZ, rel), 'utf8');
    for (const m of codigo.matchAll(IMPORT)) {
      const dest = normalize(join(dirname(rel), m[1] || m[2])).replace(/\\/g, '/');
      if (dest.endsWith('.js')) pila.push(dest);
    }
  }
  vistos.delete(entrada);
  return [...vistos].sort();
}

const INI = '<!-- precarga:inicio (node dev/precarga.mjs) -->';
const FIN = '<!-- precarga:fin -->';

export function bloque() {
  return [INI, ...modulosDeArranque().map((m) => `    <link rel="modulepreload" href="${m}" />`), `    ${FIN}`].join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const ruta = join(RAIZ, 'index.html');
  const html = readFileSync(ruta, 'utf8');
  const a = html.indexOf(INI);
  const b = html.indexOf(FIN);
  if (a < 0 || b < 0) throw new Error('index.html no tiene las marcas de precarga');
  const nuevo = html.slice(0, a) + bloque() + html.slice(b + FIN.length);
  if (process.argv.includes('--comprobar')) {
    if (nuevo !== html) { console.error('index.html no está al día: ejecuta node dev/precarga.mjs'); process.exit(1); }
    console.log(`precarga al día (${modulosDeArranque().length} módulos)`);
  } else {
    writeFileSync(ruta, nuevo);
    console.log(`index.html: ${modulosDeArranque().length} módulos precargados`);
  }
}
