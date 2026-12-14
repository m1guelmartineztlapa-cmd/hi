// Fase 1.7: pronunciación por palabra.
// Sin Azure (lo normal): «¿te entendió el teléfono?». Se compara la frase que tenías que decir con lo que
// reconoció el teléfono: verde = la oyó, ámbar = oyó otra que suena igual o casi (ship → sheep), rojo = no la oyó.
// No es una nota por sonido: es inteligibilidad, y así se dice en pantalla.
// Con Azure (opcional, apagado): la nota 0-100 de cada palabra que da Microsoft, pedida a través del Worker.
import { palabras } from './repeticion.js';
import { suenaIgual } from './homofonos.js';

const UNIDADES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const comoSuena = (w) => (/^\d+$/.test(w) && Number(w) < 20 ? UNIDADES[Number(w)] : w);
/** 2 = idéntica, 1 = suena igual o casi, 0 = distinta. */
function parecido(a, b) {
  if (a === b || comoSuena(a) === comoSuena(b)) return 2;
  return suenaIgual(comoSuena(a), comoSuena(b)) ? 1 : 0;
}

/**
 * Colorea la frase modelo según lo que entendió el teléfono.
 * Devuelve {palabras: [{texto, estado: 'bien'|'parecida'|'falta'|'neutra', oida}], bien, total, porcentaje}.
 */
export function alinear(modelo, intento) {
  const tokens = String(modelo || '').split(/\s+/).filter(Boolean);
  const m = []; // partes normalizadas con el índice de su palabra
  tokens.forEach((t, i) => palabras(t).forEach((p) => m.push({ p, i })));
  const x = palabras(intento);
  const n = m.length;
  const k = x.length;
  // Subsecuencia común más larga (las coincidencias exactas pesan más que las parecidas).
  const t = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = k - 1; j >= 0; j--) {
      const s = parecido(m[i].p, x[j]);
      t[i][j] = Math.max(s ? t[i + 1][j + 1] + s : 0, t[i + 1][j], t[i][j + 1]);
    }
  const tipo = new Array(n).fill(0);
  const oida = new Array(n).fill(null);
  let i = 0;
  let j = 0;
  while (i < n && j < k) {
    const s = parecido(m[i].p, x[j]);
    if (s && t[i][j] === t[i + 1][j + 1] + s) (tipo[i] = s, (oida[i] = x[j]), i++, j++);
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  const res = tokens.map((texto, ti) => {
    const idx = m.map((x2, q) => (x2.i === ti ? q : -1)).filter((q) => q >= 0);
    if (!idx.length) return { texto, estado: 'neutra', oida: null };
    if (idx.every((q) => tipo[q] === 2)) return { texto, estado: 'bien', oida: null };
    if (idx.every((q) => tipo[q] >= 1)) return { texto, estado: 'parecida', oida: idx.map((q) => oida[q]).join(' ') };
    return { texto, estado: 'falta', oida: null };
  });
  return resumen(res);
}

function resumen(res) {
  const contadas = res.filter((r) => r.estado !== 'neutra');
  const bien = contadas.filter((r) => r.estado === 'bien').length;
  return { palabras: res, bien, total: contadas.length, porcentaje: contadas.length ? Math.round((bien / contadas.length) * 100) : 0 };
}

/** Las palabras para practicar (rojas y ámbar), limpias y sin repetir. */
export function paraPracticar(resultado) {
  const out = [];
  for (const r of (resultado && resultado.palabras) || []) {
    if (r.estado !== 'falta' && r.estado !== 'parecida') continue;
    const w = r.texto.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '');
    if (w && !out.some((o) => o.palabra.toLowerCase() === w.toLowerCase())) out.push({ palabra: w, estado: r.estado, oida: r.oida });
  }
  return out;
}

// ---------- Azure (opcional; apagado por defecto) ----------
export const NOTA_BIEN = 80;
export const NOTA_CASI = 60;

/**
 * Pide al Worker la nota de Azure. Devuelve null si no está configurado (501) o falla: la app sigue con alinear().
 * @param urlBase la del Worker de voz (termina en «/»)
 */
export async function evaluarAzure(urlBase, base64Wav, referencia, { espera = 8000 } = {}) {
  if (!urlBase || !base64Wav || !referencia) return null;
  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), espera);
  try {
    const r = await fetch(`${urlBase.replace(/\/?$/, '/')}pronunciacion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: base64Wav, referencia: String(referencia).slice(0, 300) }),
      signal: ctrl.signal,
    });
    if (!r.ok) return { error: r.status };
    const d = await r.json();
    return Array.isArray(d.palabras) ? d : { error: 'formato' };
  } catch (e) {
    return { error: ctrl.signal.aborted ? 'tiempo' : 'red' };
  } finally {
    clearTimeout(reloj);
  }
}

/** Colorea la frase modelo con las notas de Azure (en orden). Las que Azure marca «Omission» van en rojo. */
export function alinearAzure(modelo, az) {
  const tokens = String(modelo || '').split(/\s+/).filter(Boolean);
  const notas = (az.palabras || []).filter((p) => p && p.error !== 'Insertion');
  let q = 0;
  const res = tokens.map((texto) => {
    if (!palabras(texto).length) return { texto, estado: 'neutra' };
    const p = notas[q++];
    if (!p) return { texto, estado: 'falta' };
    const nota = Math.round(Number(p.precision) || 0);
    const estado = p.error === 'Omission' ? 'falta' : nota >= NOTA_BIEN ? 'bien' : nota >= NOTA_CASI ? 'parecida' : 'falta';
    const peor = (p.fonemas || []).filter((f) => Number(f.precision) < NOTA_CASI).map((f) => f.fonema);
    return { texto, estado, nota, sonidos: peor };
  });
  return { ...resumen(res), azure: { precision: az.precision, fluidez: az.fluidez, completitud: az.completitud } };
}
