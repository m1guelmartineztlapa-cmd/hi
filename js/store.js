// Datos locales. Todo vive en localStorage bajo "hi.v1" (esquema versionado).
// La clave de Gemini va aparte, en "hi.clave", para que nunca entre en un respaldo.
import { hoyLocal, ayerLocal } from './util.js';

const LLAVE = 'hi.v1';
const LLAVE_CLAVE = 'hi.clave';
export const VERSION = 1;

function vacio() {
  return {
    version: VERSION,
    perfil: null, // respuestas del cuestionario; null = primer uso
    ajustes: { demo: false, voz: '', velocidad: 0.9, traduccion: true },
    errores: [], // {categoria, mejor, dijiste, por_que, importancia, veces, ultima}
    vocabulario: [], // {en, es, ejemplo, fecha}
    pronunciacion: [], // {palabra, consejo, fecha} (se usará en la fase 2)
    sesiones: [], // {fecha, inicio, segundos, minutos, tipo, escenario, turnos, resumen}
    racha: { dias: 0, ultimoDia: null },
  };
}

let datos = cargar();

function cargar() {
  try {
    const crudo = localStorage.getItem(LLAVE);
    if (!crudo) return vacio();
    const d = JSON.parse(crudo);
    if (d.version !== VERSION) return vacio();
    return { ...vacio(), ...d, ajustes: { ...vacio().ajustes, ...d.ajustes } };
  } catch {
    return vacio();
  }
}

export function guardar() {
  localStorage.setItem(LLAVE, JSON.stringify(datos));
}

export const db = () => datos;

// ---------- Clave ----------
export const leerClave = () => localStorage.getItem(LLAVE_CLAVE) || '';
export const guardarClave = (c) => localStorage.setItem(LLAVE_CLAVE, c.trim());
export const borrarClave = () => localStorage.removeItem(LLAVE_CLAVE);
export const modoDemo = () => datos.ajustes.demo || !leerClave();

// ---------- Perfil ----------
export function guardarPerfil(perfil) {
  datos.perfil = perfil;
  guardar();
}

// ---------- Errores ----------
const norm = (s) => String(s || '').trim().toLowerCase().replace(/[.!?¿¡,]+$/g, '');

export function registrarError(c) {
  if (!c || !c.mejor) return;
  const clave = `${norm(c.categoria)}|${norm(c.mejor)}`;
  const hoy = hoyLocal();
  const ya = datos.errores.find((e) => `${norm(e.categoria)}|${norm(e.mejor)}` === clave);
  if (ya) {
    ya.veces += 1;
    ya.ultima = hoy;
    ya.dijiste = c.dijiste;
    ya.por_que = c.por_que;
  } else {
    datos.errores.push({
      categoria: c.categoria || 'otro',
      mejor: c.mejor,
      dijiste: c.dijiste,
      por_que: c.por_que,
      importancia: c.importancia || 'media',
      veces: 1,
      ultima: hoy,
    });
  }
  guardar();
}

/** Los n errores más repetidos (empate: el más reciente primero). */
export function erroresTop(n) {
  return [...datos.errores]
    .sort((a, b) => b.veces - a.veces || String(b.ultima).localeCompare(String(a.ultima)))
    .slice(0, n);
}

// ---------- Vocabulario ----------
export function registrarVocabulario(lista = []) {
  const hoy = hoyLocal();
  let nuevas = 0;
  for (const v of lista) {
    if (!v || !v.en) continue;
    if (datos.vocabulario.some((x) => norm(x.en) === norm(v.en))) continue;
    datos.vocabulario.push({ en: v.en, es: v.es || '', ejemplo: v.ejemplo || '', fecha: hoy });
    nuevas++;
  }
  guardar();
  return nuevas;
}

export function registrarPronunciacion(lista = []) {
  const hoy = hoyLocal();
  for (const p of lista) if (p && p.palabra) datos.pronunciacion.push({ ...p, fecha: hoy });
  if (datos.pronunciacion.length > 200) datos.pronunciacion = datos.pronunciacion.slice(-200);
  guardar();
}

// ---------- Sesiones y racha ----------
export function guardarSesion(s) {
  const hoy = hoyLocal();
  datos.sesiones.push({ ...s, fecha: hoy });
  // La racha sube con la primera sesión de 1 minuto o más del día.
  if (s.segundos >= 60 && datos.racha.ultimoDia !== hoy) {
    datos.racha.dias = datos.racha.ultimoDia === ayerLocal() ? datos.racha.dias + 1 : 1;
    datos.racha.ultimoDia = hoy;
  }
  guardar();
}

/** Racha visible: si el último día no es hoy ni ayer, se rompió. */
export function rachaActual() {
  const { dias, ultimoDia } = datos.racha;
  if (!ultimoDia) return 0;
  return ultimoDia === hoyLocal() || ultimoDia === ayerLocal() ? dias : 0;
}

export function minutosHoy() {
  const hoy = hoyLocal();
  const seg = datos.sesiones.filter((s) => s.fecha === hoy).reduce((t, s) => t + (s.segundos || 0), 0);
  return Math.floor(seg / 60);
}

// ---------- Nivel (sube solo, nunca baja) ----------
export const NIVELES = ['A0', 'A1', 'A2', 'B1', 'B2'];
export const SESIONES_PARA_SUBIR = 3;
export const TURNOS_HABLADOS_MIN = 3;

/** Nivel actual, el siguiente y cuántas sesiones seguidas van hacia él. */
export function progresoNivel() {
  const p = datos.perfil || {};
  const i = Math.max(0, NIVELES.indexOf(p.nivel || 'A1'));
  return { nivel: NIVELES[i], siguiente: NIVELES[i + 1] || null, n: p.nivelRacha || 0, meta: SESIONES_PARA_SUBIR };
}

/**
 * Regla: una sesión «cuenta» si tuvo ≥3 turnos hablados. Si su nivel_sesion es ≥ el siguiente
 * nivel, suma 1; si es menor, la cuenta vuelve a 0. Con 3 seguidas, sube un nivel. Nunca baja.
 * Las sesiones con menos de 3 turnos hablados no suman ni rompen la cuenta.
 */
export function registrarNivelSesion(nivelSesion, turnosHablados) {
  const p = datos.perfil;
  if (!p) return { subio: false };
  const { nivel, siguiente } = progresoNivel();
  if (!siguiente || turnosHablados < TURNOS_HABLADOS_MIN || !NIVELES.includes(nivelSesion)) return { subio: false };
  if (NIVELES.indexOf(nivelSesion) >= NIVELES.indexOf(siguiente)) p.nivelRacha = (p.nivelRacha || 0) + 1;
  else p.nivelRacha = 0;
  let subio = false;
  if (p.nivelRacha >= SESIONES_PARA_SUBIR) {
    p.nivel = siguiente;
    p.nivelRacha = 0;
    p.historialNivel = [...(p.historialNivel || []), { de: nivel, a: siguiente, fecha: hoyLocal() }];
    subio = true;
  }
  guardar();
  return { subio, de: nivel, a: subio ? siguiente : nivel };
}

/** Temas de las últimas sesiones (para que Mía retome la charla). */
export function temasRecientes(n = 3) {
  const t = [];
  for (const s of [...datos.sesiones].reverse()) for (const x of (s.resumen && s.resumen.temas) || []) if (!t.includes(x)) t.push(x);
  return t.slice(0, n);
}

// ---------- Respaldo ----------
export function exportar() {
  return JSON.stringify({ ...datos, exportado: new Date().toISOString() }, null, 2);
}

export function validarRespaldo(texto) {
  let d;
  try {
    d = JSON.parse(texto);
  } catch {
    throw new Error('El archivo no es un respaldo válido (no es JSON).');
  }
  if (!d || d.version !== VERSION) throw new Error(`Versión de respaldo no compatible (se esperaba ${VERSION}).`);
  for (const k of ['errores', 'vocabulario', 'sesiones']) {
    if (!Array.isArray(d[k])) throw new Error(`Al respaldo le falta «${k}».`);
  }
  return d;
}

export function importar(d) {
  delete d.exportado;
  delete d.clave;
  datos = { ...vacio(), ...d, ajustes: { ...vacio().ajustes, ...d.ajustes } };
  guardar();
}

export function borrarTodo() {
  localStorage.removeItem(LLAVE);
  borrarClave();
  datos = vacio();
}
