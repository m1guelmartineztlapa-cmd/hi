// Fase 7B: las preguntas y las notas de la prueba de ubicación y del examen de nivel. No pinta nada.
// Se carga solo al abrir una de las dos (con el banco, examen-datos.js). Lo que se guarda está explicado en nivel.js.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { leccion } from './lecciones-datos.js';
import { barajar, rellenar } from './lecciones.js';
import { LECTURAS } from './silencio-textos.js';
import { apuntar, ponerFocos, prioridad, deLaCharla } from './alumno.js';
import { RUTA, pruebas, siguienteNivel, nivelActual, trabajar, estadoExamen, alaFicha } from './nivel.js';
import { PREGUNTAS, LECTURAS_EXAMEN, HABLADAS } from './examen-datos.js';

export const N_ESCRITO = 14;
export const APRUEBA = 80;
export const MINIMO_PARTE = 60;
export const PESOS = { escrito: 0.5, lectura: 0.2, hablado: 0.3 };
const BLOQUE = 6;
export const TOPE_UBICACION = 30;
// ---------- El banco ----------
/** «(a|b) c» → ['a c', 'b c']: todas las maneras aceptadas de decirlo. */
export function expandir(t) {
  const m = /\(([^()]*\|[^()]*)\)/.exec(t);
  return m ? m[1].split('|').flatMap((x) => expandir(t.slice(0, m.index) + x + t.slice(m.index + m[0].length))) : [t.replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim()];
}

/** 'a1-01:h' (hueco) o 'a1-01:f' (frase) → la pregunta lista para preguntar(). */
export function preguntaDe(q) {
  const [tema, tipo] = q.split(':');
  const [hueco, fra] = PREGUNTAS[tema];
  if (tipo === 'h') return { id: q, tema, tipo: 'hueco', t: hueco[0], opciones: hueco.slice(1, 4), completa: rellenar(hueco[0], hueco[1]) };
  const en = [].concat(fra[1]).flatMap(expandir);
  return { id: q, tema, tipo: 'frase', es: fra[0], en, pista: fra[2] };
}
const TODAS = Object.keys(PREGUNTAS).flatMap((id) => [`${id}:h`, `${id}:f`]);

/**
 * n preguntas de n estructuras distintas de un nivel, mitad huecos y mitad frases. Primero las que nunca has visto
 * (en la ubicación o en otro examen); después, las que viste hace más tiempo.
 */
export function elegir(nivel, n, { vistas = {}, sin = [], semilla = '' } = {}) {
  const fuera = new Set(sin);
  const van = [];
  const cuenta = { h: 0, f: 0 };
  const todas = barajar(TODAS.filter((q) => leccion(q.split(':')[0]).nivel === nivel && !fuera.has(q.split(':')[0])), `${nivel}${semilla}`);
  const nuevas = todas.filter((q) => !vistas[q]);
  const viejas = todas.filter((q) => vistas[q]).sort((a, b) => (vistas[a] < vistas[b] ? -1 : vistas[a] > vistas[b] ? 1 : 0));
  const tomar = (lista, tope) => {
    for (const q of lista) {
      const [tema, tipo] = q.split(':');
      if (van.length === n) return;
      if (fuera.has(tema) || cuenta[tipo] >= tope) continue;
      fuera.add(tema);
      cuenta[tipo]++;
      van.push(q);
    }
  };
  tomar(nuevas, Math.ceil(n / 2));
  tomar(nuevas, n);
  tomar(viejas, n);
  return barajar(van, `${semilla}${nivel}orden`);
}

// ---------- Prueba de ubicación ----------
/**
 * Bloques de 6 preguntas de estructuras distintas, empezando en A2. 5-6 bien: nivel superado, pasa al siguiente. 0-2: no
 * superado, pasa al anterior. 3-4: otro bloque del mismo nivel y se supera con 9 de 12. Termina cuando hay un nivel
 * superado con el siguiente fallado, al llegar a un extremo o en 30 preguntas.
 */
export function nuevaUbicacion({ vistas = {}, semilla = String(Date.now()) } = {}) {
  const u = { tipo: 'ubicacion', semilla, nivel: 'A2', resp: [], marca: {}, fin: false };
  u.bloque = elegir('A2', BLOQUE, { vistas, semilla });
  return u;
}

/** Apunta una respuesta y decide qué sigue. Cambia `u`; con u.fin = true ya no hay más preguntas. */
export function contestarUbicacion(u, { q, bien, texto = '' }, vistas = {}) {
  u.resp.push({ q, bien, texto });
  const delNivel = u.resp.filter((r) => leccion(r.q.split(':')[0]).nivel === u.nivel);
  if (delNivel.length % BLOQUE) return u;
  const ok = delNivel.filter((r) => r.bien).length;
  const doble = delNivel.length > BLOQUE;
  if (!doble && ok >= 3 && ok <= 4) {
    if (u.resp.length >= TOPE_UBICACION) u.fin = true;
    else u.bloque = elegir(u.nivel, BLOQUE, { vistas, semilla: u.semilla + 'b', sin: delNivel.map((r) => r.q.split(':')[0]) });
    return u;
  }
  const pasa = doble ? ok >= 9 : ok >= 5;
  u.marca[u.nivel] = pasa;
  const otro = RUTA[RUTA.indexOf(u.nivel) + (pasa ? 1 : -1)];
  if (!otro || u.marca[otro] !== undefined || u.resp.length >= TOPE_UBICACION) u.fin = true;
  else (u.nivel = otro), (u.bloque = elegir(otro, BLOQUE, { vistas, semilla: u.semilla }));
  return u;
}
/** La pregunta que toca, o null si terminó. */
export const siguienteUbicacion = (u) => (u.fin ? null : u.bloque[u.resp.length % BLOQUE]);
/** El nivel más alto superado, o null si ni A1. */
export const nivelUbicacion = (u) => [...RUTA].reverse().find((n) => u.marca[n]) || null;

/** Lo que cambia al terminar la ubicación. Devuelve { nivel (superado o null), trabaja, antes, sube, menor, huecos }. */
export function cerrarUbicacion(u, hoy = hoyLocal()) {
  const p = pruebas();
  for (const r of u.resp) {
    p.vistas[r.q] = hoy;
    apuntar(r.q.split(':')[0], 'escrito', r.bien, hoy);
  }
  const nivel = nivelUbicacion(u);
  const toca = (nivel && siguienteNivel(nivel)) || (nivel ? 'B2' : 'A1');
  const antes = nivelActual();
  const huecos = [...new Set(u.resp.filter((r) => !r.bien).map((r) => r.q.split(':')[0]))].filter((id) => RUTA.indexOf(leccion(id).nivel) <= RUTA.indexOf(toca)).sort();
  p.ubicacion = { fecha: hoy, nivel, total: u.resp.length, bien: u.resp.filter((r) => r.bien).length, huecos };
  if (nivel && (!p.comprobado || RUTA.indexOf(nivel) > RUTA.indexOf(p.comprobado.nivel))) p.comprobado = { nivel, fecha: hoy, como: 'ubicacion' };
  p.aMedias = null;
  const sube = RUTA.indexOf(toca) > RUTA.indexOf(antes);
  if (sube) trabajar(toca, 'ubicacion', hoy);
  guardar();
  return { nivel, toca, antes, sube, menor: RUTA.indexOf(toca) < RUTA.indexOf(antes), huecos };
}

// ---------- Examen de nivel ----------
/** Empieza el examen de tu nivel, o sigue el que dejaste a medias. */
export function empezarExamen(hoy = hoyLocal()) {
  const p = pruebas();
  const e = estadoExamen(hoy);
  if (p.curso && p.curso.tipo === 'examen') return p.curso;
  if (e.estado !== 'abierto') return null;
  const semilla = `${hoy}${p.examenes.length}`;
  const lecturas = [...LECTURAS_EXAMEN, ...LECTURAS].filter((l) => l.nivel === e.nivel);
  const leidas = [...(((db().silencio || {}).leidas || []).map((x) => x.id)), ...p.lecturas];
  const lectura = lecturas.find((l) => !leidas.includes(l.id)) || lecturas.sort((a, b) => leidas.lastIndexOf(a.id) - leidas.lastIndexOf(b.id))[0];
  const usadas = p.habladas;
  const habladas = barajar(HABLADAS.filter((x) => x.nivel === e.nivel), semilla).sort((a, b) => usadas.lastIndexOf(a.id) - usadas.lastIndexOf(b.id)).slice(0, 3);
  p.curso = { tipo: 'examen', nivel: e.nivel, inicio: hoy, preguntas: elegir(e.nivel, N_ESCRITO, { vistas: p.vistas, semilla }), resp: [], lectura: lectura.id, lresp: [], habladas: habladas.map((x) => x.id), dicho: [], pendiente: false };
  p.lecturas = [...p.lecturas, lectura.id].slice(-40);
  p.habladas = [...p.habladas, ...p.curso.habladas].slice(-60);
  for (const q of p.curso.preguntas) p.vistas[q] = hoy;
  guardar();
  return p.curso;
}
export const lecturaPorId = (id) => [...LECTURAS_EXAMEN, ...LECTURAS].find((l) => l.id === id);
export const habladaPorId = (id) => HABLADAS.find((x) => x.id === id);

/** Notas de cada parte (0-100) y si aprueba. notas: las tres respuestas habladas, de 0 a 100 cada una. */
export function calificar({ escrito, lectura, habladas }) {
  const media = (l) => (l.length ? Math.round((100 * l.reduce((a, b) => a + b, 0)) / l.length) : 0);
  const p = { escrito: media(escrito.map(Number)), lectura: media(lectura.map(Number)), hablado: Math.round(habladas.reduce((a, b) => a + b, 0) / Math.max(1, habladas.length)) };
  const total = Math.round(p.escrito * PESOS.escrito + p.lectura * PESOS.lectura + p.hablado * PESOS.hablado);
  const flojas = Object.keys(PESOS).filter((k) => p[k] < MINIMO_PARTE);
  return { ...p, total, flojas, aprobado: total >= APRUEBA && !flojas.length, motivo: flojas.length ? 'parte' : total >= APRUEBA ? '' : 'total' };
}

/**
 * Cierra el examen con la corrección de lo hablado ([{ nota, estructuras, texto }]). Lo contestado va a la ficha.
 * Aprobado: el nivel queda comprobado y pasas a trabajar el siguiente. Suspenso: 3 estructuras para practicar.
 */
export function cerrarExamen(hablado, hoy = hoyLocal()) {
  const p = pruebas();
  const c = p.curso;
  if (!c || c.tipo !== 'examen') return null;
  const nota = calificar({ escrito: c.resp.map((r) => r.bien), lectura: c.lresp.map((r) => r.bien), habladas: hablado.map((x) => x.nota) });
  alaFicha(c, hoy);
  // De lo hablado se acepta lo mismo que en una charla: la frase tiene que ser tuya y verse la estructura en ella.
  const turnos = hablado.map((x) => ({ quien: 'yo', texto: x.texto, audio: true }));
  const vistas = deLaCharla({ turnos, correcciones: [] }, hablado.flatMap((x) => x.estructuras || []));
  for (const e of vistas) apuntar(e.id, 'hablado', e.bien, hoy);
  const delNivel = (id) => leccion(id) && leccion(id).nivel === c.nivel;
  const falladas = [...c.resp.filter((r) => !r.bien).map((r) => r.q.split(':')[0]), ...hablado.filter((x) => x.nota < MINIMO_PARTE).flatMap((x) => x.temas || [])];
  const fallos = [...new Set([...vistas.filter((e) => !e.bien).map((e) => e.id), ...falladas, ...prioridad(hoy).filter((x) => x.estado !== 'dominada' || !x.usada).map((x) => x.id)])].filter(delNivel).slice(0, 3);
  const r = { nivel: c.nivel, fecha: hoy, ...nota, fallos: nota.aprobado ? [] : fallos };
  p.examenes = [...p.examenes, r].slice(-30);
  const detalle = { ...r, resp: c.resp, lectura_id: c.lectura, lresp: c.lresp, hablado_detalle: hablado };
  p.curso = null;
  if (r.aprobado) {
    p.comprobado = { nivel: c.nivel, fecha: hoy, como: 'examen' };
    const sigue = siguienteNivel(c.nivel);
    if (sigue && RUTA.indexOf(sigue) > RUTA.indexOf(nivelActual())) trabajar(sigue, 'examen', hoy);
    detalle.sigue = sigue;
  } else ponerFocos(fallos, hoy);
  guardar();
  return detalle;
}
