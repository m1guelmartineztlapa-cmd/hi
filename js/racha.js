// Fase 2A: racha y récord = días seguidos con la meta diaria cumplida (cada día con su propia meta guardada).
// Funciones puras (sin pantalla ni almacenamiento) para poder probarlas solas.
import { hoyLocal } from './util.js';

export const META_MIGRACION = 20; // meta con la que se rellenan los días anteriores a la 2A

/** Suma n días a una fecha AAAA-MM-DD (con mediodía local: sin saltos por cambio de horario). */
export function sumarDias(fecha, n) {
  const d = new Date(`${fecha}T12:00:00`);
  d.setDate(d.getDate() + n);
  return hoyLocal(d);
}

/** ¿Ese día cumplió su propia meta guardada? */
export const cumplida = (reg) => !!reg && (reg.segundos || 0) >= (reg.meta || META_MIGRACION) * 60;

/** Días seguidos con la meta cumplida hasta hoy. Hoy sin cumplir no rompe la racha (aún no acaba el día). */
export function calcularRacha(diario = {}, hoy = hoyLocal()) {
  let f = cumplida(diario[hoy]) ? hoy : sumarDias(hoy, -1);
  let n = 0;
  while (cumplida(diario[f])) {
    n++;
    f = sumarDias(f, -1);
  }
  return n;
}

/** La racha más larga de la historia (opcional: sin contar un día, p. ej. hoy). */
export function calcularRecord(diario = {}, { sin } = {}) {
  const dias = Object.keys(diario).filter((f) => f !== sin && cumplida(diario[f])).sort();
  let mejor = 0;
  let actual = 0;
  let previo = null;
  for (const f of dias) {
    actual = previo && sumarDias(previo, 1) === f ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    previo = f;
  }
  return mejor;
}

/** diario a partir de las sesiones guardadas (suma de segundos por fecha, meta 20). Para la migración. */
export function diarioDesdeSesiones(sesiones = [], meta = META_MIGRACION) {
  const diario = {};
  for (const s of sesiones) {
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(String(s.fecha))) continue;
    const reg = (diario[s.fecha] = diario[s.fecha] || { segundos: 0, meta });
    reg.segundos += Math.max(0, Math.round(Number(s.segundos) || 0));
  }
  // Los días pasados no se celebran al actualizar (ni hoy, si ya estaba cumplido con lo de antes).
  for (const reg of Object.values(diario)) if (cumplida(reg)) reg.celebrado = true;
  return diario;
}

/** Racha vieja (fase 1.x: 1 minuto al día) tal como se veía en pantalla. */
export function rachaVieja(racha, hoy = hoyLocal()) {
  if (!racha || !racha.ultimoDia) return 0;
  return racha.ultimoDia === hoy || racha.ultimoDia === sumarDias(hoy, -1) ? racha.dias || 0 : 0;
}

/** Días del año (365 o 366). */
export const diasDelAnio = (anio) => (new Date(anio, 1, 29).getDate() === 29 ? 366 : 365);

/** Día n.º (1..366) de una fecha dentro de su año. */
export function numeroDeDia(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(a, 0, 1)) / 864e5) + 1;
}

/** «El año va por el X %»: días transcurridos (hasta hoy incluido) / días del año, redondeado. */
export function porcentajeAnio(anio, hoy = hoyLocal()) {
  const total = diasDelAnio(anio);
  const a = Number(hoy.slice(0, 4));
  if (anio < a) return 100;
  if (anio > a) return 0;
  return Math.round((numeroDeDia(hoy) / total) * 100);
}
