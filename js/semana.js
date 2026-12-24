// Fase 7B: «Tu semana» y la fecha estimada de tu próximo nivel. Solo cuentas; la pantalla es pantallas/semana.js.
import { db } from './store.js';
import { hoyLocal } from './util.js';
import { cumplida } from './racha.js';
import { sumarDias } from './frases.js';
import { avancesEntre, prioridad, foco } from './alumno.js';
import { pruebas, nivelActual, comprobado } from './nivel.js';
import { textoFormas } from './formas.js';
import { oido } from './aprendizaje.js';

/** Horas de estudio orientativas hasta TERMINAR cada nivel, contando desde cero. */
export const HORAS = { A1: 100, A2: 200, B1: 400, B2: 600 };
const VENTANA = 28;
export const DIAS_MIN = 7;

const diaSemana = (f) => (new Date(`${f}T12:00:00`).getDay() + 6) % 7; // lunes = 0
const segundos = (f) => ((db().diario || {})[f] || {}).segundos || 0;
export const lunesDe = (f) => sumarDias(f, -diaSemana(f));

/** ¿Se enseña hoy en Inicio? Los lunes, si la semana pasada practicaste algo y aún no la abriste. */
export function tocaSemana(hoy = hoyLocal()) {
  if (diaSemana(hoy) !== 0 || pruebas().semanaVista === hoy) return false;
  return Array.from({ length: 7 }, (_, i) => segundos(sumarDias(hoy, i - 7))).some((s) => s >= 60);
}

/**
 * Cuándo terminarías el nivel que trabajas: { nivel, faltan (horas), ritmo (min al día), meses: [min, max], desde, hasta }.
 * Faltan = horas del nivel, menos las del nivel comprobado, menos lo practicado desde que lo comprobaste (o desde siempre).
 * El ritmo es tu media de los últimos 28 días, contando los días en blanco. Con menos de 7 días de práctica: { pocos: n }.
 */
export function estimacion(hoy = hoyLocal()) {
  const diario = db().diario || {};
  const dias = Object.keys(diario).filter((f) => f <= hoy && segundos(f) >= 60).sort();
  const nivel = nivelActual();
  const c = comprobado();
  if (c && HORAS[c.nivel] >= HORAS[nivel]) return { nivel, hecho: true };
  if (dias.length < DIAS_MIN) return { nivel, pocos: dias.length };
  const primero = dias[0] > sumarDias(hoy, 1 - VENTANA) ? dias[0] : sumarDias(hoy, 1 - VENTANA);
  const n = Math.round((new Date(`${hoy}T12:00:00`) - new Date(`${primero}T12:00:00`)) / 864e5) + 1;
  const suma = dias.filter((f) => f >= primero).reduce((t, f) => t + segundos(f), 0);
  const ritmo = suma / Math.max(DIAS_MIN, n) / 60;
  const practicadas = dias.filter((f) => !c || f > c.fecha).reduce((t, f) => t + segundos(f), 0) / 3600;
  const faltan = HORAS[nivel] - (c ? HORAS[c.nivel] : 0) - practicadas;
  if (faltan <= 0) return { nivel, faltan: 0, ritmo };
  if (ritmo < 1) return { nivel, faltan, ritmo, parado: true };
  const m = (faltan * 60) / ritmo / 30.4;
  const min = Math.max(1, Math.round(m * 0.8));
  const max = Math.max(min + 1, Math.round(m * 1.2));
  return { nivel, faltan, ritmo, centro: m, meses: [min, max], desde: sumarDias(hoy, Math.round(min * 30.4)), hasta: sumarDias(hoy, Math.round(max * 30.4)) };
}

/** La última semana completa, de lunes a domingo. */
export function resumenSemana(hoy = hoyLocal()) {
  const desde = sumarDias(lunesDe(hoy), -7);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(desde, i));
  const total = (l) => Math.round(l.reduce((t, f) => t + segundos(f), 0) / 60);
  return {
    desde,
    hasta: dias[6],
    dias: dias.map((f) => ({ f, min: Math.floor(segundos(f) / 60), ok: cumplida((db().diario || {})[f]) })),
    minutos: total(dias),
    antes: total(dias.map((f) => sumarDias(f, -7))),
    avances: avancesEntre(desde, dias[6]),
    oido: oido((db().escucha || []).filter((x) => x.fecha >= desde && x.fecha <= dias[6])), // null si no oíste ningún audio
    cuesta: prioridad(hoy).filter((x) => x.estado === 'cuesta').slice(0, 3),
    forma: textoFormas(),
    foco: foco(hoy),
    estimacion: estimacion(hoy),
  };
}
