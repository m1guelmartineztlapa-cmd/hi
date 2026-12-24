// Respaldo automático (fase 8A): una copia por día, cifrada aquí, en el servicio «hi-respaldo». Se carga solo al usarse.
// Del código que guardas salen tres secretos (HKDF): el nombre de tu caja, el permiso para usarla y la clave de cifrado.
// El servicio recibe los dos primeros; la clave no sale del teléfono, así que lo guardado allí no se puede leer.
import { exportar, validarRespaldo, importar, leerNube, ponerNube } from './store.js';
import { hayAlgoQueGuardar, cambiarCopias } from './respaldo.js';
import { hoyLocal } from './util.js';
import * as diag from './diag.js';

export const URL_NUBE = 'https://hi-respaldo.hi-voz.workers.dev';
const urlNube = () => localStorage.getItem('hi.urlNube') || URL_NUBE; // otra dirección, solo para pruebas
const CADA_MS = 10 * 60e3; // entre una subida y otra, como poco (salvo la primera del día)

// ---------- El código ----------
// 128 bits al azar en Crockford base32 (sin I, L, O ni U): 26 caracteres + 2 de control = 7 grupos de 4.
// Los 2 de control son un Reed-Solomon sobre GF(32): detectan cualquier error de 1 o de 2 caracteres.
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const EXP = [];
const LOG = [];
for (let i = 0, x = 1; i < 31; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 32) x ^= 37; // x⁵ + x² + 1
}
const por = (a, i) => (a ? EXP[(LOG[a] + i) % 31] : 0);
const sindromes = (s) => s.reduce((t, c, i) => t ^ por(c, i) ^ (por(c, 2 * i) << 5), 0);

export const limpiarCodigo = (t) => String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const enGrupos = (s) => s.match(/.{1,4}/g).join('-');

export function nuevoCodigo() {
  const datos = [];
  let acc = 0;
  let n = 0;
  for (const x of crypto.getRandomValues(new Uint8Array(16))) {
    acc = (acc << 8) | x;
    n += 8;
    while (n >= 5) datos.push((acc >> (n -= 5)) & 31);
    acc &= (1 << n) - 1;
  }
  datos.push((acc << (5 - n)) & 31);
  for (let k = 0; k < 1024; k++) {
    const todo = [...datos, k >> 5, k & 31];
    if (!sindromes(todo)) return enGrupos(todo.map((v) => ALFABETO[v]).join(''));
  }
  throw new Error('no se pudo crear el código');
}

/** Los 16 bytes de un código bien escrito. Se comprueba sin internet. */
export function leerCodigo(texto) {
  const s = limpiarCodigo(texto);
  if (s.length !== 28) throw new Error(`El código tiene 28 letras y números (7 grupos de 4). Aquí hay ${s.length}.`);
  const v = [...s].map((c) => ALFABETO.indexOf(c));
  if (v.includes(-1) || sindromes(v) || v[25] & 3) throw new Error('Ese código tiene un error. Revísalo letra por letra.');
  const bytes = new Uint8Array(16);
  let acc = 0;
  let n = 0;
  let i = 0;
  for (const x of v.slice(0, 26)) {
    acc = (acc << 5) | x;
    n += 5;
    if (n >= 8) bytes[i++] = (acc >> (n -= 8)) & 255;
    acc &= (1 << n) - 1;
  }
  return bytes;
}

// ---------- Claves y cifrado ----------
const utf8 = (t) => new TextEncoder().encode(t);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function derivar(bytes) {
  const base = await crypto.subtle.importKey('raw', bytes, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const hkdf = (para) => ({ name: 'HKDF', hash: 'SHA-256', salt: utf8('hi-respaldo-v1'), info: utf8(para) });
  return {
    id: hex(await crypto.subtle.deriveBits(hkdf('id'), base, 128)),
    permiso: hex(await crypto.subtle.deriveBits(hkdf('permiso'), base, 256)),
    clave: await crypto.subtle.deriveKey(hkdf('cifrado'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  };
}

const pasarPor = async (bytes, tubo) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(tubo)).arrayBuffer());

// Una copia: [versión 1][marcas: 1 = comprimida][IV de 12 bytes, nuevo cada vez][AES-GCM de 256 bits]
export async function cifrar(texto, clave) {
  let claro = utf8(texto);
  const comprime = typeof CompressionStream === 'function';
  if (comprime) claro = await pasarPor(claro, new CompressionStream('gzip'));
  const cabeza = new Uint8Array([1, comprime ? 1 : 0]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cabeza }, clave, claro));
  const todo = new Uint8Array(14 + cifrado.length);
  todo.set(cabeza);
  todo.set(iv, 2);
  todo.set(cifrado, 14);
  return todo;
}

export async function descifrar(bytes, clave) {
  let claro;
  try {
    if (bytes[0] !== 1) throw new Error('formato');
    claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(2, 14), additionalData: bytes.slice(0, 2) }, clave, bytes.slice(14)));
  } catch {
    throw new Error('Esa copia está dañada y no se puede abrir. No se cambió nada.');
  }
  if (bytes[1] & 1) {
    if (typeof DecompressionStream !== 'function') throw new Error('Este teléfono es muy antiguo para abrir la copia: actualiza iOS.');
    claro = await pasarPor(claro, new DecompressionStream('gzip'));
  }
  return new TextDecoder().decode(claro);
}

// ---------- El servicio ----------
async function pedir(metodo, ruta, { id, permiso }, { cuerpo, dia } = {}) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 30000);
  try {
    const r = await fetch(urlNube() + ruta, {
      method: metodo,
      body: cuerpo,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: corte.signal,
      headers: { 'X-Caja': id, 'X-Permiso': permiso, ...(dia ? { 'X-Dia': dia } : {}), ...(cuerpo ? { 'Content-Type': 'application/octet-stream' } : {}) },
    });
    return { ok: r.ok, estado: r.status, datos: new Uint8Array(await r.arrayBuffer()) };
  } catch (e) {
    diag.registrar('respaldo automático: sin respuesta del servicio', { error: e });
    throw new Error(navigator.onLine === false ? 'Sin internet. Conéctate y vuelve a intentarlo.' : 'No se pudo conectar. Inténtalo más tarde.');
  } finally {
    clearTimeout(reloj);
  }
}
const leerJson = (r) => JSON.parse(new TextDecoder().decode(r.datos));

// ---------- Subir ----------
/** Lo que cuenta como «hubo cambios»: tus datos sin la fecha en que se empaquetaron. */
async function huellaDe(texto) {
  const d = JSON.parse(texto);
  delete d.exportado;
  return hex(await crypto.subtle.digest('SHA-256', utf8(JSON.stringify(d))));
}

let subiendo = null;
/** Sube la copia de hoy. Devuelve 'ok', 'nada' (apagado o sin datos) o el motivo del fallo. Nunca lanza. */
export function subir(aMedias) {
  return (subiendo ||= hacerSubida(aMedias).finally(() => (subiendo = null)));
}

async function hacerSubida(aMedias) {
  const n = leerNube();
  if (!n || !n.activo || !hayAlgoQueGuardar()) return 'nada';
  const apuntar = (cambios) => {
    const ahora = leerNube();
    if (ahora && ahora.codigo === n.codigo) ponerNube({ ...ahora, ...cambios }); // si lo borraste mientras subía, no vuelve
  };
  const fallo = (motivo) => (apuntar({ fallo: motivo }), motivo);
  if (navigator.onLine === false) return fallo('red');
  try {
    const secretos = await derivar(leerCodigo(n.codigo));
    const hoy = hoyLocal();
    const texto = exportar();
    const huella = await huellaDe(texto);
    const r = await pedir('PUT', '/copias', secretos, { cuerpo: await cifrar(texto, secretos.clave), dia: hoy });
    if (!r.ok) {
      diag.registrar('respaldo automático: el servicio no guardó la copia', { detalle: `estado ${r.estado}` });
      // 429: hoy ya se guardó 20 veces; la copia de hoy está ahí, no es un fallo.
      if (r.estado === 429) return apuntar({ fallo: null }), 'tope';
      return fallo(r.estado === 413 ? 'grande' : r.estado === 507 ? 'lleno' : 'servicio');
    }
    apuntar({ ultima: hoy, cuando: new Date().toISOString(), huella, fallo: null, espera: null, aMedias: !!aMedias });
    return 'ok';
  } catch (e) {
    diag.registrar('respaldo automático: no se pudo subir', { error: e });
    return fallo('red');
  }
}

/** ¿Hay cambios sin subir y ya pasaron los 10 minutos? Con `yaToca` no se espera. */
async function pendiente(n, yaToca) {
  if (!yaToca && n.cuando && Date.now() - Date.parse(n.cuando) < CADA_MS) return false;
  return !n.huella || (await huellaDe(exportar())) !== n.huella;
}

// `aMedias`: la app está en una práctica sin terminar.
/** Al abrir la app (o volver a ella): la copia del día, o lo que quedó sin subir. El día que restauras espera a que practiques. */
export async function alAbrir(aMedias) {
  await subiendo;
  const n = leerNube();
  if (!n || !n.activo || n.espera === hoyLocal()) return 'nada';
  return n.ultima !== hoyLocal() || (await pendiente(n)) ? subir(aMedias) : 'nada';
}

/** Al terminar una práctica. Si la última copia salió a media práctica, no espera los 10 minutos. */
export async function trasPractica(aMedias) {
  await subiendo;
  const n = leerNube();
  return n && n.activo && (await pendiente(n, n.aMedias)) ? subir(aMedias) : 'nada';
}

// ---------- Recuperar y borrar ----------
/** Con el código: tus secretos y las fechas guardadas, de la más nueva a la más vieja. */
export async function buscarCopias(codigo) {
  const secretos = await derivar(leerCodigo(codigo));
  const r = await pedir('GET', '/copias', secretos);
  if (r.estado === 404) throw new Error('No hay copias para ese código.');
  if (!r.ok) throw new Error('El servicio no respondió bien. Inténtalo más tarde.');
  return { secretos, copias: leerJson(r).copias };
}

/** Descarga y abre la copia de un día. No cambia nada en el teléfono. */
export async function abrirCopia(secretos, dia) {
  const r = await pedir('GET', `/copias/${dia}`, secretos);
  if (!r.ok) throw new Error('No se pudo traer esa copia. Inténtalo más tarde.');
  return validarRespaldo(await descifrar(r.datos, secretos.clave));
}

/** Deja el teléfono como dice la copia y sigue respaldando con el mismo código (salvo que tuvieras el respaldo apagado). */
export function recuperar(datos, codigo, dia) {
  const antes = leerNube();
  importar(datos);
  const hoy = hoyLocal();
  ponerNube({ codigo: enGrupos(limpiarCodigo(codigo)), activo: !(antes && antes.confirmado && !antes.activo), confirmado: true, desde: hoy, ultima: dia, cuando: datos.exportado, espera: hoy });
}

/** Borra la caja de internet y olvida el código. Si no se pudo borrar, no cambia nada. */
export async function borrarCopiasNube() {
  const n = leerNube();
  if (!n) return;
  const r = await pedir('DELETE', '/copias', await derivar(leerCodigo(n.codigo)));
  if (!r.ok) throw new Error('No se pudo borrar. Inténtalo más tarde.');
  ponerNube(null);
  await cambiarCopias((d) => d.nube && delete d.nube); // las copias internas tampoco lo vuelven a encender
}
