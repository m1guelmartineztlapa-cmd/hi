// Arranque y navegación (rutas con #). Cada pantalla es una función que devuelve su HTML.
import { h } from './util.js';
import { icono } from './iconos.js';
import { db, guardar, leerNube, modoDemo } from './store.js';
import * as onb from './pantallas/onboarding.js';
import { inicio } from './pantallas/inicio.js';
import { hablar } from './pantallas/hablar.js';
import { charla, salirDeCharla, charlaOcupada } from './pantallas/charla.js';
import { resumen } from './pantallas/resumen.js';
import { perfil } from './pantallas/perfil.js';
import { repaso, salirDelRepaso } from './pantallas/repaso.js';
import { progreso } from './pantallas/progreso.js';
import { lecciones } from './pantallas/lecciones.js';
import { palabras } from './pantallas/palabras.js';
import { silencio, salirDelSilencio, silencioAMedias } from './pantallas/silencio.js';
import * as practica from './practica.js';
import * as micro from './microfono.js';
import * as voz from './voz.js';
import { mostrarCelebracion } from './celebracion.js';
import * as actualizacion from './actualizar.js';
import { copiaInterna } from './respaldo.js';
import { aviso, hoyLocal } from './util.js';
import { listas, hayNiveles, porMejorar, faltaTanda } from './tuyas.js';
import { alMostrar, moverPastilla, pantallaEncendida } from './movimiento.js';
import './hojas.js'; // fase 3B: cerrar las hojas deslizando hacia abajo

/** Pantallas que solo se descargan al abrirlas (las pruebas llevan su banco de preguntas). */
export const alAbrir = (cargar, pinta) => (param) => {
  const caja = h('section', { class: 'pantalla' });
  cargar().then(
    (m) => {
      const v = caja.isConnected && pinta(m, param);
      if (v) caja.replaceWith(v); // sin vista: la pantalla te mandó a otra
    },
    () => caja.replaceChildren(h('h1', { class: 'titulo-grande' }, 'No se pudo abrir'), h('p', { class: 'suave' }, 'Falta descargar esta pantalla. Revisa tu internet y vuelve a entrar.'), h('button', { type: 'button', class: 'btn btn-principal btn-ancho', onclick: () => ir('#/inicio') }, 'Volver al inicio'))
  );
  return caja;
};
let salirDelOral = () => {}; // el micrófono y la voz de la ubicación y del examen
let salirDeEscucha = () => {};
let salirDelReto = () => {};
let salirDeLeccion = () => {};
let leccionActual = () => null;

const RUTAS = {
  bienvenida: { pinta: onb.bienvenida },
  cuestionario: { pinta: (n) => onb.cuestionario(n) },
  plan: { pinta: onb.plan },
  clave: { pinta: onb.clave },
  inicio: { pinta: inicio, pestana: 'inicio', listo: true },
  hablar: { pinta: (cat) => hablar(cat), pestana: 'hablar', listo: true },
  charla: { pinta: (id) => charla(id), listo: true },
  resumen: { pinta: resumen, listo: true },
  ubicacion: { pinta: alAbrir(() => import('./pantallas/ubicacion.js'), (m) => ((salirDelOral = m.salirDelOral), m.ubicacion())), listo: true }, // fase 7B
  examen: { pinta: alAbrir(() => import('./pantallas/examen.js'), (m) => ((salirDelOral = m.salirDelOral), m.examen())), listo: true },
  prueba: { pinta: alAbrir(() => import('./pantallas/prueba-palabras.js').then((m) => m.estilos.then(() => m)), (m) => m.pruebaPalabras()), listo: true }, // fase 9B: #/palabras/prueba
  calculo: { pinta: alAbrir(() => import('./pantallas/calculo.js').then((m) => m.estilos.then(() => m)), (m) => m.calculo()), pestana: 'progreso', listo: true }, // fase 9B: «Cómo se calcula»
  semana: { pinta: alAbrir(() => import('./pantallas/semana.js'), (m) => m.semana()), pestana: 'progreso', listo: true }, // fase 7B: los lunes
  silencio: { pinta: (tema) => silencio(tema), listo: true }, // práctica sin hablar
  escucha: { pinta: alAbrir(() => import('./pantallas/escucha.js').then((m) => m.estilos.then(() => m)), (m) => ((salirDeEscucha = m.salirDeEscucha), m.escucha())), listo: true }, // fase 8C
  perfil: { pinta: (sub) => perfil(sub), pestana: 'perfil', listo: true },
  reto: { pinta: alAbrir(() => import('./pantallas/reto.js'), (m) => ((salirDelReto = m.salirDelReto), m.reto())), listo: true }, // fase 1.7; 8C: se carga al abrirlo
  repaso: { pinta: repaso, listo: true }, // fase 1.8
  progreso: { pinta: (sub) => progreso(sub), pestana: 'progreso', listo: true }, // fase 2A
  lecciones: { pinta: lecciones, pestana: 'lecciones', listo: true }, // fase 3A
  leccion: { pinta: alAbrir(() => import('./pantallas/leccion.js'), (m, p) => (({ salirDeLeccion, leccionActual } = m), m.leccion(p))), listo: true }, // fase 3A; 9A: se carga al abrirla
  palabras: { pinta: palabras, pestana: 'progreso', listo: true }, // fase 3A: «Mis palabras»
};

/** reemplazar: «atrás» no vuelve a la pantalla que dejas (así, volver desde el resumen no abre otra charla). */
export function ir(ruta, { reemplazar = false } = {}) {
  if (reemplazar && location.hash !== ruta) history.replaceState(null, '', ruta);
  if (location.hash === ruta) pintar();
  else location.hash = ruta;
}

const raiz = document.getElementById('app');
const pestanas = document.getElementById('pestanas');

function pintar() {
  const [, nombre = '', param] = location.hash.replace('palabras/prueba', 'prueba').match(/^#\/([^/]*)\/?(.*)$/) || [];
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
  if (nombre !== 'silencio') salirDelSilencio();
  if (nombre !== 'examen' && nombre !== 'ubicacion') salirDelOral();
  if (nombre !== 'escucha') salirDeEscucha();
  if (nombre !== 'silencio' && nombre !== 'charla') voz.enmudecer(false); // fuera de la práctica callada, la voz vuelve
  document.querySelector('.hoja-fondo')?.remove(); // una hoja abierta no sobrevive al cambio de pantalla
  // Fase 2A: el tiempo de práctica solo corre en charla, reto (con «Dila tú»), repaso y (3A) lecciones.
  if (PRACTICAS.includes(raiz.dataset.ruta) && !PRACTICAS.includes(nombre)) setTimeout(conNube, 4000, 'trasPractica');
  if (/^(?:inicio|lecciones|resumen)$/.test(nombre) || (PRACTICAS.includes(raiz.dataset.ruta) && !PRACTICAS.includes(nombre))) setTimeout(conTaller, 5000);
  pantallaEncendida(PRACTICAS.includes(nombre)); // que el iPhone no se apague a media charla
  if (PRACTICAS.includes(nombre)) practica.empezar(nombre);
  else practica.parar();
  const vista = r.pinta(param);
  if (!vista) return; // la pantalla redirigió
  // Fase 3B: como las pestañas de iOS, cambiar de pestaña es instantáneo (sin animación) y cada pestaña vuelve a
  // donde la dejaste; repintar la misma pantalla no te sube arriba. Lo demás (entrar a una charla, lección…) entra
  // con su animación y empieza arriba.
  const anterior = raiz.dataset.ruta;
  const subAntes = raiz.dataset.sub || '';
  const sub = param || '';
  if (anterior && RUTAS[anterior] && RUTAS[anterior].pestana === anterior && !subAntes) scrollPestana[anterior] = window.scrollY;
  const dentro = anterior === nombre && r.pestana === nombre && sub !== subAntes; // de la pestaña a una subpantalla, o de vuelta
  const mismaPantalla = anterior === nombre && !dentro;
  const entrePestanas = !dentro && r.pestana === nombre && !!anterior && !!RUTAS[anterior] && RUTAS[anterior].pestana === anterior;
  const y = mismaPantalla ? window.scrollY : (entrePestanas || dentro) && !sub ? scrollPestana[nombre] || 0 : 0;
  const cambiar = () => {
    raiz.replaceChildren(vista);
    raiz.dataset.ruta = nombre;
    raiz.dataset.sub = sub;
    window.hiTema.barra();
    pestanas.hidden = !r.pestana;
    marcarPestana(r.pestana);
    window.scrollTo(0, y);
    alMostrar(vista, nombre, { misma: mismaPantalla });
  };
  // Entrar a algo (charla, lección, reto, repaso…) llega desde la derecha y volver a una pestaña llega desde la
  // izquierda, con resorte sin rebote, como en iOS. Solo CSS: con View Transitions, WebKit se cerraba de golpe al volver
  // (probado el 18-dic en WebKit de Playwright), y eso en el iPhone sería peor que no animar.
  const sentido = dentro ? (sub ? 'empuja' : 'regresa') : mismaPantalla || entrePestanas || !anterior ? null : r.pestana ? (RUTAS[anterior] && RUTAS[anterior].pestana ? null : 'regresa') : 'empuja';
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

const PRACTICAS = ['charla', 'reto', 'repaso', 'leccion', 'silencio', 'escucha', 'ubicacion', 'examen', 'prueba'];
practica.registrarOcupado(() => charlaOcupada() || micro.estado() !== 'libre' || !!(leccionActual() && leccionActual().ocupado));
practica.registrarAMedias(silencioAMedias);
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

// Se actualiza sola, pero solo en una de las cinco pestañas, sin hojas abiertas y sin estar escribiendo.
actualizacion.vigilar(() => {
  const enPestana = !!(RUTAS[raiz.dataset.ruta] || {}).pestana && !PRACTICAS.includes(raiz.dataset.ruta);
  return enPestana && !document.querySelector('.hoja-fondo, .celebra-fondo') && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
});

// La lección es lo que más se abre: se trae sin prisa, para que entre al momento también si luego te quedas sin internet.
setTimeout(() => navigator.onLine !== false && import('./pantallas/leccion.js').catch(() => {}), 2000);

// Copia interna de tus datos, una al día y sin estorbar al arranque.
setTimeout(copiaInterna, 4000);

// Fase 8A: respaldo automático. nube.js solo se descarga si lo encendiste.
function conNube(que) {
  if ((leerNube() || {}).activo) import('./nube.js').then((m) => m[que](PRACTICAS.includes(raiz.dataset.ruta))).catch(() => {});
}
// Fase 9A: mientras no practicas, se dejan listas las siguientes lecciones y se piden los ejercicios de hoy sobre tus fallos (una tanda al
// día). Lo que ya está no carga nada.
async function conTaller() {
  const libre = () => !PRACTICAS.includes(raiz.dataset.ruta);
  const van = listas(hoyLocal());
  const pide = !modoDemo() && navigator.onLine !== false;
  try {
    if (libre() && hayNiveles() && (van.length < 2 || (pide && van.some(porMejorar)))) await (await import('./taller.js')).preparar();
    if (libre() && pide && faltaTanda(hoyLocal())) await (await import('./generador.js')).tanda();
  } catch { /* sin internet y sin lo guardado: la próxima vez */ }
}
setTimeout(conNube, 3000, 'alAbrir');
document.addEventListener('visibilitychange', () => document.hidden || conNube('alAbrir'));

// Fase 7D: fuera del repaso los errores que marcaron mal las reglas de antes (también los de un respaldo viejo). Si no hay, no carga nada.
if ((db().errores || []).some((e) => /^(En inglés «.+» se «es»|«People» es plural)/.test((e && e.por_que) || '')))
  setTimeout(() => import('./correcciones.js').then((m) => m.quitarFalsos(db()) && guardar()).catch(() => {}), 1500);
window.addEventListener('hi-sin-espacio', () => aviso('El teléfono no deja guardar más. Exporta un respaldo en Perfil para no perder nada.', 8000));

// Pide al navegador que no borre los datos guardados cuando le falte espacio.
if (db().perfil && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
