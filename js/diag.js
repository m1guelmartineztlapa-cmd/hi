// Diagnóstico: guarda las últimas 30 cosas que pasaron (sobre todo errores de voz y micrófono)
// para poder ver qué falló en el iPhone. Nunca guarda la clave. No entra en el respaldo.
const LLAVE = 'hi.diag';
const MAX = 30;

export const estado = { audioContext: 'sin crear', vozOnstart: null };

export function leer() {
  try {
    return JSON.parse(localStorage.getItem(LLAVE) || '[]');
  } catch {
    return [];
  }
}

export function registrar(paso, info = {}) {
  const e = info.error;
  const entrada = {
    hora: new Date().toLocaleTimeString('es', { hour12: false }),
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
  const lista = leer();
  lista.push(JSON.parse(texto));
  try {
    localStorage.setItem(LLAVE, JSON.stringify(lista.slice(-MAX)));
  } catch {}
  return entrada;
}

function vocesEnUs() {
  try {
    return window.speechSynthesis.getVoices().filter((v) => /^en[-_]US/i.test(v.lang)).length;
  } catch {
    return 0;
  }
}

export function textoParaCopiar() {
  const cab = {
    app: 'hi fase 1.2',
    userAgent: navigator.userAgent,
    instalada: window.matchMedia && window.matchMedia('(display-mode: standalone)').matches,
    voces_en_us: (window.speechSynthesis ? window.speechSynthesis.getVoices() : []).filter((v) => /^en[-_]US/i.test(v.lang)).map((v) => v.name),
    audioContext: estado.audioContext,
    voz_onstart: estado.vozOnstart,
  };
  return `${JSON.stringify(cab, null, 1)}\n${leer().map((x) => JSON.stringify(x)).join('\n')}`;
}

export function borrar() {
  localStorage.removeItem(LLAVE);
}
