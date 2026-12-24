// Datos locales. Todo vive en localStorage bajo "hi.v2" (esquema versionado).
// Las claves van aparte ("hi.clave" y "hi.claveTts"): el respaldo que guardas las lleva; la copia para compartir, no.
// Fase 1.2: v1 → v2 (la tutora pasa a llamarse Eva y se añade el perfil de aprendizaje).
// Los datos v1 se migran sin pérdida y la copia "hi.v1" se deja intacta como respaldo.
import { hoyLocal } from './util.js';
import { diarioDesdeSesiones, calcularRacha, calcularRecord, rachaVieja } from './racha.js';
import { pasarRetiradas } from './retiradas.js';

const LLAVE = 'hi.v2';
const LLAVE_V1 = 'hi.v1';
const LLAVE_CLAVE = 'hi.clave';
const LLAVES_CLAVES = [LLAVE_CLAVE, 'hi.claveTts'];
const LLAVE_ASPECTO = 'hi.aspecto';
const LLAVE_NUBE = 'hi.nube'; // fase 8A: código y estado del respaldo automático (ver nube.js)
/** La clave que trae un respaldo, o nada si no es un texto. */
export const claveDe = (d, llave) => (d && d.claves && typeof d.claves[llave] === 'string' && d.claves[llave].trim()) || '';
const LLAVE_ROTA = 'hi.v2.ilegible';
export const VERSION = 2;

export function aprendizajeVacio() {
  return { actualizado: null, sesiones: 0, errores: [], explicaciones: {}, temas: [], largo: null, vocab: { bien: [], pendiente: [] }, horario: null, ocultos: [] };
}

function vacio() {
  return {
    version: VERSION,
    perfil: null, // respuestas del cuestionario; null = primer uso
    ajustes: { demo: false, voz: '', velocidad: 1, traduccion: false, traduccion2b: true, entradaVoz: 'telefono', tutora: 'zuri', anfitriona: true }, // entradaVoz: 'telefono' | 'audio'; tutora: 'eva' | 'zuri' (fase 2C: 'sabrina' pasa a 'zuri')
    errores: [], // {categoria, mejor, dijiste, por_que, importancia, veces, ultima}
    vocabulario: [], // {en, es, ejemplo, fecha, usada}
    pronunciacion: [], // {palabra, consejo, fecha} (se usará en la fase 2)
    sesiones: [], // {fecha, inicio, segundos, minutos, tipo, escenario, turnos, resumen, categorias, palabrasPromedio}
    racha: { dias: 0, ultimoDia: null }, // racha vieja (fase 1.x); desde la 2A la racha sale de «diario»
    diario: {}, // fase 2A: {'AAAA-MM-DD': {segundos, meta, celebrado}} = tiempo de práctica de cada día
    aprendizaje: aprendizajeVacio(), // cómo aprende (ver aprendizaje.js)
    eva: { anecdotas: [] }, // lo que Eva contó de sí misma, para no contradecirse
    zuri: { anecdotas: [] }, // lo mismo para Zuri (fase 2C)
    frases: [], // fase 1.3: frases enseñadas con su repaso (ver frases.js); base de las tarjetas de la fase 2
    lecciones: { hechas: {}, enCurso: null }, // fase 3A: ruta de lecciones (ver lecciones.js)
    alumno: null, // fase 7B: la ficha por estructura (ver alumno.js); se llena sola la primera vez con lo que ya había
  };
}

/**
 * Fase 3A: las palabras guardadas pasan a repasarse en voz alta (repaso.js). Se conservan TODOS sus campos;
 * solo se asegura que en/es/ejemplo sean texto y se quitan las entradas sin palabra inglesa. El estado del repaso
 * (pasoRepaso, proxima, dominado…) se añade la primera vez que la palabra sale en el repaso.
 */
export function migrarVocabulario(lista) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((v) => v && typeof v === 'object' && String(v.en || '').trim())
    .map((v) => ({ ...v, en: String(v.en).trim(), es: String(v.es || ''), ejemplo: String(v.ejemplo || '') }));
}

// Nombre anterior de la tutora, escrito con escapes para que solo exista aquí (migración v1).
const NOMBRE_VIEJO = /M\u00eda|M\u00cdA/g;

/** Cambia el nombre viejo por «Eva» en todos los textos guardados. */
function renombrar(v) {
  if (typeof v === 'string') return v.replace(NOMBRE_VIEJO, (m) => (m === m.toUpperCase() ? 'EVA' : 'Eva'));
  if (Array.isArray(v)) return v.map(renombrar);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, renombrar(x)]));
  return v;
}

// Fase 1.4: la voz por defecto pasa a Edge. Quien tenía «Google» guardado sin clave de Google pasa a Edge.
function ajustesMigrados(base, guardados, traeClaveTts) {
  const a = { ...base, ...(guardados || {}) };
  let hayClaveTts = traeClaveTts;
  try {
    hayClaveTts = hayClaveTts || !!localStorage.getItem('hi.claveTts');
  } catch {}
  if (a.motorVoz === 'google' && !hayClaveTts) delete a.motorVoz;
  if (![2, 3, 4].includes(Number(a.silencio))) a.silencio = 3;
  // Fase 2B: la traducción pasa a estar oculta (toca «Traducir» para verla); cada toque cuenta para subir de peldaño.
  // Se cambia una sola vez; después se respeta lo que elijas en Perfil.
  if (!a.traduccion2b) {
    a.traduccion = false;
    a.traduccion2b = true;
  }
  // Fase 2C: Sabrina se retira y Zuri ocupa su lugar: quien la tenía elegida pasa a Zuri.
  // (Lo guardado en «sabrina», como sus anécdotas, se conserva tal cual; Zuri no las hereda porque contradirían su historia.)
  if (a.tutora === 'sabrina') a.tutora = 'zuri';
  // Fase 5: Zuri pasa a ser la anfitriona. Se cambia una sola vez; después manda lo que elijas (Inicio, Hablar o Perfil).
  // Se mira lo guardado, no «a»: «a» ya trae el valor de fábrica y el cambio no se haría nunca.
  if (guardados && !guardados.anfitriona) (a.tutora = 'zuri'), (a.anfitriona = true);
  return a;
}

// Fase 7A: el día pasa a terminar a las 3 a. m. Lo que la versión anterior apuntó pasada la medianoche quedó con la
// fecha siguiente, que aquí aún no empieza: se junta con el día en curso. Se hace una sola vez.
function juntarMadrugada(diario, hoy) {
  const d = { ...diario };
  for (const f of Object.keys(d).filter((x) => x > hoy)) {
    const antes = d[hoy];
    d[hoy] = antes ? { ...d[f], ...antes, segundos: (antes.segundos || 0) + (d[f].segundos || 0) } : d[f];
    if (d[f].celebrado) d[hoy] = { ...d[hoy], celebrado: true };
    delete d[f];
  }
  return d;
}

/** Lleva cualquier versión anterior a la actual, sin perder nada. */
export function migrar(d) {
  if (!d || typeof d !== 'object') return vacio();
  if (d.version === 1) {
    d = renombrar(d);
    d.version = 2;
    d.ajustes = { ...(d.ajustes || {}) };
    // La velocidad por defecto pasa de 0.9 a 1.0 (0.9 sonaba arrastrada).
    if (d.ajustes.velocidad === 0.9 || d.ajustes.velocidad === undefined) d.ajustes.velocidad = 1;
    if (d.perfil && d.perfil.apodo === undefined) d.perfil.apodo = '';
    d.migradoDesde = 1;
  }
  const base = vacio();
  // Fase 2A: primer uso tras actualizar. diario sale de las sesiones (suma de segundos por fecha, meta 20);
  // si la racha nueva baja respecto a la vieja, se avisa una vez. No se celebra ningún día pasado.
  if (!d.diario || typeof d.diario !== 'object' || Array.isArray(d.diario)) {
    d = { ...d, diario: diarioDesdeSesiones(d.sesiones || []) };
    const vieja = rachaVieja(d.racha);
    const nueva = calcularRacha(d.diario);
    if ((d.sesiones || []).length) d.migracion2a = { vieja, nueva, fecha: hoyLocal() };
    if (nueva < vieja) d.avisoRacha = nueva;
  }
  const nuevo = {
    ...base,
    ...d,
    ajustes: ajustesMigrados(base.ajustes, d.ajustes, !!claveDe(d, 'hi.claveTts')),
    aprendizaje: { ...base.aprendizaje, ...(d.aprendizaje || {}) },
    eva: { ...base.eva, ...(d.eva || {}) },
    zuri: { ...base.zuri, ...(d.zuri || {}) },
    vocabulario: migrarVocabulario(d.vocabulario),
    lecciones: d.lecciones && typeof d.lecciones === 'object' ? { hechas: {}, enCurso: null, ...d.lecciones } : base.lecciones,
  };
  if (!nuevo.ajustes.dia3h) {
    nuevo.diario = juntarMadrugada(nuevo.diario, hoyLocal());
    nuevo.ajustes.dia3h = true;
  }
  if (!nuevo.ajustes.sinRepetidas) {
    pasarRetiradas(nuevo); // fase 7C
    nuevo.ajustes.sinRepetidas = true;
  }
  // Fase 8B: Zuri cambia de historia (ahora va a la universidad). Lo que contó antes contradiría la nueva: se aparta, no se borra.
  if (!nuevo.ajustes.zuriCampus) {
    if ((nuevo.zuri.anecdotas || []).length) nuevo.zuri = { ...nuevo.zuri, anecdotas: [], anecdotasAntes: nuevo.zuri.anecdotas };
    nuevo.ajustes.zuriCampus = true;
  }
  return nuevo;
}

let datos = cargar();
aligerar(datos);

/** Las charlas viejas guardan solo lo que se usa después (temas, nivel, minutos…): si no, en un año llenarían el teléfono. */
export function aligerar(d, dejar = 60) {
  for (const s of (d.sesiones || []).slice(0, -dejar)) {
    if (s.ligera) continue;
    if (s.resumen) s.resumen = { temas: s.resumen.temas || [], motivo: s.resumen.motivo || '' };
    delete s.frases;
    delete s.practicar;
    s.ligera = true;
  }
  return d;
}

function cargar() {
  try {
    const crudo = localStorage.getItem(LLAVE);
    if (crudo) {
      const crudoObj = JSON.parse(crudo);
      const d = migrar(crudoObj);
      if (!crudoObj.diario || !(crudoObj.ajustes && crudoObj.ajustes.zuriCampus)) localStorage.setItem(LLAVE, JSON.stringify(d)); // las migraciones (2A, 7A, 7C, 8B) se guardan al momento
      return d;
    }
    const viejo = localStorage.getItem(LLAVE_V1);
    if (viejo) {
      const d = migrar(JSON.parse(viejo));
      localStorage.setItem(LLAVE, JSON.stringify(d)); // "hi.v1" queda intacta como respaldo
      return d;
    }
    return vacio();
  } catch {
    // Lo guardado no se puede leer: se aparta una copia ANTES de empezar de cero, para poder rescatarla.
    try {
      const roto = localStorage.getItem(LLAVE);
      if (roto) localStorage.setItem(LLAVE_ROTA, roto);
    } catch {}
    return vacio();
  }
}

let avisadoEspacio = false;
/** Guarda en el teléfono. Si no queda espacio, suelta lo prescindible y reintenta; nunca tumba la pantalla. */
export function guardar() {
  try {
    localStorage.setItem(LLAVE, JSON.stringify(datos));
    return true;
  } catch {
    try {
      localStorage.removeItem('hi.diag');
      localStorage.setItem(LLAVE, JSON.stringify(datos));
      return true;
    } catch {
      if (!avisadoEspacio) (avisadoEspacio = true), window.dispatchEvent(new Event('hi-sin-espacio')); // antes fallaba en silencio
      return false;
    }
  }
}

export const db = () => datos;

// ---------- Clave ----------
export const leerClave = () => localStorage.getItem(LLAVE_CLAVE) || '';
export const guardarClave = (c) => localStorage.setItem(LLAVE_CLAVE, c.trim());
export const borrarClave = () => localStorage.removeItem(LLAVE_CLAVE);
export const modoDemo = () => datos.ajustes.demo || !leerClave();

// ---------- Respaldo automático ----------
export function leerNube() {
  try {
    const n = JSON.parse(localStorage.getItem(LLAVE_NUBE));
    return n && typeof n.codigo === 'string' ? n : null;
  } catch {
    return null;
  }
}
export function ponerNube(n) {
  try {
    n ? localStorage.setItem(LLAVE_NUBE, JSON.stringify(n)) : localStorage.removeItem(LLAVE_NUBE);
  } catch {}
}

// ---------- Perfil ----------
export function guardarPerfil(perfil) {
  datos.perfil = perfil;
  guardar();
}

/** Cómo quiere que lo llame Eva (vacío si no lo dijo). */
export const apodo = () => String((datos.perfil && datos.perfil.apodo) || '').trim();

// ---------- Errores ----------
export const norm = (s) => String(s || '').trim().toLowerCase().replace(/[.!?¿¡,]+$/g, '');

export function registrarError(c) {
  if (!c || !c.mejor) return;
  const clave = `${norm(c.categoria)}|${norm(c.mejor)}`;
  const hoy = hoyLocal();
  const ya = datos.errores.find((e) => `${norm(e.categoria)}|${norm(e.mejor)}` === clave);
  if (ya) {
    ya.veces += 1;
    ya.ultima = hoy;
    // Fase 1.8: si vuelve a salir en una charla, vuelve al repaso aunque estuviera dominado.
    ya.dominado = null;
    ya.pasoRepaso = 0;
    ya.proxima = hoy;
    ya.dijiste = c.dijiste;
    ya.por_que = c.por_que;
    if (c.tipo_explicacion) ya.explica = c.tipo_explicacion; // fase 7B: con qué explicación lo recuerdas días después
  } else {
    datos.errores.push({
      categoria: c.categoria || 'otro',
      mejor: c.mejor,
      dijiste: c.dijiste,
      por_que: c.por_que,
      importancia: c.importancia || 'media',
      explica: c.tipo_explicacion || null,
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
    datos.vocabulario.push({ en: v.en, es: v.es || '', ejemplo: v.ejemplo || '', fecha: hoy, usada: 0 });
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
  const nueva = { ...s, fecha: hoy };
  datos.sesiones.push(nueva);
  guardar();
  return nueva;
}

/** Fase 1.7: actualiza una sesión ya guardada (el reto suma tiempo al decir la versión mejorada). */
export function actualizarSesion(sesion, cambios) {
  Object.assign(sesion, cambios);
  guardar();
}

/** Fase 2A: racha = días seguidos con la meta cumplida (ver racha.js). */
export const rachaActual = () => calcularRacha(datos.diario || {});
/** Récord: la racha más larga. */
export const recordRacha = () => calcularRecord(datos.diario || {});

/** Minutos de práctica de hoy (los cuenta practica.js mientras practicas). */
export function minutosHoy() {
  const r = (datos.diario || {})[hoyLocal()];
  return Math.floor(((r && r.segundos) || 0) / 60);
}

// ---------- Nivel ----------
// Fase 7B: el nivel solo cambia con la prueba de ubicación o el examen (nivel.js). Antes subía con 3 charlas seguidas de buen
// «nivel_sesion», y 9 charlas llevaban de A1 a B2 sin dominar nada. Aquel contador (perfil.nivelRacha) ya no se usa.
export const NIVELES = ['A0', 'A1', 'A2', 'B1', 'B2'];

/** Temas de las últimas sesiones (para que Eva retome la charla). */
export function temasRecientes(n = 3) {
  const t = [];
  for (const s of [...datos.sesiones].reverse()) for (const x of (s.resumen && s.resumen.temas) || []) if (!t.includes(x)) t.push(x);
  return t.slice(0, n);
}

// ---------- Respaldo ----------
/** Llaves que NO viajan en el respaldo, con su motivo. La prueba de la fase 7A avisa si aparece una sin clasificar. */
export const NO_VIAJA = {
  'hi.diag': 'registro técnico',
  'hi.v1': 'resto de la primera versión',
  'hi.v2.ilegible': 'copia de unos datos dañados',
  'hi.modelo': 'solo para pruebas',
  'hi.urlVozEdge': 'solo para pruebas',
  'hi.urlNube': 'solo para pruebas',
  'hi.zuri.lento': 'solo de la sesión',
  'hi.intentada': 'solo de la sesión',
  'hi.actualizada': 'solo de la sesión',
};
export const SI_VIAJA = [LLAVE, ...LLAVES_CLAVES, LLAVE_ASPECTO, LLAVE_NUBE];

/** Todo lo tuyo en un texto: datos, aspecto, claves y código de respaldo. sinClaves: la copia para compartir. */
export function exportar({ sinClaves = false } = {}) {
  const claves = sinClaves ? {} : Object.fromEntries(LLAVES_CLAVES.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v));
  const aspecto = localStorage.getItem(LLAVE_ASPECTO);
  const n = !sinClaves && leerNube();
  const nube = n && n.confirmado ? { nube: { codigo: n.codigo, activo: !!n.activo } } : {};
  return JSON.stringify({ ...datos, ...(Object.keys(claves).length ? { claves } : {}), ...(aspecto ? { aspecto } : {}), ...nube, exportado: new Date().toISOString() }, null, 2);
}

export function validarRespaldo(texto) {
  let d;
  try {
    d = JSON.parse(texto);
  } catch {
    throw new Error('El archivo no es un respaldo válido (no es JSON).');
  }
  if (!d || (d.version !== 1 && d.version !== VERSION)) throw new Error(`Versión de respaldo no compatible (se esperaba 1 o ${VERSION}).`);
  if (d.diario !== undefined && (typeof d.diario !== 'object' || Array.isArray(d.diario) || d.diario === null)) throw new Error('El «diario» del respaldo no es válido.');
  for (const k of ['errores', 'vocabulario', 'sesiones']) {
    if (!Array.isArray(d[k])) throw new Error(`Al respaldo le falta «${k}».`);
  }
  return migrar(d);
}

/**
 * Deja el teléfono como dice el respaldo: primero las claves (migrar las mira), después los datos y el aspecto.
 * Luego relee lo guardado y lo compara; si algo no quedó igual, recupera lo que había y lo dice.
 * Si el archivo no trae claves o aspecto, se conservan los del teléfono.
 */
export function importar(d) {
  const { claves: _c, aspecto, exportado: _e, clave: _v, claveTts: _t, nube, ...resto } = d;
  const antes = SI_VIAJA.map((k) => [k, localStorage.getItem(k)]);
  const datosAntes = datos;
  const nuevas = LLAVES_CLAVES.map((k) => [k, claveDe(d, k)]).filter(([, v]) => v);
  const conAspecto = ['auto', 'claro', 'oscuro'].includes(aspecto);
  const pintarAspecto = (v) => (globalThis.hiTema ? globalThis.hiTema.poner(v) : localStorage.setItem(LLAVE_ASPECTO, v));
  try {
    for (const [k, v] of nuevas) localStorage.setItem(k, v);
    datos = migrar(resto);
    if (!guardar()) throw new Error('no cabe');
    if (conAspecto) pintarAspecto(aspecto);
    const a = leerNube();
    const c = nube && typeof nube.codigo === 'string' && nube.codigo;
    const n = c ? { ...(a && a.codigo === c ? a : {}), codigo: c, activo: !!nube.activo, confirmado: true, desde: hoyLocal() } : a;
    if (n) ponerNube({ ...n, espera: hoyLocal() }); // lo restaurado no pisa la copia de hoy solo con abrir la app
    const leido = JSON.parse(localStorage.getItem(LLAVE));
    const igual =
      JSON.stringify(leido) === JSON.stringify(datos) &&
      ['errores', 'vocabulario', 'sesiones'].every((k) => !Array.isArray(resto[k]) || leido[k].length === resto[k].length) &&
      nuevas.every(([k, v]) => localStorage.getItem(k) === v) &&
      (!conAspecto || localStorage.getItem(LLAVE_ASPECTO) === aspecto);
    if (!igual) throw new Error('no quedó igual');
  } catch {
    datos = datosAntes;
    // Primero se quita lo nuevo (puede haber llenado el espacio) y después se repone lo que había.
    for (const [k] of antes) localStorage.removeItem(k);
    for (const [k, v] of antes) {
      try {
        if (v !== null) localStorage.setItem(k, v);
      } catch {}
    }
    pintarAspecto(localStorage.getItem(LLAVE_ASPECTO) || 'auto');
    if (antes.find(([k]) => k === LLAVE_ASPECTO)[1] === null) localStorage.removeItem(LLAVE_ASPECTO);
    throw new Error('No se pudo traer el respaldo. Todo quedó como estaba.');
  }
}

export function borrarTodo() {
  localStorage.removeItem(LLAVE);
  localStorage.removeItem(LLAVE_V1);
  localStorage.removeItem(LLAVE_ROTA);
  borrarClave();
  localStorage.removeItem('hi.claveTts');
  ponerNube(null); // lo que ya está en internet se queda: con el código se puede traer
  datos = vacio();
}
