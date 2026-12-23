// La app se pone al día sola: pregunta si hay versión nueva al abrirse, al volver a ella y al cambiar de pantalla (como
// mucho cada 10 min) y se recarga sin avisar cuando estás en una pestaña. Nunca a media práctica ni con una hoja abierta.
// Perfil tiene además «Buscar actualizaciones», que hace lo mismo al momento y dice qué encontró.
import { VERSION, llave } from './version.js';
import { aviso } from './util.js';
import * as diag from './diag.js';

const CADA_MS = 10 * 60e3;
let sePuede = () => true; // lo decide app.js: estás en una pestaña y sin nada abierto
let lista = false; // la versión nueva ya está guardada en el teléfono: falta recargar
let mirado = 0;
let registro = null;

/** Nombre de la versión guardada en el teléfono (el cajón del service worker), o null si no se puede saber. */
async function guardada() {
  try {
    return (await caches.keys()).find((k) => k.startsWith('hi-v') && k !== 'hi-voz-fija') || null;
  } catch {
    return null;
  }
}

function recargar(cual) {
  // Si tras recargar siguiera sin coincidir, no se insiste con la misma: nunca un bucle de recargas.
  if (cual && sessionStorage.getItem('hi.intentada') === cual) return false;
  if (cual) sessionStorage.setItem('hi.intentada', cual);
  sessionStorage.setItem('hi.actualizada', '1');
  location.reload();
  return true;
}

export async function aplicar() {
  if (!lista || !sePuede()) return;
  lista = false;
  recargar(await guardada());
}

/** ¿La versión guardada es otra que la que está en pantalla? (se actualizó mientras la app arrancaba o estaba de fondo) */
async function comparar() {
  const g = await guardada();
  if (g && g !== llave(VERSION) && navigator.serviceWorker.controller) lista = true;
  return lista;
}

export function preguntar(ya = false) {
  if (!registro || (!ya && Date.now() - mirado < CADA_MS)) return;
  mirado = Date.now();
  registro.update().catch(() => {});
}

/** Botón de Perfil. Devuelve 'al-dia', 'nueva' (y la app se recarga sola), 'sin-red' o 'no-disponible'. */
export async function buscar() {
  if (navigator.onLine === false) return 'sin-red';
  if (!registro) return 'no-disponible';
  try {
    await registro.update();
  } catch {
    return 'no-disponible';
  }
  const nuevo = registro.installing || registro.waiting;
  if (nuevo && nuevo.state !== 'activated')
    await new Promise((ok) => {
      const fin = setTimeout(ok, 60000);
      nuevo.addEventListener('statechange', () => /activated|redundant/.test(nuevo.state) && (clearTimeout(fin), ok()));
    });
  if (!nuevo && !(await comparar())) return 'al-dia';
  lista = false;
  sessionStorage.removeItem('hi.intentada'); // lo pediste tú: se recarga aunque ya se hubiera intentado
  recargar(await guardada());
  return 'nueva';
}

export function vigilar(puede) {
  sePuede = puede;
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;
  if (sessionStorage.getItem('hi.actualizada')) {
    sessionStorage.removeItem('hi.actualizada');
    setTimeout(() => aviso(`hi se actualizó a la versión ${VERSION}.`, 3500), 500);
  }
  // Cuando la versión nueva toma el control, ya está entera en el teléfono. La primera instalación no cuenta.
  const yaHabia = !!navigator.serviceWorker.controller;
  let primera = !yaHabia;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (primera) return void (primera = false);
    lista = true;
    aplicar();
  });
  window.addEventListener('hashchange', () => setTimeout(() => (aplicar(), preguntar()), 600));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    comparar().then(aplicar);
    preguntar();
  });
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      registro = reg;
      mirado = Date.now(); // registrar ya pregunta
      return comparar().then(aplicar);
    })
    .catch((e) => diag.registrar('actualización: no se pudo registrar', { error: e }));
}
