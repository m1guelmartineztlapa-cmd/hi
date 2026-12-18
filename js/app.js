// Arranque y navegación (rutas con #). Cada pantalla es una función que devuelve su HTML.
import { h } from './util.js';
import { icono } from './iconos.js';
import { db, guardar } from './store.js';
import * as onb from './pantallas/onboarding.js';
import { inicio } from './pantallas/inicio.js';
import { hablar } from './pantallas/hablar.js';
import { charla, salirDeCharla, charlaOcupada } from './pantallas/charla.js';
import { resumen, nivelSubido } from './pantallas/resumen.js';
import { perfil } from './pantallas/perfil.js';
import { reto, salirDelReto, retoActual } from './pantallas/reto.js';
import { repaso, salirDelRepaso, repasoActual } from './pantallas/repaso.js';
import { progreso } from './pantallas/progreso.js';
import { lecciones } from './pantallas/lecciones.js';
import { leccion, salirDeLeccion, leccionActual } from './pantallas/leccion.js';
import { palabras } from './pantallas/palabras.js';
import * as practica from './practica.js';
import { mostrarCelebracion } from './celebracion.js';
import { aviso } from './util.js';

const RUTAS = {
  bienvenida: { pinta: onb.bienvenida },
  cuestionario: { pinta: (n) => onb.cuestionario(n) },
  plan: { pinta: onb.plan },
  clave: { pinta: onb.clave },
  inicio: { pinta: inicio, pestana: 'inicio', listo: true },
  hablar: { pinta: hablar, pestana: 'hablar', listo: true },
  charla: { pinta: (id) => charla(id), listo: true },
  resumen: { pinta: resumen, listo: true },
  nivel: { pinta: nivelSubido, listo: true },
  perfil: { pinta: perfil, pestana: 'perfil', listo: true },
  reto: { pinta: reto, listo: true }, // fase 1.7
  repaso: { pinta: repaso, listo: true }, // fase 1.8
  progreso: { pinta: progreso, pestana: 'progreso', listo: true }, // fase 2A
  lecciones: { pinta: lecciones, pestana: 'lecciones', listo: true }, // fase 3A
  leccion: { pinta: (p) => leccion(p), listo: true }, // fase 3A
  palabras: { pinta: palabras, pestana: 'progreso', listo: true }, // fase 3A: «Mis palabras»
};

export function ir(ruta) {
  if (location.hash === ruta) pintar();
  else location.hash = ruta;
}

const raiz = document.getElementById('app');
const pestanas = document.getElementById('pestanas');

function pintar() {
  const [, nombre = '', param] = location.hash.match(/^#\/([^/]*)\/?(.*)$/) || [];
  const perfil = db().perfil;
  let r = RUTAS[nombre];
  // Primer uso o cuestionario sin terminar → a la bienvenida.
  if (!r || (r.listo && !(perfil && perfil.listo))) {
    const destino = perfil && perfil.listo ? '#/inicio' : '#/bienvenida';
    if (location.hash !== destino) return void (location.hash = destino);
    r = RUTAS[destino.slice(2)];
  }
  if (nombre !== 'charla') salirDeCharla();
  if (nombre !== 'reto') salirDelReto();
  if (nombre !== 'repaso') salirDelRepaso();
  if (nombre !== 'leccion') salirDeLeccion();
  document.querySelector('.hoja-fondo')?.remove(); // una hoja abierta no sobrevive al cambio de pantalla
  // Fase 2A: el tiempo de práctica solo corre en charla, reto (con «Dila tú»), repaso y (3A) lecciones.
  if (PRACTICAS.includes(nombre)) practica.empezar(nombre);
  else practica.parar();
  const vista = r.pinta(param);
  if (!vista && nombre === 'leccion') practica.parar(); // la lección redirigió (bloqueada o no existe)
  if (!vista) return; // la pantalla redirigió
  vista.classList.add('entra');
  raiz.replaceChildren(vista);
  raiz.dataset.ruta = nombre;
  pestanas.hidden = !r.pestana;
  for (const b of pestanas.querySelectorAll('a')) b.classList.toggle('activa', b.dataset.pestana === r.pestana);
  window.scrollTo(0, 0);
}

pestanas.append(
  ...[
    ['inicio', 'Inicio'],
    ['lecciones', 'Lecciones'], // fase 3A
    ['hablar', 'Hablar'],
    ['progreso', 'Progreso'],
    ['perfil', 'Perfil'],
  ].map(([id, txt]) => h('a', { href: `#/${id}`, dataset: { pestana: id } }, icono(id, 'pestana-icono'), h('span', {}, txt)))
);

const PRACTICAS = ['charla', 'reto', 'repaso', 'leccion'];
practica.registrarOcupado(() => charlaOcupada() || !!(retoActual() && retoActual().grabando) || !!(repasoActual() && repasoActual().grabando) || !!(leccionActual() && (leccionActual().grabando || leccionActual().ocupado)));
practica.registrarCelebracion(() => {
  mostrarCelebracion();
  // Si estás en un menú, el anillo y la racha se repintan con lo nuevo.
  if (!PRACTICAS.includes(raiz.dataset.ruta)) pintar();
});

window.addEventListener('hashchange', pintar);
pintar();

// Fase 2A: aviso único si la racha bajó al pasar a «días con la meta cumplida».
if (db().avisoRacha !== undefined && db().perfil && db().perfil.listo) {
  const n = db().avisoRacha;
  delete db().avisoRacha;
  guardar();
  setTimeout(() => aviso(`Ahora la racha cuenta los días que cumples tu meta: llevas ${n}`, 7000), 600);
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
