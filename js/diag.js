import { VERSION } from './version.js';

// Diagnóstico: guarda las últimas 30 cosas que pasaron (sobre todo errores de voz y micrófono)
// para poder ver qué falló en el iPhone. Nunca guarda la clave. No entra en el respaldo.
const LLAVE = 'hi.diag';
const MAX = 30;

export const estado = { audioContext: 'sin crear', vozOnstart: null };

let lista = null; // en memoria: apuntar no obliga a releer el almacén cada vez
export function leer() {
  if (lista) return lista;
  try {
    lista = JSON.parse(localStorage.getItem(LLAVE) || '[]');
  } catch {
    lista = [];
  }
  return (lista = Array.isArray(lista) ? lista : []);
}

// Fase 3B: la hora a mano (H:MM:SS, como «es» de 24 h). toLocaleTimeString tardaba ~180 ms la primera vez con CPU lenta
// (carga los datos del idioma) y frenaba la primera apertura de Perfil.
const horaCorta = (d = new Date()) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;

export function registrar(paso, info = {}) {
  const e = info.error;
  const entrada = {
    hora: horaCorta(),
    paso,
    ...(e ? { error_name: e.name || 'Error', error_message: String(e.message || e).slice(0, 300) } : {}),
    ...(info.detalle ? { detalle: String(info.detalle).slice(0, 300) } : {}),
    audioContext: estado.audioContext,
    voz_onstart: estado.vozOnstart,
    voces_en_us: vocesEnUs(),
  };
  let texto = JSON.stringify(entrada);
  for (const llave of ['hi.clave', 'hi.claveTts']) {
    const clave = localStorage.getItem(llave);
    if (clave && clave.length > 6) texto = texto.split(clave).join('[clave oculta]');
  }
  lista = [...leer(), JSON.parse(texto)].slice(-MAX);
  try {
    localStorage.setItem(LLAVE, JSON.stringify(lista));
  } catch {}
  return entrada;
}

let voces = { n: 0, hasta: 0 };
function vocesEnUs() {
  if (Date.now() < voces.hasta) return voces.n;
  try {
    voces = { n: contarVoces(), hasta: Date.now() + 10000 };
  } catch {
    return 0;
  }
  return voces.n;
}
function contarVoces() {
  return window.speechSynthesis.getVoices().filter((v) => /^en[-_]US/i.test(v.lang)).length;
}

export function textoParaCopiar() {
  const cab = {
    app: `hi ${VERSION}`,
    userAgent: navigator.userAgent,
    instalada: window.matchMedia && window.matchMedia('(display-mode: standalone)').matches,
    voces_en_us: (window.speechSynthesis ? window.speechSynthesis.getVoices() : []).filter((v) => /^en[-_]US/i.test(v.lang)).map((v) => v.name),
    audioContext: estado.audioContext,
    voz_onstart: estado.vozOnstart,
  };
  return `${JSON.stringify(cab, null, 1)}\n${leer().map((x) => JSON.stringify(x)).join('\n')}`;
}

export function borrar() {
  lista = [];
  localStorage.removeItem(LLAVE);
}
