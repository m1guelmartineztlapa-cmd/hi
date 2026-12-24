// Fase 1.4: red de seguridad para la aclaración «Did you mean…?».
// Cuando hablaste (no tecleaste) y la «corrección» de Eva solo cambia una palabra por otra que SUENA igual
// (eight → ate, for → four, pear → pair), el error no es tuyo: fue el reconocimiento del teléfono.
// Entonces la app no lo cuenta como error (ni repaso ni frase del día) y lo muestra como aclaración.
// Sin peticiones extra: es una lista fija de pares que suenan igual o casi igual en inglés.

const PARES = [
  ['ate', 'eight'], ['four', 'for'], ['two', 'to'], ['too', 'to'], ['two', 'too'], ['weight', 'wait'], ['pair', 'pear'],
  ['pair', 'pare'], ['beach', 'bitch'], ['sheet', 'shit'], ['walk', 'wok'], ['walk', 'work'], ['beans', 'bins'], ['buy', 'by'],
  ['buy', 'bye'], ['know', 'no'], ['knew', 'new'], ['right', 'write'], ['meet', 'meat'], ['week', 'weak'], ['see', 'sea'],
  ['here', 'hear'], ['there', 'their'], ['there', "they're"], ['your', "you're"], ['its', "it's"], ['one', 'won'],
  ['son', 'sun'], ['flour', 'flower'], ['our', 'hour'], ['not', 'knot'], ['rode', 'road'], ['made', 'maid'], ['mail', 'male'],
  ['piece', 'peace'], ['plane', 'plain'], ['read', 'red'], ['sale', 'sail'], ['where', 'wear'], ['which', 'witch'],
  ['whole', 'hole'], ['aunt', 'ant'], ['soup', 'soap'], ['ship', 'sheep'], ['leave', 'live'], ['seat', 'sit'], ['full', 'fool'],
  ['bad', 'bed'], ['fifteen', 'fifty'], ['thirteen', 'thirty'], ['eye', 'i'], ['would', 'wood'], ['week', 'wick'],
  ['night', 'knight'], ['weather', 'whether'], ['brake', 'break'], ['steal', 'steel'], ['tail', 'tale'], ['wait', 'weight'],
  ['dear', 'deer'], ['cell', 'sell'], ['sent', 'cent'], ['heard', 'herd'], ['pain', 'pane'], ['fair', 'fare'], ['bear', 'bare'],
  ['allowed', 'aloud'], ['eight', 'ate'], ['bored', 'board'], ['cheap', 'chip'], ['feel', 'fill'], ['wine', 'whine'],
];
const MAPA = new Map();
for (const [a, b] of PARES) {
  for (const [x, y] of [[a, b], [b, a]]) {
    if (!MAPA.has(x)) MAPA.set(x, new Set());
    MAPA.get(x).add(y);
  }
}

const solo = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const palabras = (s) => String(s || '').toLowerCase().replace(/[’']/g, "'").match(/[a-z']+/g) || [];

/**
 * Si «mejor» sale de «dijiste» cambiando UNA palabra por otra que suena igual, devuelve {de, a}; si no, null.
 * Se permite que «mejor» añada una -s (lift wait → lift weights) y diferencias de espacios o apóstrofos
 * (for o clock → four o'clock). Cualquier otro cambio (verbo, orden, palabras de más) = error real.
 */
export function cambioPorSonido(dijiste, mejor) {
  const objetivo = solo(mejor);
  if (!objetivo || solo(dijiste) === objetivo) return null;
  const ps = palabras(dijiste);
  for (let i = 0; i < ps.length; i++) {
    const alternativas = MAPA.get(ps[i]);
    if (!alternativas) continue;
    for (const alt of alternativas) {
      const otra = [...ps.slice(0, i), alt, ...ps.slice(i + 1)];
      for (const variante of [otra, [...ps.slice(0, i), `${alt}s`, ...ps.slice(i + 1)]]) {
        const v = solo(variante.join(' '));
        // «mejor» puede ser solo el trozo corregido («at four o'clock») o la frase entera.
        if (v === objetivo || (objetivo.length >= 4 && v.includes(objetivo) && objetivo.includes(solo(variante[i])))) {
          return { de: ps[i], a: variante[i] };
        }
      }
    }
  }
  // Fase 8B: la frase modelo arregla todo a la vez. Si cambian varias palabras y TODAS suenan igual que las que dijiste
  // («I eight too tacos» → «I ate two tacos»), también fue el teléfono; con una sola que no, es un error de verdad.
  const ms = palabras(mejor);
  if (ms.length !== ps.length) return null;
  const otras = ps.map((p, i) => [p, ms[i]]).filter(([p, m]) => p !== m);
  if (otras.length < 2 || !otras.every(([p, m]) => suenaIgual(p, m))) return null;
  return { de: otras.map((x) => x[0]).join(' / '), a: otras.map((x) => x[1]).join(' / ') };
}

/** Fase 1.5: ¿dos palabras suenan igual (o son la misma)? Lo usa la revisión de la repetición. */
export function suenaIgual(a, b) {
  const x = String(a || '').toLowerCase();
  const y = String(b || '').toLowerCase();
  return x === y || !!(MAPA.get(x) && MAPA.get(x).has(y));
}
