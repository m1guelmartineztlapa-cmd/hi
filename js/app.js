// Arranque y navegación (rutas con #). Cada pantalla es una función que devuelve su HTML.
import { h } from './util.js';
import { icono } from './iconos.js';
import { db } from './store.js';
import * as onb from './pantallas/onboarding.js';
import { inicio } from './pantallas/inicio.js';
import { hablar } from './pantallas/hablar.js';
import { charla, salirDeCharla } from './pantallas/charla.js';
import { resumen, nivelSubido } from './pantallas/resumen.js';
import { perfil } from './pantallas/perfil.js';
import { reto, salirDelReto } from './pantallas/reto.js';
import { repaso, salirDelRepaso } from './pantallas/repaso.js';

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
  const vista = r.pinta(param);
  if (!vista) return; // la pantalla redirigió
  raiz.replaceChildren(vista);
  raiz.dataset.ruta = nombre;
  pestanas.hidden = !r.pestana;
  for (const b of pestanas.querySelectorAll('a')) b.classList.toggle('activa', b.dataset.pestana === r.pestana);
  window.scrollTo(0, 0);
}

pestanas.append(
  ...[
    ['inicio', 'Inicio'],
    ['hablar', 'Hablar'],
    ['perfil', 'Perfil'],
  ].map(([id, txt]) => h('a', { href: `#/${id}`, dataset: { pestana: id } }, icono(id, 'pestana-icono'), h('span', {}, txt)))
);

window.addEventListener('hashchange', pintar);
pintar();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
