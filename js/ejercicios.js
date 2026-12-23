// Fase 7C: el banco de ejercicios de A1 y A2, y «Ya me lo sé». Se carga al usarlo, no al abrir la app.
// Cada lección trae 5 huecos y 4 frases; aquí se le suman 7 huecos y 8 frases (24 en total), siempre detrás: tu historial se
// guarda por posición («a2-04.h5» es el primer hueco nuevo). En ejercicios-a1.js y ejercicios-a2.js, por estructura:
//   p: por qué está mal cada opción mala de los 5 huecos de la lección, [mala1, mala2]
//   v: otras maneras buenas de decir las 4 frases de la lección, { posición: 'frase' }
//   n: una pista para alguna de esas 4 frases, { posición: 'pista' }
//   h: huecos nuevos [frase con ___, buena, mala1, mala2, por qué no la 1, por qué no la 2, pista]
//   f: frases nuevas [inglés, español, pista]
// En las frases, (a|b) son maneras igual de buenas y (a|) es algo que puede ir o no ir. La primera es la que se enseña.
import { MAS_A1 } from './ejercicios-a1.js';
import { MAS_A2 } from './ejercicios-a2.js';
import { rellenar } from './lecciones.js';

const MAS = { ...MAS_A1, ...MAS_A2 };

/** «(a|b) c» → ['a c', 'b c']: todas las maneras aceptadas de decirlo. */
export function expandir(t) {
  const m = /\(([^()]*\|[^()]*)\)/.exec(t);
  return m ? m[1].split('|').flatMap((x) => expandir(t.slice(0, m.index) + x + t.slice(m.index + m[0].length))) : [t.replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim()];
}

// En las lecciones de «have + participio», «she's been» es «she has been»: valen las dos.
const conHas = /^(?:a2-1[567]|b1-17|b2-06)$/;
const HAS = /\b(he|she|it)'s (?=(?:never |always |already |just )?(?:been|said|seen|lost|had|known|gone|met|read|written|left|found|[a-z]+ed)\b)/gi;

const hechos = {};
/** Todos los ejercicios de una lección, con el porqué de cada opción mala (porques) y las respuestas que valen (vale). */
export function completa(l) {
  if (hechos[l.id]) return hechos[l.id];
  const m = MAS[l.id] || { p: [], v: {}, h: [], f: [] };
  const porques = (mal, por) => por && { [mal[0]]: por[0], [mal[1]]: por[1] };
  const frase = (en, es, pista) => { const vale = [...new Set([].concat(en).flatMap(expandir).flatMap((t) => (conHas.test(l.id) ? [t, t.replace(HAS, '$1 has ')] : [t])))]; return { en: vale[0], es, vale, pista: pista || '' }; };
  return (hechos[l.id] = {
    huecos: [
      ...l.huecos.map((x, i) => ({ ...x, porques: porques(x.opciones.slice(1), m.p[i]) })),
      ...m.h.map(([t, bien, mal1, mal2, por1, por2, pista]) => ({ t, opciones: [bien, mal1, mal2], porque: '', porques: porques([mal1, mal2], [por1, por2]), pista: pista || '' })),
    ],
    frases: [...l.frases.map((x, i) => frase([x.en, ...[].concat(m.v[i] || [])], x.es, (m.n || {})[i])), ...m.f.map((x) => frase(...x))],
  });
}

/**
 * «Ya me lo sé»: las 5 preguntas de una lección. Cada intento empieza por otras y ninguna frase sale dos veces: si saliera
 * como hueco y como traducción, la primera daría la respuesta de la segunda.
 */
export function preguntasDe(l, intento = 0) {
  const { huecos, frases } = completa(l);
  const gira = (lista, n) => [...lista.slice(n % lista.length), ...lista.slice(0, n % lista.length)];
  const plana = (t) => t.toLowerCase().replace(/[^a-z' ]/g, '').trim();
  // Primero las frases más cortas: tienen menos maneras de decirse.
  const fs = gira(frases.map((x, i) => ({ id: `${l.id}:f${i}`, tema: l.id, tipo: 'frase', es: x.es, en: x.vale, pista: x.pista })).sort((a, b) => a.en[0].length - b.en[0].length), intento * 2);
  const hs = gira(huecos.map((x, i) => ({ id: `${l.id}:h${i}`, tema: l.id, tipo: 'hueco', t: x.t, opciones: x.opciones, pista: x.pista, completa: rellenar(x.t, x.opciones[0]) })), intento * 3);
  const pares = fs.flatMap((a, i) => fs.slice(i + 1).map((b) => [a, b]));
  const libres = (par) => hs.filter((x) => !par.some((f) => plana(f.en[0]) === plana(x.completa)));
  const par = pares.find((p) => libres(p).length >= 3) || pares[0];
  return [...[...libres(par), ...hs].slice(0, 3), ...par];
}
