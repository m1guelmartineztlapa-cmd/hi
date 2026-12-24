// Fase 1.5: revisa EN EL TELÉFONO si repetiste bien la frase correcta («Say it: …»). Sin pedir nada a Gemini.
// Regla: se acepta si coincide ≥ 85 % de las palabras de la frase modelo (en orden) y además están las palabras
// que arreglan el error (las que la frase modelo tiene y tu frase original no) y no vuelve a salir la palabra que sobraba.
// Antes de comparar: minúsculas, sin puntuación, contracciones iguales («I'm» = «I am») y números en cifra
// («twenty-eight» = «28»). Las palabras que suenan igual (homofonos.js) cuentan como iguales.
import { suenaIgual } from './homofonos.js';

export const UMBRAL = 0.85;

const CONTRACCIONES = {
  "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are', "he's": 'he is', "she's": 'she is',
  "it's": 'it is', "that's": 'that is', "there's": 'there is', "what's": 'what is', "where's": 'where is', "who's": 'who is',
  "here's": 'here is', "how's": 'how is', "let's": 'let us', "i've": 'i have', "you've": 'you have', "we've": 'we have',
  "they've": 'they have', "i'll": 'i will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "we'll": 'we will',
  "they'll": 'they will', "it'll": 'it will', "i'd": 'i would', "you'd": 'you would', "he'd": 'he would', "she'd": 'she would',
  "we'd": 'we would', "they'd": 'they would', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not',
  "won't": 'will not', "wouldn't": 'would not', "can't": 'can not', cannot: 'can not', "couldn't": 'could not',
  "shouldn't": 'should not', "mustn't": 'must not', gonna: 'going to', wanna: 'want to', "o'clock": 'oclock',
};

const UNIDADES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const DECENAS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** Texto → lista de palabras normalizadas. */
export function palabras(texto) {
  const crudas = String(texto || '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/-/g, ' ')
    .match(/[a-z0-9']+/g) || [];
  const out = [];
  for (let w of crudas) {
    w = w.replace(/^'+|'+$/g, '');
    if (!w) continue;
    const exp = CONTRACCIONES[w];
    if (exp) out.push(...exp.split(' '));
    else if (/'s$/.test(w)) out.push(w.slice(0, -2)); // posesivo o «is»: se compara la palabra base
    else out.push(w.replace(/'/g, ''));
  }
  // números en palabras → cifras («twenty eight» → «28», «five» → «5»)
  const res = [];
  for (let i = 0; i < out.length; i++) {
    const w = out[i];
    if (DECENAS[w] !== undefined) {
      const u = UNIDADES.indexOf(out[i + 1]);
      if (u > 0 && u < 10) {
        res.push(String(DECENAS[w] + u));
        i++;
      } else res.push(String(DECENAS[w]));
    } else if (UNIDADES.includes(w) && w !== 'one') res.push(String(UNIDADES.indexOf(w)));
    else res.push(w);
  }
  return res;
}

// Las cifras se comparan también por cómo suenan («8» = «eight» = «ate», «4» = «four» = «for»).
const comoSuena = (w) => (/^\d+$/.test(w) && Number(w) < 20 ? UNIDADES[Number(w)] : w);
const igual = (a, b) => a === b || suenaIgual(comoSuena(a), comoSuena(b));

/** Pares (i, j) de la subsecuencia común más larga (las palabras que coinciden en orden). mismo: cuándo dos palabras valen como una. */
export function lcs(a, b, mismo = igual) {
  const n = a.length;
  const m = b.length;
  const t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = mismo(a[i], b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const pares = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (mismo(a[i], b[j])) (pares.push([i, j]), i++, j++);
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return pares;
}

/**
 * Las palabras que arreglan el error: las de la frase modelo que no están (en orden) en la frase original,
 * y las de la original que sobran (no están en la modelo). «donde»: en qué lugar de la modelo están las que faltan.
 */
export function claves(dijiste, modelo) {
  const d = palabras(dijiste);
  const m = palabras(modelo);
  const pares = lcs(m, d);
  const enM = new Set(pares.map((p) => p[0]));
  const enD = new Set(pares.map((p) => p[1]));
  const donde = m.map((_, i) => i).filter((i) => !enM.has(i));
  const faltan = donde.map((i) => m[i]);
  const sobran = d.filter((_, i) => !enD.has(i) && !m.some((x) => igual(x, d[i])));
  return { faltan, sobran, donde };
}

/**
 * ¿La repetición es buena? Devuelve {ok, parecido, faltan, sobran} para poder explicarlo en las pruebas.
 * @param intento lo que dijiste al repetir
 * @param c {dijiste, modelo, pista}
 */
export function revisar(intento, c) {
  const m = palabras(c.modelo);
  const x = palabras(intento);
  if (!m.length || !x.length) return { ok: false, parecido: 0, faltan: [], sobran: [] };
  const parecido = lcs(m, x).length / m.length;
  const k = claves(c.dijiste, c.modelo);
  // la «pista corregida»: las palabras nuevas de la frase modelo tienen que estar
  const faltan = k.faltan.filter((w) => !x.some((y) => igual(w, y)));
  // y la palabra que sobraba no puede volver a aparecer
  const sobran = k.sobran.filter((w) => x.some((y) => igual(w, y)));
  return { ok: parecido >= UMBRAL && !faltan.length && !sobran.length, parecido: +parecido.toFixed(2), faltan, sobran };
}
