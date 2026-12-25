// Fase 7B: tu nivel, comprobado con pruebas. Aquí está lo que se guarda, qué falta para abrir el examen y en qué estado va.
// Las preguntas y las notas están en pruebas.js, que solo se carga al abrir una prueba. Lo guardado:
// db().pruebas = {
//   comprobado: { nivel, fecha, como: 'ubicacion' | 'examen' } | null,   // el nivel más alto que has demostrado
//   vistas: { 'a1-01:h': fecha }, lecturas: [ids], escuchas: [ids], habladas: [ids],      // para no repetir preguntas
//   ubicacion: { fecha, nivel | null, total, bien, huecos: [ids] } | null, pospuesta: fecha | null,
//   examenes: [{ nivel, fecha, escrito, lectura, escucha (desde la 8C), hablado, total, aprobado, motivo, fallos: [ids] }],
//   curso: el examen a medias | null, aMedias: la ubicación a medias | null (con `confirma`: hecha por escrito, falta oír y hablar),
//   palabras: { hechas: [{ fecha, n (null: no valió), h, f, palabras }], faltan: [las que no conocías], curso, dos: 1 (ya hacen falta dos) },
//   abierto: el nivel cuyo examen ya estaba abierto al llegar una versión que pide más cosas (la 9B, la 9C): ese no se cierra
// }
// perfil.nivel es el nivel que estás trabajando: con A1 comprobado, trabajas A2. Nunca baja solo.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { mapa, apuntar, nivelNum } from './alumno.js';

export const DOMINADAS_PARA_ABRIR = 0.8;
export const USADAS_PARA_ABRIR = 0.6;
export const ESTABLES_PARA_ABRIR = 0.7;
export const DIAS_REPETIR = 3;
export const DIAS_HABLADO = 7;
export const DIAS_PALABRAS = 14;
/** Fase 9B: cuántas de las 2.809 palabras más usadas hay que reconocer. De Milton y Alexiou, llevado a esta lista (el de A1 es nuestro). */
export const PALABRAS = { A1: 650, A2: 1200, B1: 2000, B2: 2300 };
export const RUTA = ['A1', 'A2', 'B1', 'B2'];
export const masDias = (f, n) => { const [a, m, d] = f.split('-').map(Number); return hoyLocal(new Date(a, m - 1, d + n)); };
export const siguienteNivel = (n) => RUTA[RUTA.indexOf(n) + 1] || null;
/** El nivel que trabajas, de A1 a B2. */
export const nivelActual = () => RUTA[nivelNum() - 1];

export function pruebas() {
  const d = db();
  const p = (d.pruebas = d.pruebas && typeof d.pruebas === 'object' ? d.pruebas : {});
  for (const [k, v] of Object.entries({ comprobado: null, vistas: {}, lecturas: [], escuchas: [], habladas: [], ubicacion: null, pospuesta: null, examenes: [], curso: null, aMedias: null, semanaVista: null })) if (p[k] === undefined) p[k] = v;
  if (!p.palabras) {
    p.palabras = { hechas: [], faltan: [], curso: null };
    const { nivel, faltan } = requisitos();
    p.abierto = faltan.some((k) => k === 'dominadas' || k === 'usadas') ? null : nivel;
  }
  // Datos de la 4.3.0, que abría con una sola prueba de palabras: si ya estaba abierto, sigue abierto.
  if (p.palabras.hechas.length && !p.palabras.dos) {
    p.palabras.dos = 1;
    const { nivel, van, hacen } = requisitos();
    if (Object.keys(van).every((k) => van[k] >= hacen[k])) p.abierto = nivel;
  }
  return p;
}
export const comprobado = () => pruebas().comprobado;
/** Lo que dio la última prueba de palabras que valió (1) o la anterior (2). null: no hay. */
const prueba = (i) => (pruebas().palabras.hechas.filter((x) => x.n !== null).at(-i) || { n: null }).n;
/** Cuántas palabras reconoces, según la última prueba que valió, o null. Se enseña hacia abajo, de 50 en 50: es aproximado. */
export const sabePalabras = () => prueba(1);
/** Fase 9C: ¿la última llega al mínimo del nivel y la anterior no? Una sola puede salir alta por suerte: hacen falta dos seguidas. */
export const confirmarPalabras = (minimo = PALABRAS[nivelActual()]) => prueba(1) >= minimo && prueba(2) < minimo;
export const de50 = (n) => Math.floor(n / 50) * 50;
/** El día en que se puede hacer otra prueba de palabras: a los 14 días o, si la última no valió o falta confirmarla, al siguiente. null = hoy mismo. */
export function otraDePalabras(hoy = hoyLocal()) {
  const u = pruebas().palabras.hechas.at(-1);
  const f = u && masDias(u.fecha, u.n === null || confirmarPalabras() ? 1 : DIAS_PALABRAS);
  return f && f > hoy ? f : null;
}
/** «1,250» */
export const mil = (n) => n.toLocaleString('es-MX');

/** ¿Hay que ofrecer la prueba de ubicación? Hasta hacerla (o aprobar un examen), salvo que la hayas pospuesto. */
export function ofrecerUbicacion(hoy = hoyLocal()) {
  const p = pruebas();
  return !p.ubicacion && !p.comprobado && !(p.pospuesta && p.pospuesta > hoy);
}
export function posponerUbicacion(hoy = hoyLocal()) {
  pruebas().pospuesta = masDias(hoy, 3);
  guardar();
}

/** Fase 9B: el nivel que dio la ubicación por escrito, si falta confirmarlo oyendo y hablando: { nivel, vence } o null. */
export function porConfirmar() {
  const c = (pruebas().aMedias || {}).confirma;
  return c ? { nivel: c.nivel, vence: masDias(c.inicio, DIAS_HABLADO) } : null;
}

/** Cambia el nivel que trabajas. Hacia abajo, solo cuando lo pides tú («Practicar desde…»). */
export function trabajar(nivel, como, hoy = hoyLocal()) {
  const p = db().perfil;
  if (p.nivel === nivel) return;
  p.historialNivel = [...(p.historialNivel || []), { de: p.nivel || 'A1', a: nivel, fecha: hoy, como }];
  p.nivel = nivel;
  guardar();
}

/** Las cuatro cosas que abren el examen del nivel que trabajas: { nivel, van: { dominadas, … }, hacen: { … }, faltan: [las que aún no], confirmar: falta la segunda prueba de palabras, cumple }. */
export function requisitos(m = mapa()) {
  const nivel = nivelActual();
  const de = m.filter((x) => x.nivel === nivel);
  const cuantas = (si) => de.filter(si).length;
  const parte = (x) => Math.ceil(de.length * x - 1e-9);
  const van = { dominadas: cuantas((x) => x.estado === 'dominada'), usadas: cuantas((x) => x.usada), estables: cuantas((x) => x.estable), palabras: sabePalabras() };
  const hacen = { dominadas: parte(DOMINADAS_PARA_ABRIR), usadas: parte(USADAS_PARA_ABRIR), estables: parte(ESTABLES_PARA_ABRIR), palabras: PALABRAS[nivel] };
  const confirmar = confirmarPalabras();
  const faltan = Object.keys(van).filter((k) => van[k] < hacen[k] || (k === 'palabras' && confirmar));
  return { nivel, van, hacen, faltan, confirmar, cumple: !faltan.length };
}
/** ¿Lo único que falta son palabras? Entonces entran más nuevas al día (repaso.js). */
export const soloPalabras = () => sabePalabras() !== null && requisitos().faltan.join() === 'palabras';

/** Estado del examen: 'aprobado' (solo B2, la meta final) | 'hablado' (queda hablar o escuchar: `falta` dice qué) | 'amedias' | 'espera' | 'abierto' | 'cerrado'. */
export function estadoExamen(hoy = hoyLocal()) {
  const p = pruebas();
  caducar(hoy);
  const r = requisitos();
  const ultimo = p.examenes.filter((x) => x.nivel === r.nivel).pop() || null;
  const base = { ...r, ultimo };
  const c = p.curso;
  if (c && c.tipo === 'examen') return { ...base, nivel: c.nivel, estado: c.pendiente ? 'hablado' : 'amedias', falta: c.escucha && c.eresp.length < 4 ? 'escuchar y hablar' : 'hablar', vence: masDias(c.inicio, DIAS_HABLADO) };
  if (p.comprobado && p.comprobado.nivel === 'B2' && p.comprobado.como === 'examen') return { ...base, estado: 'aprobado' };
  if (ultimo && !ultimo.aprobado && ultimo.motivo !== 'caducado' && masDias(ultimo.fecha, DIAS_REPETIR) > hoy) return { ...base, estado: 'espera', desde: masDias(ultimo.fecha, DIAS_REPETIR) };
  // Suspender no obliga a volver a reunir los requisitos: a los 3 días se abre otra vez con otras preguntas.
  return { ...base, estado: r.cumple || p.abierto === r.nivel || (ultimo && !ultimo.aprobado) ? 'abierto' : 'cerrado' };
}

/**
 * Lo que falta (hablar, o escuchar y hablar) se guarda 7 días. Después el examen caduca: no cuenta como suspenso y lo contestado va a tu
 * ficha. La ubicación por confirmar también: ese nivel no queda comprobado y se puede hacer otra vez.
 */
export function caducar(hoy = hoyLocal()) {
  const p = pruebas();
  const u = porConfirmar();
  if (u && u.vence < hoy) {
    p.aMedias = null;
    p.caducada = hoy;
    guardar();
  }
  const c = p.curso;
  if (!c || c.tipo !== 'examen' || masDias(c.inicio, DIAS_HABLADO) >= hoy) return false;
  alaFicha(c, hoy);
  p.examenes.push({ nivel: c.nivel, fecha: hoy, aprobado: false, motivo: 'caducado', fallos: [] });
  p.curso = null;
  guardar();
  return true;
}

/** Lo contestado por escrito en el examen pasa a tu ficha (al cerrarlo, no antes). */
export function alaFicha(c, hoy) {
  for (const r of c.resp) apuntar(r.q.split(':')[0], 'escrito', r.bien, hoy);
}

/** Texto corto del nivel: «A1 comprobado · vas por A2», o «A2 · sin comprobar». */
export function textoNivel() {
  const c = comprobado();
  const n = nivelActual();
  const u = porConfirmar();
  if (!c) return u ? `${u.nivel} por confirmar` : `${n} · sin comprobar`;
  if (c.nivel === 'B2') return 'B2 comprobado';
  return c.nivel === n ? `${n} comprobado` : `${c.nivel} comprobado · vas por ${n}`;
}
