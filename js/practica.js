// Fase 2A: tiempo de práctica tipo «meta de lectura» de Libros.
// Cuenta segundos SOLO dentro de charla, reto (incluye «Dila tú») y repaso, SOLO con la página visible,
// y se pausa tras 120 s sin actividad (sin toques, sin micrófono abierto y sin la voz de la tutora sonando).
// Guarda por día en db().diario['AAAA-MM-DD'] = { segundos, meta } cada 10 s y al salir de la pantalla.
// Al cruzar la meta del día sale la celebración (una vez al día), esperando a que termine el turno en curso.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { metaMinutos } from './rutina.js';
import { estaHablando } from './voz.js';
import { contextoActual } from './grabadora.js';
import { escuchando } from './reconocimiento.js';

export const PAUSA_SIN_ACTIVIDAD_MS = 120000;
const TICK_MS = 1000;
const GUARDAR_CADA_S = 10;

let practica = null; // { tipo, ultimaActividad, ultimoTick, sinGuardar, reloj }
let ocupadoExtra = () => false; // la charla avisa si está esperando la respuesta (se registra desde app.js)
let alCelebrar = null; // función que pinta la celebración (celebracion.js)
let celebracionPendiente = false;
let libresSeguidos = 0;
let contados = 0; // segundos de práctica de verdad desde que se abrió la app

export const registrarOcupado = (fn) => (ocupadoExtra = fn);
export const registrarCelebracion = (fn) => (alCelebrar = fn);
let aMedias = () => false; // hay algo a medio contestar: la celebración espera, pero el tiempo sin tocar nada sigue sin contar
export const registrarAMedias = (fn) => (aMedias = fn);
let sinFiesta = false; // fase 8D: en esta práctica hubo un momento serio: la meta cuenta igual, pero sin confeti (taparía el botón de llamar)
export const quitarFiesta = () => (sinFiesta = true);
export const enPractica = () => (practica ? practica.tipo : null);

/** Registro del día (lo crea con la meta actual si no existe). */
export function diaDe(fecha = hoyLocal()) {
  const d = db();
  d.diario = d.diario || {};
  if (!d.diario[fecha]) d.diario[fecha] = { segundos: 0, meta: metaMinutos() };
  return d.diario[fecha];
}

export const segundosHoy = () => (db().diario && db().diario[hoyLocal()] ? db().diario[hoyLocal()].segundos : 0);
export const minutosHoy = () => Math.floor(segundosHoy() / 60);
/** Cronómetro de práctica real: la charla, la lección y el repaso restan dos lecturas para saber cuánto duraron de verdad. */
export const segundosContados = () => (tick(), contados);

/** ¿Hay micrófono abierto o la tutora está hablando? (cuenta como actividad y retrasa la celebración) */
export function hayTurnoEnCurso() {
  let r = false;
  try {
    r = estaHablando() || !!contextoActual() || escuchando() || ocupadoExtra();
  } catch {}
  return r;
}

const visible = () => document.visibilityState !== 'hidden';

function actividad() {
  if (practica) practica.ultimaActividad = Date.now();
}

function guardarYa() {
  if (!practica || !practica.sinGuardar) return;
  practica.sinGuardar = 0;
  guardar();
}

function tick() {
  if (!practica) return;
  const ahora = Date.now();
  // Si el navegador congeló la página (segundo plano), el hueco no cuenta: como mucho 2 s por tick.
  const delta = Math.min(2 * TICK_MS, Math.max(0, ahora - practica.ultimoTick));
  practica.ultimoTick = ahora;
  const turno = hayTurnoEnCurso();
  if (turno) practica.ultimaActividad = ahora;
  if (visible() && ahora - practica.ultimaActividad <= PAUSA_SIN_ACTIVIDAD_MS) {
    // Tope exacto: tras 120 s sin actividad no se suma ni un milisegundo más.
    const util = Math.min(delta, Math.max(0, practica.ultimaActividad + PAUSA_SIN_ACTIVIDAD_MS - (ahora - delta)));
    sumar(util / 1000);
  }
  revisarCelebracion(turno);
}

function sumar(seg) {
  if (seg <= 0) return;
  const dia = diaDe();
  const meta = dia.meta || metaMinutos();
  const antes = dia.segundos;
  practica.resto = (practica.resto || 0) + seg;
  const enteros = Math.floor(practica.resto);
  if (!enteros) return;
  practica.resto -= enteros;
  dia.segundos = antes + enteros;
  contados += enteros;
  practica.sinGuardar += enteros;
  if (antes < meta * 60 && dia.segundos >= meta * 60 && !dia.celebrado) celebracionPendiente = true;
  if (practica.sinGuardar >= GUARDAR_CADA_S) guardarYa();
}

/** Sale cuando no hay turno en curso (2 ticks seguidos libres: no corta entre dos frases de la tutora). */
function revisarCelebracion(turno) {
  if (!celebracionPendiente) return;
  libresSeguidos = turno || aMedias() ? 0 : libresSeguidos + 1;
  if (libresSeguidos < 2 || !visible()) return;
  lanzarCelebracion();
}

function lanzarCelebracion() {
  const dia = diaDe();
  if (dia.celebrado) return void (celebracionPendiente = false);
  celebracionPendiente = false;
  libresSeguidos = 0;
  dia.celebrado = true;
  guardar();
  if (alCelebrar && !sinFiesta) alCelebrar();
}

/** Arranca el contador al entrar en una práctica (charla, reto o repaso). */
export function empezar(tipo) {
  if (practica && practica.tipo === tipo) return;
  parar();
  sinFiesta = false;
  const ahora = Date.now();
  practica = { tipo, ultimaActividad: ahora, ultimoTick: ahora, sinGuardar: 0, resto: 0, reloj: setInterval(tick, TICK_MS) };
  diaDe();
}

/** Lo para al salir de la práctica y guarda lo que falte. */
export function parar() {
  if (!practica) return;
  tick();
  clearInterval(practica.reloj);
  practica.sinGuardar = practica.sinGuardar || 0;
  guardarYa();
  guardar();
  practica = null;
  // Si cruzaste la meta justo al salir, la celebración sale ahora (ya no hay turno en curso).
  if (celebracionPendiente) lanzarCelebracion();
}

// Toques y teclas = actividad (vuelve a contar al primer toque).
for (const ev of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(ev, actividad, { capture: true, passive: true });
// Al ocultar la página o cerrarla, se guarda ya (que no se pierda tiempo si se cierra la app).
document.addEventListener('visibilitychange', () => {
  if (!practica) return;
  if (visible()) {
    practica.ultimoTick = Date.now();
    practica.ultimaActividad = Date.now();
  } else {
    tick();
    guardarYa();
    guardar();
  }
});
window.addEventListener('pagehide', () => practica && (tick(), guardar()));

export { calcularRacha, calcularRecord, cumplida } from './racha.js';

// Solo para las pruebas automáticas.
window.__hiPractica = { estado: () => (practica ? { ...practica, reloj: undefined } : null), tick, hayTurnoEnCurso };
