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
import { alMostrar, moverPastilla, pantallaEncendida } from './movimiento.js';
import './hojas.js'; // fase 3B: cerrar las hojas deslizando hacia abajo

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
  pantallaEncendida(PRACTICAS.includes(nombre)); // que el iPhone no se apague a media charla
  if (PRACTICAS.includes(nombre)) practica.empezar(nombre);
  else practica.parar();
  const vista = r.pinta(param);
  if (!vista && nombre === 'leccion') practica.parar(); // la lección redirigió (bloqueada o no existe)
  if (!vista) return; // la pantalla redirigió
  // Fase 3B: como las pestañas de iOS, cambiar de pestaña es instantáneo (sin animación) y cada pestaña vuelve a
  // donde la dejaste; repintar la misma pantalla no te sube arriba. Lo demás (entrar a una charla, lección…) entra
  // con su animación y empieza arriba.
  const anterior = raiz.dataset.ruta;
  if (anterior && RUTAS[anterior] && RUTAS[anterior].pestana === anterior) scrollPestana[anterior] = window.scrollY;
  const mismaPantalla = anterior === nombre;
  const entrePestanas = r.pestana === nombre && !!anterior && !!RUTAS[anterior] && RUTAS[anterior].pestana === anterior;
  const y = mismaPantalla ? window.scrollY : entrePestanas ? scrollPestana[nombre] || 0 : 0;
  const cambiar = () => {
    raiz.replaceChildren(vista);
    raiz.dataset.ruta = nombre;
    window.hiTema.barra();
    pestanas.hidden = !r.pestana;
    marcarPestana(r.pestana);
    window.scrollTo(0, y);
    alMostrar(vista, nombre, { misma: mismaPantalla });
  };
  // Entrar a algo (charla, lección, reto, repaso…) llega desde la derecha y volver a una pestaña llega desde la
  // izquierda, con resorte sin rebote, como en iOS. Solo CSS: con View Transitions, WebKit se cerraba de golpe al volver
  // (probado el 18-dic en WebKit de Playwright), y eso en el iPhone sería peor que no animar.
  const sentido = mismaPantalla || entrePestanas || !anterior ? null : r.pestana ? (RUTAS[anterior] && RUTAS[anterior].pestana ? null : 'regresa') : 'empuja';
  if (sentido) {
    vista.classList.add(sentido);
    const quitar = (e) => e.target === vista && (vista.classList.remove(sentido), vista.removeEventListener('animationend', quitar));
    vista.addEventListener('animationend', quitar);
    return cambiar();
  }
  if (!mismaPantalla && !entrePestanas) vista.classList.add('entra');
  cambiar();
}

const scrollPestana = {};
const marcarPestana = (id) => {
  moverPastilla(pestanas, id);
  for (const b of pestanas.querySelectorAll('a')) {
    b.classList.toggle('activa', b.dataset.pestana === id);
    if (b.dataset.pestana === id) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
};
// Fase 3B: la pestaña se marca en cuanto la tocas (respuesta en el mismo cuadro); si el dedo se va, vuelve a la de antes.
pestanas.addEventListener('pointerdown', (e) => {
  const a = e.target.closest('a[data-pestana]');
  if (a && e.isPrimary) marcarPestana(a.dataset.pestana);
});
const marcarLaDeAhora = () => marcarPestana((RUTAS[raiz.dataset.ruta] || {}).pestana);
pestanas.addEventListener('pointercancel', marcarLaDeAhora);
pestanas.addEventListener('pointerup', () => setTimeout(marcarLaDeAhora, 1500));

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
  // La app se actualiza sola al abrirla o al volver a ella. Nunca a media práctica, ni con una hoja abierta o escribiendo:
  // en ese caso espera a que estés en una de las cinco pestañas.
  let lista = false;
  let mirado = Date.now();
  const enPestana = () => !!(RUTAS[raiz.dataset.ruta] || {}).pestana && !PRACTICAS.includes(raiz.dataset.ruta);
  const ocupada = () => document.querySelector('.hoja-fondo, .celebra-fondo') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  const actualizar = () => {
    if (!lista || !enPestana() || ocupada()) return;
    lista = false;
    sessionStorage.setItem('hi.actualizada', '1');
    location.reload();
  };
  window.addEventListener('hashchange', () => setTimeout(actualizar, 600));
  if (sessionStorage.getItem('hi.actualizada')) {
    sessionStorage.removeItem('hi.actualizada');
    setTimeout(() => aviso('hi se actualizó. Ya tienes lo último.', 3500), 500);
  }
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      // El iPhone suele conservar la app abierta de fondo: al volver, se pregunta si hay algo nuevo (como mucho cada 30 min).
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        actualizar();
        if (Date.now() - mirado > 30 * 60e3) (mirado = Date.now()), reg.update().catch(() => {});
      });
      reg.addEventListener('updatefound', () => {
        const nuevo = reg.installing;
        if (!nuevo || !navigator.serviceWorker.controller) return;
        nuevo.addEventListener('statechange', () => {
          if (nuevo.state !== 'activated') return;
          lista = true;
          actualizar();
        });
      });
    })
    .catch(() => {});
}

// Pide al navegador que no borre los datos guardados cuando le falte espacio.
if (db().perfil && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
