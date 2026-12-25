// Perfil de aprendizaje: cómo aprende el estudiante y en qué falla.
// Se actualiza al cerrar cada sesión con lo que ya hay (datos locales + el resumen de Gemini):
// no hace peticiones extra. Se inyecta resumido en el prompt de cada sesión (≤ 800 tokens).
import { db, guardar, norm, aprendizajeVacio, apodo } from './store.js';
import { hoyLocal } from './util.js';
import { palabrasDificiles } from './repaso.js';
import { paraTutora } from './silencio.js';
import { foco } from './alumno.js';
import { leccion } from './lecciones-datos.js';
import { textoFormas, textoExplica, mejorExplicado } from './formas.js';
import { palabras as sueltas } from './repeticion.js';

// Fase 1.8: lo que se mide en el teléfono también enseña a la tutora (se lee al momento, sin peticiones).
/** Palabras que el teléfono no te entendió y aún no dominas (las 6 más recientes). */
export function palabrasParaTutora() {
  return palabrasDificiles()
    .filter((p) => !p.dominado)
    .slice(-6)
    .map((p) => p.palabra);
}

/** Fluidez de las últimas 5 sesiones con medida: {ppm (mediana), largas (sesiones con pausa ≥ 3 s), n, tendencia}. */
export function fluidezReciente() {
  const fs = (db().sesiones || []).filter((x) => x.fluidez).slice(-5).map((x) => x.fluidez);
  if (!fs.length) return null;
  const ppm = fs.map((f) => f.ppm).sort((x, y) => x - y)[Math.floor((fs.length - 1) / 2)];
  const largas = fs.filter((f) => f.pausaMax >= 3).length;
  const tendencia = fs.length >= 3 ? (fs[fs.length - 1].ppm > fs[0].ppm + 5 ? 'sube' : fs[fs.length - 1].ppm < fs[0].ppm - 5 ? 'baja' : 'igual') : 'nuevo';
  return { ppm, largas, n: fs.length, tendencia };
}

const MAX_CARACTERES_BLOQUE = 3200; // ≈ 800 tokens (1 token ≈ 4 caracteres en inglés)
const TIPOS_EXPLICACION = { ejemplo: 'con un ejemplo', regla: 'con la regla', repetir: 'repitiendo la frase' };
const HORAS = (h) => (h < 12 ? 'la mañana' : h < 15 ? 'el mediodía' : h < 20 ? 'la tarde' : 'la noche');

const sinPunto = (t) => String(t || '').trim().replace(/[.!]+$/, '');
const palabras = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;

/** Una palabra y sus formas regulares: «study» → studies, studied, studying. */
export function formas(w) {
  const l = [w, `${w}s`, `${w}es`, `${w}ed`, `${w}ing`];
  if (/e$/.test(w)) l.push(`${w}d`, `${w.slice(0, -1)}ing`);
  if (/[^aeiou]y$/.test(w)) l.push(`${w.slice(0, -1)}ies`, `${w.slice(0, -1)}ied`);
  if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)) l.push(`${w}${w.slice(-1)}ed`, `${w}${w.slice(-1)}ing`);
  return l;
}
/** ¿Dijiste esta palabra o frase guardada? La palabra entera: «go» no cuenta por decir «good». */
export function dijiste(dicho, en) {
  const [a, ...resto] = sueltas(String(en || '').replace(/^\s*(to|an?|the)\s+(?=\S)/i, ''));
  if (!a) return false;
  const cola = resto.length ? ` ${resto.join(' ')}` : '';
  return formas(a).some((f) => dicho.includes(` ${f}${cola} `));
}

/**
 * Actualiza el perfil tras una sesión.
 * @param sesion la sesión en curso (turnos y correcciones)
 * @param res    el resumen (de Gemini o el local)
 */
export function actualizarAprendizaje(sesion, res = {}) {
  const d = db();
  const a = (d.aprendizaje = { ...aprendizajeVacio(), ...(d.aprendizaje || {}) });
  const mios = sesion.turnos.filter((t) => t.quien === 'yo' && t.texto);
  if (!mios.length) return a;

  // 1) Errores recurrentes con tendencia: tasa de errores por turno, sesión a sesión.
  const porCat = {};
  for (const c of sesion.correcciones) {
    const k = norm(c.categoria) || 'otro';
    (porCat[k] = porCat[k] || { n: 0, ej: c }).n++;
  }
  const turnos = mios.length;
  const lista = a.errores.slice();
  for (const e of lista) {
    const ahora = porCat[e.clave] ? porCat[e.clave].n / turnos : 0;
    e.historial = [...(e.historial || []), +ahora.toFixed(2)].slice(-5);
  }
  for (const [k, v] of Object.entries(porCat)) {
    let e = lista.find((x) => x.clave === k);
    if (!e) {
      e = { clave: k, categoria: v.ej.categoria || k, historial: [+(v.n / turnos).toFixed(2)], primera: hoyLocal() };
      lista.push(e);
    }
    e.ejemplo = { dijiste: v.ej.dijiste, mejor: v.ej.mejor };
    e.ultima = hoyLocal();
  }
  for (const e of lista) e.tendencia = tendencia(e.historial);
  // Se quedan los que siguen vivos (aparecieron en las últimas 5 sesiones), los más fuertes primero.
  a.errores = lista
    .filter((e) => e.historial.some((x) => x > 0))
    .sort((x, y) => peso(y) - peso(x))
    .slice(0, 8);

  // 2) Qué explicación le funcionó: el Quick Fix y si después lo dijo bien (lo juzga el resumen).
  const resultados = Array.isArray(res.quickfix_bien) ? res.quickfix_bien : [];
  sesion.correcciones.forEach((c, i) => {
    const tipo = TIPOS_EXPLICACION[c.tipo_explicacion] ? c.tipo_explicacion : null;
    if (!tipo || typeof resultados[i] !== 'boolean') return;
    const x = (a.explicaciones[tipo] = a.explicaciones[tipo] || { exito: 0, total: 0 });
    x.total++;
    if (resultados[i]) x.exito++;
  });

  // 3) Temas que lo enganchan: los que el resumen marca + la sesión donde habló más.
  const prom = mios.reduce((t, x) => t + palabras(x.texto), 0) / turnos;
  for (const tema of res.temas_enganche || []) {
    const t = String(tema).trim();
    if (!t) continue;
    const ya = a.temas.find((x) => norm(x.tema) === norm(t));
    if (ya) (ya.veces++, (ya.palabras = Math.round((ya.palabras + prom) / 2)));
    else a.temas.push({ tema: t, veces: 1, palabras: Math.round(prom) });
  }
  a.temas = a.temas.sort((x, y) => y.veces - x.veces || y.palabras - x.palabras).slice(0, 6);

  // 4) Largo de respuesta que aguanta: lo que él habla en promedio y lo que sugiere el resumen.
  const anterior = a.largo ? a.largo.promedio : null;
  const promedio = anterior === null ? prom : (anterior * 2 + prom) / 3;
  const ideal = ['corto', 'medio', 'largo'].includes(res.largo_ideal) ? res.largo_ideal : promedio < 6 ? 'corto' : promedio < 12 ? 'medio' : 'largo';
  a.largo = { promedio: +promedio.toFixed(1), ideal };

  // 5) Vocabulario usado bien contra pendiente (se busca en lo que él dijo).
  const dicho = ` ${mios.map((x) => sueltas(x.texto).join(' ')).join(' | ')} `;
  for (const v of d.vocabulario) if (dijiste(dicho, v.en)) v.usada = (v.usada || 0) + 1;
  a.vocab = {
    bien: d.vocabulario.filter((v) => v.usada > 0).slice(-12).map((v) => v.en),
    pendiente: d.vocabulario.filter((v) => !v.usada && !v.sabida).slice(-12).map((v) => v.en),
  };

  // 6) Hora y duración típicas (de todas las sesiones guardadas).
  const ses = d.sesiones.slice(-15);
  if (ses.length) {
    const horas = ses.map((s) => new Date(s.inicio).getHours()).sort((x, y) => x - y);
    const mins = ses.map((s) => Math.max(1, Math.round((s.segundos || 0) / 60))).sort((x, y) => x - y);
    a.horario = { franja: HORAS(horas[Math.floor(horas.length / 2)]), minutos: mins[Math.floor(mins.length / 2)] };
  }

  a.sesiones = (a.sesiones || 0) + 1;
  a.actualizado = hoyLocal();
  guardar();
  return a;
}

function tendencia(h) {
  if (h.length < 2) return 'nuevo';
  const ultimo = h[h.length - 1];
  const antes = h.slice(0, -1);
  const media = antes.reduce((t, x) => t + x, 0) / antes.length;
  if (antes.every((x) => x === 0)) return 'nuevo';
  if (ultimo < media * 0.7) return 'mejora';
  return 'se estanca';
}

const peso = (e) => (e.tendencia === 'se estanca' ? 2 : e.tendencia === 'nuevo' ? 1.5 : 1) * e.historial.reduce((t, x) => t + x, 0);

function mejorExplicacion(a) {
  const xs = Object.entries(a.explicaciones || {}).filter(([, v]) => v.total >= 1);
  if (!xs.length) return null;
  xs.sort(([, x], [, y]) => y.exito / y.total - x.exito / x.total || y.total - x.total);
  return { tipo: xs[0][0], ...xs[0][1] };
}

/**
 * Fase 8C: lo que entiendes de oído, por defecto en tus últimos 5 audios de «Escucha». null si no hay ninguno.
 * Fase 8D: también el dictado (los audios de antes no lo guardaban): { bien, total } y las últimas palabras que no captaste.
 */
export function oido(u = (db().escucha || []).slice(-5)) {
  if (!u.length) return null;
  const d = u.map((x) => x.dictado).filter((x) => x && x.total);
  const suma = (k) => d.reduce((s, x) => s + x[k], 0);
  return { n: u.length, pct: Math.round(u.reduce((s, x) => s + x.aciertos, 0) / u.length), v: u.at(-1).velocidad, dictado: d.length ? { bien: suma('bien'), total: suma('total') } : null, palabras: [...new Set(d.flatMap((x) => x.palabras || []).reverse())].slice(0, 4) };
}
/** «En el dictado escribiste bien 3 de 4 frases. Se te escaparon: early, customers.» o nada. */
export const textoDictado = (o) => (o.dictado ? `En el dictado escribiste bien ${o.dictado.bien} de ${o.dictado.total} ${o.dictado.total === 1 ? 'frase' : 'frases'}.${o.palabras.length ? ` Se te ${o.palabras.length === 1 ? 'escapó' : 'escaparon'}: ${o.palabras.join(', ')}.` : ''}` : '');

/** Puntos legibles en español para «Lo que Eva sabe de ti». Cada uno se puede borrar. */
export function puntos() {
  const a = db().aprendizaje || aprendizajeVacio();
  const ocultos = new Set(a.ocultos || []);
  const p = [];
  const TEND = { mejora: 'vas mejorando ↗', 'se estanca': 'todavía se repite', nuevo: 'nuevo' };
  for (const e of a.errores || []) {
    p.push({ clave: `error:${e.clave}`, texto: `Error frecuente: ${e.categoria} (${TEND[e.tendencia] || e.tendencia}). Ej.: «${sinPunto(e.ejemplo.dijiste)}» → «${sinPunto(e.ejemplo.mejor)}»` });
  }
  const tf = textoFormas();
  if (tf) p.push({ clave: 'formas', texto: tf });
  const te = textoExplica();
  if (te) p.push({ clave: 'explica-dias', texto: te });
  const me = mejorExplicacion(a);
  if (me)
    p.push({
      clave: 'explicacion',
      texto: me.exito
        ? `Te funciona más que te explique ${TIPOS_EXPLICACION[me.tipo]} (${me.exito} de ${me.total} veces lo dijiste bien después).`
        : `Aún no sé qué forma de explicarte funciona: probé ${TIPOS_EXPLICACION[me.tipo]} y todavía no lo dijiste bien después (0 de ${me.total}). Probaremos otra.`,
    });
  if (a.temas && a.temas.length) p.push({ clave: 'temas', texto: `Temas en los que hablas más: ${a.temas.map((t) => t.tema).join(', ')}.` });
  if (a.largo) {
    const L = { corto: 'respuestas muy cortas (1–2 frases)', medio: 'respuestas cortas (2 frases)', largo: 'respuestas de 2–3 frases' };
    p.push({ clave: 'largo', texto: `Hablas unas ${Math.round(a.largo.promedio)} palabras por turno; tu tutora te responde con ${L[a.largo.ideal]}.` });
  }
  if (a.vocab && a.vocab.bien.length) p.push({ clave: 'vocab-bien', texto: `Palabras que ya usas bien: ${a.vocab.bien.join(', ')}.` });
  if (a.vocab && a.vocab.pendiente.length) p.push({ clave: 'vocab-pendiente', texto: `Palabras que aún no usas: ${a.vocab.pendiente.join(', ')}.` });
  const pal = palabrasParaTutora();
  if (pal.length) p.push({ clave: 'pronunciacion', texto: `Palabras que al teléfono le cuesta entenderte: ${pal.join(', ')}. Tu tutora las mete en sus preguntas para que las digas.` });
  const fl = fluidezReciente();
  if (fl)
    p.push({
      clave: 'fluidez',
      texto: `Hablas a unas ${fl.ppm} palabras/min${fl.tendencia === 'sube' ? ' (vas más rápido ↗)' : fl.tendencia === 'baja' ? ' (más despacio que antes)' : ''}${fl.largas ? `; en ${fl.largas} de tus últimas ${fl.n} sesiones hubo pausas de 3 s o más, así que tu tutora te hace preguntas más concretas y te da un inicio de frase` : ''}.`,
    });
  const o = oido();
  if (o) p.push({ clave: 'escucha', texto: `De oído entiendes el ${o.pct} % (${o.n === 1 ? 'tu primer audio' : `tus últimos ${o.n} audios`}), a velocidad ${String(o.v).replace('.', ',')}. ${textoDictado(o)}`.trim() });
  if (a.horario) p.push({ clave: 'horario', texto: `Sueles practicar en ${a.horario.franja}, unos ${a.horario.minutos} min.` });
  return p.filter((x) => !ocultos.has(x.clave));
}

export function olvidar(clave) {
  const a = db().aprendizaje;
  a.ocultos = [...new Set([...(a.ocultos || []), clave])];
  if (clave.startsWith('error:')) a.errores = a.errores.filter((e) => `error:${e.clave}` !== clave);
  guardar();
}

/**
 * La lección del foco, lista para una charla. Presentarse (a1-01) es la única que pregunta algo que la app ya sabe: con tu nombre
 * guardado, en la charla se practica «I'm…» con cómo te sientes con lo que cuentas y qué eres (la lección no cambia). Medido con
 * Gemini real: si se le ofrecía «dónde estás», soltaba «Where are you right now?» sin venir a cuento.
 */
function deCharla(id) {
  const l = leccion(id);
  if (l.id !== 'a1-01' || !apodo()) return l;
  const pide = 'Ask how they feel about what they just told you, or what kind of person they are with it (coffee: "Are you a morning person?"; a long day: "Are you tired?"), so they answer "I\'m…". You already know their name.';
  return { ...l, estructura: 'I am (I\'m) + cómo te sientes con eso o qué eres', frases: ["I'm a student.", "I'm very tired today.", "I'm good at cooking."].map((en) => ({ en })), charla: { ...l.charla, pide } };
}

/**
 * El foco del día en inglés, para la tutora: la misma estructura que la lección y la práctica de hoy (alumno.js).
 * Le da ejemplos y una idea para preguntar; nunca la nombra ni la examina. Fase 8B: primero la conversación, después el foco.
 */
export function bloqueFoco() {
  const f = foco();
  const l = deCharla(f.id);
  const e = f.vivo && f.error && f.error.dijiste ? ` Their own mistake with it: "${sinPunto(f.error.dijiste)}" -> "${sinPunto(f.error.mejor)}".` : '';
  return `- FOCUS OF TODAY: the student needs to SAY sentences like ${l.frases.slice(0, 3).map((x) => `"${x.en}"`).join(', ')} (${l.estructura}).${e} THE CONVERSATION COMES FIRST: answer what they ask and follow their story. Then look for the occasion inside that story: in about 2 of every 3 turns, word your question so that its shortest natural answer needs that structure. How: ${l.charla.pide} If it does not fit what they just said, ask what a friend would ask and leave it for the next turn; never invent or assume something that happened to them to force it, and never copy those sentences. Never name the structure, never quiz, never ask them to "use" or "practice" it.`;
}

/**
 * Recordatorio del foco para una respuesta concreta (n: el turno que toca, ver avisoFoco en gemini.js): 2 de cada 3. Medido con
 * Gemini real: solo con el bloque de arriba, a partir de la tercera pregunta se le olvidaba. Fase 8B: ya no lleva una frase de la
 * lección como ejemplo, porque la copiaba («What is your name?» a quien ya conocía; «when your alarm rang?» sin venir a cuento).
 */
export function recordarFoco(n) {
  if (n % 3 === 0) return null;
  const l = deCharla(foco().id);
  // «to be + edad · How old are you?»: la pregunta de la lección se quita, o la repetiría tal cual.
  const como = l.estructura.split(' · ').filter((x) => !l.frases.some((f) => f.en === x)).join(' · ') || l.estructura;
  return `Stay on what they just told you. Ask the thing you are most curious about in THEIR story, worded so that its natural answer needs this structure: ${como}. If they already answered like that, go one step further. If it would sound odd or change the subject, ask the natural question and leave this for the next turn. Never assume an event they did not tell you. Do not mention this.`;
}

/** Bloque en inglés para el prompt de sistema. Máx. ~800 tokens. conFoco: false en la mini charla de una lección (ahí manda la lección). */
export function bloquePrompt({ conFoco = true } = {}) {
  const a = db().aprendizaje || aprendizajeVacio();
  const ocultos = new Set(a.ocultos || []);
  const ver = (k) => !ocultos.has(k);
  const l = conFoco ? [bloqueFoco()] : [];
  const errores = (a.errores || []).filter((e) => ver(`error:${e.clave}`));
  if (errores.length) {
    const otros = errores.slice(0, 4).map((e) => `${e.categoria} (${e.tendencia}; e.g. "${e.ejemplo.dijiste}" -> "${e.ejemplo.mejor}")`);
    l.push(`- Recurring mistakes: ${otros.join('; ')}.`);
  }
  const C = { ejemplo: 'a short example sentence', regla: 'a one-line rule', repetir: 'simply asking to repeat the correct sentence' };
  const dias = ver('explica-dias') && mejorExplicado(); // fase 7B: lo que recuerda días después pesa más que decirlo bien al momento
  const me = mejorExplicacion(a);
  if (dias) l.push(`- Days later, this student remembers best what was explained with ${C[dias.k]} (${dias.bien}/${dias.total}). Use that style in about 6 of every 10 corrections and set "tipo_explicacion" accordingly.`);
  else if (me && ver('explicacion')) {
    l.push(
      me.exito
        ? `- Corrections that work best for this student: ${C[me.tipo]} (${me.exito}/${me.total} fixed afterwards). Prefer that style in "por_que" and set "tipo_explicacion" accordingly.`
        : `- No correction style has worked yet (tried: ${C[me.tipo]}, 0/${me.total} fixed afterwards). Try a DIFFERENT style this time and set "tipo_explicacion" accordingly.`
    );
  }
  const callada = paraTutora();
  if (callada) l.push(callada);
  // En B1 y B2, a quien sigue bien las largas no se le acortan.
  if (a.largo && ver('largo') && !(a.largo.ideal === 'largo' && /^B/.test((db().perfil || {}).nivel))) {
    const L = { corto: '1-2 VERY short sentences, simple words', medio: '2 short sentences', largo: '2-3 short sentences' };
    l.push(`- Reply length: ${L[a.largo.ideal]} (student averages ${Math.round(a.largo.promedio)} words per turn).`);
  }
  const pal = palabrasParaTutora();
  if (pal.length && ver('pronunciacion')) l.push(`- Words the phone could NOT understand when this student said them: ${pal.join(', ')}. Use 1-2 of them naturally in your questions so the student gets to say them again (do not mention pronunciation).`);
  const fl = fluidezReciente();
  if (fl && ver('fluidez')) {
    const atora = fl.largas >= 2 || fl.ppm < 60;
    l.push(`- Fluency: about ${fl.ppm} words per minute${fl.largas ? `, long pauses (3 s+) in ${fl.largas} of the last ${fl.n} sessions` : ''}.${atora ? ' Ask short, concrete questions (yes/no or either/or first) and offer a sentence starter in "sugerencias" so they keep talking.' : ' Invite slightly longer answers (ask "why?" or for an example).'}`);
  }
  const o = oido();
  if (o && ver('escucha')) l.push(`- Listening: understands about ${o.pct}% of short recordings at ${o.v}x speed.${o.pct < 60 ? ' Use short sentences and repeat the key word.' : ''}`);
  if (o && o.palabras.length && ver('escucha')) l.push(`- Words they did not catch in a dictation: ${o.palabras.slice(0, 2).join(', ')}. SAY one of them when it fits, in a short clear sentence, so they hear it again (do not mention it).`);
  if (a.vocab && a.vocab.pendiente.length && ver('vocab-pendiente')) l.push(`- Recycle these saved words they have not used yet: ${a.vocab.pendiente.slice(-6).join(', ')}.`);
  const cuenta = (db().sobreTi || []).slice(-4).map((x) => x.dato); // fase 9A: lo más reciente que contó de su vida
  if (cuenta.length) l.push(`- They told you about their life: ${cuenta.join('; ')}. When it fits, ask about ONE of these as a friend who remembers; never list them.`);
  if (a.temas && a.temas.length && ver('temas')) l.push(`- Topics that engage them (they talk more): ${a.temas.map((t) => t.tema).join(', ')}.`);
  if (a.vocab && a.vocab.bien.length && ver('vocab-bien')) l.push(`- Words they already use well (no need to teach): ${a.vocab.bien.slice(-6).join(', ')}.`);
  if (!l.length) return '';
  let txt = `LEARNER PROFILE (learned over ${a.sesiones || 0} past session(s); adapt your teaching to it):`;
  // Van de más a menos importante: si no cupiera todo, se quedan fuera las últimas, enteras.
  for (const linea of l) if (txt.length + linea.length < MAX_CARACTERES_BLOQUE) txt += `\n${linea}`;
  return txt;
}
