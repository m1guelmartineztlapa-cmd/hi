// Tus datos viven solo en este teléfono. Dos redes, sin que tengas que acordarte:
// 1) Copia interna automática: una al día (se conservan 3) en otro almacén del navegador. Si los datos se dañan o se
//    pierden, la bienvenida ofrece recuperarlos. No protege si borras la app: para eso está el respaldo fuera del teléfono.
// 2) Respaldo fuera: Inicio te lo recuerda cada 14 días y se guarda con dos toques (Archivos, iCloud…). Lleva todo,
//    claves incluidas, para que al traerlo no haya que configurar nada. Aparte hay una copia sin claves, para compartir.
import { h, aviso, hoyLocal } from './util.js';
import { db, guardar, exportar, validarRespaldo, importar, leerNube } from './store.js';
import { sumarDias } from './racha.js';
import * as diag from './diag.js';

export const CADA_DIAS = 14;
const GUARDAR = 3;

// ---------- Copia interna ----------
const abrir = () =>
  new Promise((ok, mal) => {
    const p = indexedDB.open('hi-copias', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('copias');
    p.onsuccess = () => ok(p.result);
    p.onerror = () => mal(p.error);
  });
async function conCopias(modo, fn) {
  const bd = await abrir();
  try {
    return await new Promise((ok, mal) => {
      const t = bd.transaction('copias', modo);
      let r;
      fn(t.objectStore('copias'), (x) => (r = x));
      t.oncomplete = () => ok(r);
      t.onerror = t.onabort = () => mal(t.error);
    });
  } finally {
    bd.close();
  }
}

/** Una vez al día, al abrir la app. Nunca guarda un perfil vacío encima de una copia buena. */
export async function copiaInterna() {
  if (!db().perfil || !db().perfil.listo) return false;
  const hoy = hoyLocal();
  try {
    return await conCopias('readwrite', (c, dar) => {
      const llaves = c.getAllKeys();
      llaves.onsuccess = () => {
        if (llaves.result.includes(hoy)) return dar(false);
        c.put(exportar(), hoy);
        for (const k of [...llaves.result, hoy].sort().slice(0, -GUARDAR)) c.delete(k);
        dar(true);
      };
    });
  } catch (e) {
    diag.registrar('copia interna: no se pudo guardar', { error: e });
    return false;
  }
}

/** La copia interna más reciente que se pueda leer: { fecha, datos } o null. */
export async function ultimaCopia() {
  try {
    const todas = await conCopias('readonly', (c, dar) => {
      const out = [];
      c.openCursor(null, 'prev').onsuccess = (e) => {
        const x = e.target.result;
        if (!x) return dar(out);
        out.push([x.key, x.value]);
        x.continue();
      };
    });
    for (const [fecha, texto] of todas || []) {
      try {
        const datos = validarRespaldo(texto);
        if (datos.perfil && datos.perfil.listo) return { fecha, datos };
      } catch {}
    }
  } catch {}
  return null;
}

export const borrarCopias = () => conCopias('readwrite', (c) => c.clear()).catch(() => {});

/** Corrige las copias internas; `cambia` devuelve true si tocó la copia. */
export const cambiarCopias = (cambia) =>
  conCopias('readwrite', (c) => {
    c.openCursor().onsuccess = (e) => {
      const x = e.target.result;
      if (!x) return;
      try {
        const d = JSON.parse(x.value);
        if (cambia(d)) x.update(JSON.stringify(d, null, 2));
      } catch {}
      x.continue();
    };
  }).catch(() => {});

/** Al borrar una clave, también sale de las copias internas. */
export const quitarClaveDeCopias = (llave) => cambiarCopias((d) => d.claves && d.claves[llave] && delete d.claves[llave]);

/** En la bienvenida: si hay una copia interna, un botón para recuperarla. */
export function botonRecuperar(alRecuperar) {
  const caja = h('div', { id: 'recuperar', hidden: true });
  ultimaCopia().then((c) => {
    if (!c) return;
    const dia = new Date(`${c.fecha}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
    caja.hidden = false;
    caja.append(h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', onclick: () => {
      try {
        importar(c.datos);
        aviso('Listo: recuperé tus datos.');
        alRecuperar();
      } catch (e) {
        aviso(e.message, 5000);
      }
    } }, `Recuperar mis datos del ${dia}`));
  });
  return caja;
}

// ---------- Respaldo fuera del teléfono ----------
export function diasSinRespaldo(hoy = hoyLocal()) {
  const desde = db().ajustes.ultimoRespaldo || (db().sesiones[0] && db().sesiones[0].fecha);
  return desde ? Math.round((new Date(`${hoy}T12:00:00`) - new Date(`${desde}T12:00:00`)) / 864e5) : 0;
}
/** Días desde la última copia automática (o desde que la encendiste). */
export const diasSinSubir = (n, hoy = hoyLocal()) => {
  const d = n && (n.ultima || n.desde);
  return d ? Math.round((new Date(`${hoy}T12:00:00`) - new Date(`${d}T12:00:00`)) / 864e5) : 0;
};
/** Un perfil vacío no se sube (ni se anima a respaldarlo). */
export function hayAlgoQueGuardar() {
  const d = db();
  return !!(d.perfil && d.perfil.listo) && !!(d.sesiones.length || d.errores.length || d.vocabulario.length || Object.keys(d.lecciones.hechas || {}).length || Object.values(d.diario || {}).some((x) => x.segundos > 0));
}
export function tocaRespaldo(hoy = hoyLocal()) {
  const a = db().ajustes;
  const n = leerNube();
  if (n && n.activo && n.ultima && diasSinSubir(n, hoy) <= 7) return false; // ya está fuera del teléfono
  if (a.respaldoPospuesto && a.respaldoPospuesto > hoy) return false;
  return db().sesiones.length > 0 && diasSinRespaldo(hoy) >= CADA_DIAS;
}
export const posponer = () => ((db().ajustes.respaldoPospuesto = sumarDias(hoyLocal(), 7)), guardar());

/**
 * Abre «Compartir» del iPhone con el archivo; donde no se pueda, lo descarga. Devuelve true si se guardó.
 * sinClaves: copia para compartir (no cuenta como tu respaldo).
 */
export async function sacarRespaldo({ sinClaves = false } = {}) {
  const a = db().ajustes;
  const antes = { ultimoRespaldo: a.ultimoRespaldo, respaldoPospuesto: a.respaldoPospuesto };
  // La fecha se apunta antes de crear el archivo para que viaje dentro; si cancelas, se deshace.
  if (!sinClaves) {
    a.ultimoRespaldo = hoyLocal();
    delete a.respaldoPospuesto;
  }
  const deshacer = () => {
    for (const [k, v] of Object.entries(antes)) v === undefined ? delete db().ajustes[k] : (db().ajustes[k] = v);
    guardar();
  };
  const nombre = `hi-respaldo-${sinClaves ? 'sin-claves-' : ''}${hoyLocal()}.json`;
  const texto = exportar({ sinClaves });
  const archivo = new File([texto], nombre, { type: 'application/json' });
  const tactil = matchMedia('(pointer: coarse)').matches;
  if (tactil && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo] });
      guardar();
      return true;
    } catch (e) {
      if (e && e.name === 'AbortError') {
        deshacer(); // cerraste la hoja sin guardarlo: sigue pendiente
        return false;
      }
      diag.registrar('respaldo: compartir falló, se descarga', { error: e });
    }
  }
  const enlace = h('a', { href: URL.createObjectURL(new Blob([texto], { type: 'application/json' })), download: nombre });
  document.body.append(enlace);
  enlace.click();
  setTimeout(() => (URL.revokeObjectURL(enlace.href), enlace.remove()), 1000);
  guardar();
  return true;

}
