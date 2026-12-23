// Fase 7C: dos lecciones de B1 enseñaban lo mismo que dos de A2 y se retiraron. Lo que tuvieras en ellas pasa a la de A2, una
// sola vez y sin que esa quede peor de lo que estaba. Sus ejercicios van ahora detrás de los de A2, en el mismo orden.
const PASA = [['b1-03', 'a2-17', 'b1-17', "I've lived here for two years", "I've lived here for five years"], ['b1-06', 'a2-14', 'b1-18', 'You should talk to her', 'You should drink more water']];

const bien = (h) => h.split('1').length - 1;
/** Junta las respuestas de un canal, las más viejas primero. */
function sumar(x, y) {
  if (!x || !x.h || !y || !y.h) return x && x.h ? x : y || x;
  const [a, b] = (x.ultimo || '') <= (y.ultimo || '') ? [x, y] : [y, x];
  const r = { ...a, ...b, h: (a.h + b.h).slice(-8), dias: a.dias + b.dias - (a.ultimo === b.ultimo ? 1 : 0) };
  if (a.diasBien && b.diasBien) r.diasBien = a.diasBien + b.diasBien - (a.ultimoBien === b.ultimoBien ? 1 : 0);
  else if (a.diasBien) (r.diasBien = a.diasBien), (r.ultimoBien = a.ultimoBien);
  return r;
}
/** [estado: 1 cuesta, 2 en camino, 3 dominada; la usas al hablar]. Mismas cuentas que alumno.js. */
function vale({ escrito: e, hablado: o } = {}) {
  const [he, ho] = [(e && e.h) || '', (o && o.h) || ''];
  const h = he + ho;
  const seis = ho.slice(-6);
  return [he.length >= 6 && bien(he) / he.length >= 0.85 && e.dias >= 2 ? 3 : h.length >= 3 && bien(h) / h.length < 0.7 ? 1 : 2, (o && o.diasBien >= 2 && bien(seis) / seis.length >= 0.7) || false];
}

export function pasarRetiradas(d) {
  const de = (x, k) => (x && typeof x[k] === 'object' && x[k]) || {};
  const [al, lec, sil, pru] = ['alumno', 'lecciones', 'silencio', 'pruebas'].map((k) => de(d, k));
  const [temas, hechas, callado] = [de(al, 'temas'), de(lec, 'hechas'), de(sil, 'temas')];
  for (const [vieja, sigue, sitio, titulo, tituloSigue] of PASA) {
    const tenia = !!(hechas[sigue] || temas[sigue] || callado[sigue]);
    const mover = (x, k, k2 = sigue) => k in x && (k2 in x || (x[k2] = x[k]), delete x[k]);
    const t = temas[vieja];
    if (t) {
      const antes = temas[sigue] || {};
      const junta = { escrito: sumar(antes.escrito, t.escrito), hablado: sumar(antes.hablado, t.hablado) };
      const [a, b] = [vale(temas[sigue]), vale(junta)];
      if (!tenia || (b[0] >= a[0] && b[1] >= a[1])) temas[sigue] = junta;
      delete temas[vieja];
    }
    for (const x of [callado, hechas, de(lec, 'intentos')]) mover(x, vieja);
    // Ejercicios sueltos: los 5 huecos y las 4 frases siguen a los de la lección de A2.
    for (const x of [de(sil, 'items'), de(d.formas, 'ultima')]) for (const k of Object.keys(x)) if (k.startsWith(vieja)) mover(x, k, `${sigue}.${k[6]}${Number(k.slice(7)) + (k[6] === 'h' ? 5 : 4)}`);
    for (const k of ['h', 'f']) mover(de(pru, 'vistas'), `${vieja}:${k}`, `${sigue}:${k}`);
    // Una prueba a medias necesita una pregunta de su mismo nivel: la de la lección que ocupa su sitio.
    for (const k of ['curso', 'aMedias']) if (pru[k]) pru[k] = JSON.parse(JSON.stringify(pru[k]).replaceAll(vieja, sitio));
    const cambia = (l) => Array.isArray(l) ? [...new Set(l.map((id) => (id === vieja ? sigue : id)))] : l;
    for (const [x, k] of [[al, 'cola'], [al, 'abiertas'], [pru.ubicacion, 'huecos'], ...(pru.examenes || []).map((e) => [e, 'fallos'])]) if (x && x[k]) x[k] = cambia(x[k]);
    for (const x of [al.foco, ...(al.avances || []), ...(d.sesiones || []).map((s) => s.leccion)]) if (x && x.id === vieja) x.id = sigue;
    for (const s of d.sesiones || []) if (s.escenario === `leccion:${vieja}`) s.escenario = `leccion:${sigue}`;
    if (lec.enCurso && lec.enCurso.id === vieja) hechas[sigue] ? (lec.enCurso = null) : (lec.enCurso.id = sigue);
    // Sus errores se siguen repasando. Solo cuentan para la de A2 si no tenía nada: si no, la bajarían a «te cuesta».
    for (const e of d.errores || []) if (e && String(e.categoria).includes(`«${titulo}»`)) e.categoria = tenia ? 'lección' : `lección «${tituloSigue}»`;
  }
  if (al.cola && al.foco) al.cola = al.cola.filter((id) => id !== al.foco.id);
}
