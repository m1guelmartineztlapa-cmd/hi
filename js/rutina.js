// Fase 1.8: «Tu práctica de hoy» — la rutina diaria (20 min por defecto) en pasos que se marcan solos.
// Fase 7B: repaso (si toca) → lección del foco del día (o su práctica en silencio, si ya hiciste la lección) → charla → reto.
// El reparto cambia cada día con lo que la app sabe de ti: sin repasos pendientes, la charla crece;
// con la fluidez floja la última vez, el reto crece. El progreso sale de los minutos guardados de cada sesión.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { cuantosPendientes } from './repaso.js';
import { METAS, metaMinutos } from './meta.js';
import { ESCENARIOS } from './datos.js';
import { hecha } from './lecciones.js';
import { foco } from './alumno.js';
import { leccion } from './lecciones-datos.js';
import { verTaller, tocaHoy, apuntarClase, listas } from './tuyas.js';

export { METAS, META_POR_DEFECTO, metaMinutos } from './meta.js';

/** Última fluidez medida (de una charla o de un reto). */
function ultimaFluidez(sesiones) {
  for (let i = sesiones.length - 1; i >= 0; i--) if (sesiones[i].fluidez) return sesiones[i].fluidez;
  return null;
}

/**
 * Reparto del día. Devuelve [{id, titulo, minutos, ruta}] que suma la meta.
 * @param nPendientes repasos que tocan hoy (al empezar el día)
 * @param conFoco qué toca con el foco del día: 'leccion' (o true), 'practica' (en silencio, si la lección ya está hecha)
 *   o false. Ocupa ≈ 30 % de la meta, de 2 a 6 min (25 % si además hay repaso). Fase 7B: ya no compite con el repaso.
 * @param conEscucha fase 8C: hoy también toca «Escucha» (3 min). Quién le hace sitio está en `sitioParaEscucha`.
 */
export function reparto(meta, nPendientes, fluidez, conFoco = false, conEscucha = false) {
  let repaso = nPendientes ? Math.min(5, Math.max(2, Math.ceil(nPendientes * 0.6))) : 0;
  let clase = conFoco ? Math.min(6, Math.max(2, Math.round(meta * (nPendientes ? 0.25 : 0.3)))) : 0;
  const floja = fluidez && (fluidez.ppm < 60 || fluidez.pausaMax >= 3);
  let reto = Math.max(2, Math.round(meta * (floja ? 0.25 : 0.2)));
  let charla = meta - repaso - clase - reto;
  // Fase 2A: con metas cortas se recorta lo demás (primero lo más largo) para que el total sea siempre la meta.
  while (charla < Math.min(3, meta - 2) && (repaso > 1 || clase > 1 || reto > 1)) {
    if (repaso > 1 && repaso >= clase) repaso--;
    else if (clase > 1) clase--;
    else reto--;
    charla = meta - repaso - clase - reto;
  }
  let oye = 0;
  if (conEscucha) ({ repaso, clase, charla, reto, oye } = sitioParaEscucha({ repaso, clase, charla, reto }, meta));
  return [
    (repaso || !conFoco) && { id: 'repaso', titulo: 'Errores y palabras', minutos: repaso },
    clase && (conFoco === 'practica' ? { id: 'practica', titulo: 'Practica el foco de hoy', minutos: clase } : { id: 'leccion', titulo: 'Lección del día', minutos: clase }),
    oye && { id: 'escucha', titulo: 'Escucha', minutos: oye },
    { id: 'charla', titulo: 'Charla', minutos: charla },
    reto && { id: 'reto', titulo: 'Pronunciación y fluidez', minutos: reto },
  ].filter(Boolean);
}

const ESCUCHA_MIN = 3;
const CHARLA_MIN = 5;
/**
 * Fase 8C: de dónde salen los minutos de «Escucha», sin que ese día te quedes sin hablar.
 * Meta de 15 o más: de uno en uno, del paso más largo (en empate, la charla la última). La charla no baja de 5 ni los demás de 2.
 * Meta más corta (escucha cada 3 días): va en lugar de la lección y, si no llega a 3 minutos, también del reto. La charla no se toca.
 */
function sitioParaEscucha(m, meta) {
  if (meta < 15) {
    const delReto = Math.min(m.reto, Math.max(0, ESCUCHA_MIN - m.clase));
    return { ...m, clase: 0, reto: m.reto - delReto, oye: m.clase + delReto };
  }
  const suelo = { clase: 2, reto: 2, repaso: 2, charla: Math.min(CHARLA_MIN, m.charla) };
  for (let n = 0; n < ESCUCHA_MIN; n++) m[Object.keys(suelo).filter((k) => m[k] > suelo[k]).reduce((a, b) => (m[b] > m[a] ? b : a))]--;
  return { ...m, oye: ESCUCHA_MIN };
}

// Fase 8C: «Escucha» (escucha.js, que se carga al abrirla).
export const N_AUDIOS = 24;
export const VUELVE_DIAS = 60; // un audio ya oído no vuelve antes
export const ultimaVez = () => new Map((db().escucha || []).map((x) => [x.id, x.fecha]));
/** ¿Toca hoy? Un día sí y otro no (cada 3 con metas de menos de 15 min), y solo si queda algún audio que ponerte. */
function tocaEscucha(meta, hoy, propuesta) {
  if (propuesta === hoy) return true; // cambiaste la meta a media rutina
  const hace = (f) => Math.round((new Date(`${hoy}T12:00`) - new Date(`${f}T12:00`)) / 864e5);
  const f = [...ultimaVez().values()].sort();
  const ult = [propuesta || '', f.at(-1) || ''].sort()[1];
  return (!ult || hace(ult) >= (meta < 15 ? 3 : 2)) && (f.length < N_AUDIOS || hace(f[0]) > VUELVE_DIAS);
}

/** Fase 2A: cambia la meta (5-60). Afecta a hoy: el anillo, la rutina y diario[hoy].meta. */
export function cambiarMeta(min) {
  const n = Number(min);
  if (!METAS.includes(n)) return metaMinutos();
  const d = db();
  d.ajustes.metaMinutos = n;
  d.diario = d.diario || {};
  const hoy = hoyLocal();
  d.diario[hoy] = { segundos: 0, ...(d.diario[hoy] || {}), meta: n };
  guardar();
  return n;
}

/** A qué paso cuenta una sesión guardada. */
export const pasoDe = (s) => (['repaso', 'reto', 'leccion', 'escucha'].includes(s.tipo) ? s.tipo : 'charla');

/** Propone la charla de hoy: libre, o cada 2 días una situación que no hiciste en las últimas 5 sesiones. */
export function charlaPropuesta(sesiones, hoy = hoyLocal()) {
  const dia = Math.floor(new Date(`${hoy}T12:00:00`).getTime() / 864e5);
  if (dia % 2 === 0) return 'libre';
  const recientes = new Set(sesiones.slice(-5).map((s) => s.escenario));
  const libres = ESCENARIOS.filter((e) => !recientes.has(e.id));
  return (libres.length ? libres : ESCENARIOS)[dia % (libres.length || ESCENARIOS.length)].id;
}

/**
 * Estado de la rutina de hoy: {meta, pasos: [{id, titulo, minutos, hechos (min), hecho}], total, completa}.
 * El reparto se fija la primera vez que se mira en el día (así no cambia a media rutina).
 */
export function estadoHoy(hoy = hoyLocal()) {
  const d = db();
  const meta = metaMinutos();
  const r = (d.rutina = d.rutina || { dias: [], hoy: null });
  const quedan = cuantosPendientes(hoy);
  const f = foco(hoy);
  const toca = tocaHoy(f.id, hoy);
  if (!r.hoy || r.hoy.fecha !== hoy || r.hoy.meta !== meta) {
    const oye = tocaEscucha(meta, hoy, r.escucha);
    if (oye) r.escucha = hoy;
    r.hoy = { fecha: hoy, meta, pasos: reparto(meta, quedan, ultimaFluidez(d.sesiones), toca.tipo === 'practica' ? 'practica' : 'leccion', oye), pendientesInicio: quedan, tuya: toca.tuya && toca.tuya.id };
    apuntarClase(toca.tipo, hoy);
    guardar();
  }
  const seg = { repaso: 0, charla: 0, reto: 0, leccion: 0, practica: 0, escucha: 0 };
  let rondaCompleta = false; // terminaste una ronda entera de repaso hoy
  let leccionCompleta = false; // fase 3A: terminaste una lección hoy
  let audioCompleto = false;
  const hay = (id) => r.hoy.pasos.some((p) => p.id === id);
  let callados = 0; // segundos de práctica sin hablar: se reparten por los pasos que falten, en orden
  for (const s of d.sesiones) {
    if (s.fecha !== hoy) continue;
    if (s.tipo === 'silencio' && hay('practica') && s.silencio && s.silencio.tema === f.id) {
      seg.practica += s.segundos || 0; // practicaste justo el foco de hoy
      continue;
    }
    if (s.tipo === 'silencio' || s.tipo === 'examen') { // la ubicación y el examen también cuentan para tu día
      callados += s.segundos || 0;
      continue;
    }
    let paso = pasoDe(s);
    if (!hay(paso) && paso !== 'repaso') paso = 'charla'; // sin paso de lección, de escucha o de reto hoy, cuenta como charla
    seg[paso] += s.segundos || 0;
    if (s.repaso && s.repaso.completo) rondaCompleta = true;
    if (s.leccion && s.leccion.completa) leccionCompleta = true;
    if (s.escucha) audioCompleto = true;
  }
  const total = Math.floor((Object.values(seg).reduce((a, b) => a + b) + callados) / 60);
  for (const p of r.hoy.pasos) {
    const van = Math.min(callados, Math.max(0, p.minutos * 60 - seg[p.id]));
    seg[p.id] += van;
    callados -= van;
  }
  const pasos = r.hoy.pasos.map((p) => {
    const hechos = Math.floor(seg[p.id] / 60);
    const hecho = p.minutos === 0 || seg[p.id] >= p.minutos * 60 * 0.8 || (p.id === 'repaso' && (rondaCompleta || (seg.repaso > 0 && quedan === 0))) || (p.id === 'leccion' && leccionCompleta) || (p.id === 'escucha' && audioCompleto);
    return { ...p, hechos, hecho };
  });
  const completa = pasos.every((p) => p.hecho);
  // Fase 9A: la lección hecha para ti puede quedar armada después de abrir la app: entra en su paso si aún no has empezado la fija.
  const hechaHoy = verTaller().hechas.find((l) => l.id === r.hoy.tuya);
  let tuya = listas(hoy).find((l) => l.id === r.hoy.tuya) || null;
  if (!tuya && !hechaHoy && toca.tuya && !leccionCompleta && hay('leccion') && ((d.lecciones || {}).enCurso || {}).id !== f.id) (tuya = toca.tuya), (r.hoy.tuya = tuya.id), guardar();
  if (completa && !r.dias.includes(hoy)) {
    r.dias.push(hoy);
    r.dias = r.dias.slice(-400);
    guardar();
  }
  return { meta, pasos, total, completa, quedan, dias: r.dias.length, charla: charlaPropuesta(d.sesiones, hoy), foco: f, tuya, leccion: tuya || hechaHoy || leccion(toca.tema) };
}
