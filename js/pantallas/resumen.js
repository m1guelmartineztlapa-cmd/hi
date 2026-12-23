// Resumen al cerrar la sesión: logros, errores (con Quick Fix si eligió «al final») y palabras nuevas.
import { h } from '../util.js';
import { rachaActual, progresoNivel, norm } from '../store.js';
import * as peldano from '../peldano.js';
import { crearAvatar } from '../avatar.js';
import { escenario } from '../datos.js';
import { ultimoResumen } from './charla.js';
import { ir } from '../app.js';
import { comparar, consejo } from '../fluidez.js';
import { palabraTocable, consejosSonido } from '../ui-pronunciacion.js';
import { hoyEnMeta } from '../componentes.js';
import * as voz from '../voz.js';
import { icono, macizo } from '../iconos.js';
import { comenta, fraseResumen } from '../anfitriona.js';
import { tutora } from '../tutoras.js';

export function resumen() {
  const r = ultimoResumen;
  if (!r) return ir('#/inicio');
  const res = r.resumen || {};
  const esc = escenario(r.escenario);
  const min = Math.floor(r.segundos / 60);
  const seg = r.segundos % 60;
  return h(
    'section',
    { class: 'pantalla resumen' },
    h('h1', {}, '¡Sesión terminada!'),
    h('p', { class: 'suave' }, `${esc.nombre} · ${min} min ${seg} s · ${r.turnos} turnos`),
    comenta(fraseResumen(r.corregidasVivo), { id: 'zuri-resumen', emocion: 'feliz' }),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato', id: 'racha-resumen' }, h('span', { class: 'dato-num' }, macizo('racha'), ` ${rachaActual()}`), h('span', { class: 'suave' }, 'racha')),
      (() => {
        const { min, meta } = hoyEnMeta();
        return h('div', { class: 'tarjeta dato', id: 'meta-resumen' }, h('span', { class: 'dato-num' }, `${min}/${meta}`), h('small', { class: 'suave' }, min >= meta ? 'min hoy · ¡meta cumplida!' : 'min hoy · la racha sube al cumplir tu meta'));
      })()
    ),
    // Fase 1.5: repeticiones acertadas en el bucle «dilo».
    r.corregidasVivo > 0 && h('div', { class: 'tarjeta en-vivo', id: 'en-vivo' }, h('strong', {}, `Corregiste ${r.corregidasVivo} ${r.corregidasVivo === 1 ? 'error' : 'errores'} en vivo`), h('p', { class: 'suave pequeno' }, 'Los repetiste bien en el momento. Así se quedan.')),
    res.animo && h('p', { class: 'animo' }, res.animo),
    res.nivel_sesion && h('div', { class: 'tarjeta', id: 'nivel-sesion' }, h('h3', {}, `Nivel de hoy: ${res.nivel_sesion}`), res.motivo && h('p', { class: 'suave pequeno' }, res.motivo), lineaProgreso()),
    tarjetaFluidez(r.fluidez, r.fluidezAnterior),
    tarjetaPracticar(r.practicar),
    seccion('Lo que hiciste bien', (res.logros || []).map((l) => h('li', {}, l))),
    seccion(
      'Para mejorar',
      (res.errores || []).map((e) =>
        h('li', { class: 'error-resumen' }, h('div', { class: 'tachado' }, e.dijiste), h('div', { class: 'bien' }, e.mejor), h('small', { class: 'suave' }, e.por_que))
      )
    ),
    seccionMejorDicho(mejorDicho(res)), // fase 3C
    seccionFrases(r.frases),
    seccion('Palabras nuevas', (res.palabras || []).map((p) => h('li', {}, h('strong', {}, p.en), ` — ${p.es}`))),
    h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/inicio') }, 'Volver al inicio')
  );
}

/** «Nivel A1 · hacia A2: 2/3 sesiones» */
export function lineaProgreso() {
  const p = progresoNivel();
  // Fase 2B: el peldaño de español va aparte del nivel (si sube, lo anuncia la tutora en la siguiente charla).
  const e = peldano.estado();
  const r = ultimoResumen && ultimoResumen.peldano;
  const pel = r && r.subio
    ? `Peldaño de español: subes al ${e.actual} de ${peldano.TOTAL}. Te lo cuento en la siguiente charla.`
    : e.actual >= peldano.TOTAL
      ? `Peldaño de español ${e.actual} de ${peldano.TOTAL}: todo en inglés.`
      : `Peldaño de español ${e.actual} de ${peldano.TOTAL} · charlas buenas seguidas: ${e.buenas || 0}/${peldano.BUENAS_PARA_SUBIR}${r && r.cuenta && !r.buena ? ' (esta no contó como buena)' : ''}`;
  return h('div', {}, h('p', { class: 'progreso-nivel' }, p.siguiente ? `Nivel ${p.nivel} · hacia ${p.siguiente}: ${p.n}/${p.meta} sesiones` : `Nivel ${p.nivel} · nivel máximo de la app`), h('p', { class: 'progreso-nivel', id: 'peldano-resumen' }, pel));
}

/** Pantalla de celebración al subir de nivel. */
export function nivelSubido() {
  const r = ultimoResumen;
  if (!r || !r.subida) return ir('#/inicio');
  const eva = crearAvatar('escena', tutora().ID);
  eva.emocion('celebrando');
  setTimeout(() => eva.estado('hablando'), 300);
  setTimeout(() => eva.estado('reposo'), 1800);
  return h(
    'section',
    { class: 'pantalla centrada celebracion', id: 'celebracion' },
    h('div', { class: 'confeti', 'aria-hidden': 'true' }, icono('medalla')),
    eva.el,
    h('h1', {}, `¡Subiste a ${r.subida.a}!`),
    h('p', { class: 'suave' }, `Tres sesiones seguidas hablando a nivel ${r.subida.a}. Desde ahora ${tutora().NOMBRE} te hablará un poco más avanzado.`),
    r.subida.motivo && h('p', { class: 'nota' }, r.subida.motivo),
    h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/resumen') }, 'Ver el resumen')
  );
}

/** Fase 1.3: frases nuevas y repasadas, y cuáles salieron bien. */
function seccionFrases(fr) {
  if (!fr || (!fr.nuevas.length && !fr.repasadas.length)) return null;
  const marca = (x) => (x.bien ? 'la usaste bien' : x.usada ? 'la intentaste: repásala' : 'aún no la usaste');
  const item = (x) => h('li', {}, h('strong', {}, x.en), x.es ? ` — ${x.es}` : '', h('br'), h('small', { class: 'suave' }, marca(x)));
  return h(
    'div',
    { class: 'tarjeta', id: 'frases-resumen' },
    h('h3', {}, 'Frases'),
    fr.nuevas.length ? h('p', { class: 'suave pequeno' }, `Nuevas hoy (${fr.nuevas.length}). Tu tutora te las repasará mañana.`) : null,
    fr.nuevas.length ? h('ul', { class: 'lista-frases' }, fr.nuevas.map(item)) : null,
    fr.repasadas.length ? h('p', { class: 'suave pequeno' }, `Repasadas (${fr.repasadas.length})`) : null,
    fr.repasadas.length ? h('ul', { class: 'lista-frases' }, fr.repasadas.map(item)) : null
  );
}

function seccion(titulo, items) {
  if (!items.length) return null;
  return h('div', { class: 'tarjeta' }, h('h3', {}, titulo), h('ul', { class: 'lista-simple' }, items));
}

/** Fase 1.7: números medidos en el teléfono (no son una nota) y la comparación con la sesión anterior. */
export function tarjetaFluidez(f, anterior, { titulo = 'Fluidez', nota = true } = {}) {
  if (!f) return null;
  const c = comparar(f, anterior);
  // La flecha dice hacia dónde se movió; el color, si es mejor (verde) o peor (rojo).
  const flecha = (d, mejorSiSube) => (!d ? null : h('small', { class: `cambio ${(d > 0) === mejorSiSube ? 'mejor' : 'peor'}` }, ` ${d > 0 ? '▲ +' : '▼ '}${d}`));
  const dato = (num, txt, extra = null) => h('div', { class: 'dato-flu' }, h('strong', {}, num, extra), h('small', { class: 'suave' }, txt));
  return h(
    'div',
    { class: 'tarjeta fluidez', id: 'fluidez' },
    h('h3', {}, titulo),
    h(
      'div',
      { class: 'rejilla-flu' },
      dato(`${f.ppm}`, 'palabras por minuto', c ? flecha(c.ppm, true) : null),
      dato(`${f.pausasMin}`, 'pausas por minuto', c ? flecha(c.pausasMin, false) : null),
      dato(`${f.pausaMax} s`, 'pausa más larga'),
      dato(`${f.muletillas}`, 'muletillas (um, eh…)')
    ),
    h('p', { class: 'consejo-flu' }, consejo(f)),
    nota && h('small', { class: 'suave pequeno' }, `Medido en tu teléfono con ${f.turnos} ${f.turnos === 1 ? 'turno hablado' : 'turnos hablados'}${c ? ', comparado con tu sesión anterior' : ''}. En una charla tranquila la gente nativa va a 100-160 palabras/min. Las muletillas pueden salir de menos: el teléfono a veces no las escribe.`)
  );
}

/** Fase 1.7: las palabras que el teléfono no entendió al repetir; al tocarlas, se oyen despacio. */
export function tarjetaPracticar(lista) {
  if (!lista || !lista.length) return null;
  return h(
    'div',
    { class: 'tarjeta practicar', id: 'practicar' },
    h('h3', {}, 'Palabras para practicar'),
    h('p', { class: 'suave pequeno' }, 'Al repetir, el teléfono no las entendió bien. Tócalas para oírlas despacio y dilas en voz alta.'),
    h('p', { class: 'frase-pron-palabras' }, lista.flatMap((p) => [palabraTocable(p.palabra, p.estado, p.oida ? `oyó «${p.oida}»` : 'no la oyó'), ' '])),
    consejosSonido(lista.map((p) => ({ texto: p.palabra, estado: p.estado })), 3) // fase 3C
  );
}

/**
 * Fase 3C: «Dilo más natural» (sale de la misma petición de resumen). Limpia lo que llega: quita las vacías, las
 * que no cambian nada y las que repiten un error de «errores» (esas ya van en «Para mejorar»). Como mucho 3.
 */
export function mejorDicho(res) {
  const errores = new Set(((res && res.errores) || []).flatMap((e) => [norm(e.dijiste), norm(e.mejor)]));
  const vistos = new Set();
  const out = [];
  for (const m of (res && res.mejor_dicho) || []) {
    if (!m || !String(m.dijiste || '').trim() || !String(m.natural || '').trim()) continue;
    const d = norm(m.dijiste);
    const n = norm(m.natural);
    if (d === n || errores.has(d) || errores.has(n) || vistos.has(d)) continue;
    vistos.add(d);
    out.push({ dijiste: String(m.dijiste).trim(), natural: String(m.natural).trim(), por_que: String(m.por_que || '').trim() });
    if (out.length === 3) break;
  }
  return out;
}

function seccionMejorDicho(lista) {
  if (!lista.length) return null;
  voz.preparar(lista.map((m) => m.natural));
  return h(
    'div',
    { class: 'tarjeta mejor-dicho', id: 'mejor-dicho' },
    h('h3', {}, 'Dilo más natural'),
    h('p', { class: 'suave pequeno' }, 'Lo dijiste bien. Así suena todavía más natural:'),
    h(
      'ul',
      { class: 'lista-mejor-dicho' },
      lista.map((m) =>
        h(
          'li',
          {},
          h('div', { class: 'md-dijiste' }, h('span', { class: 'qf-etq' }, 'Dijiste'), h('span', {}, m.dijiste)),
          h(
            'div',
            { class: 'md-natural' },
            h('span', { class: 'qf-etq' }, 'Natural'),
            h('strong', {}, m.natural),
            h('button', { type: 'button', class: 'btn-oir btn-oir-chico', 'aria-label': `Oír «${m.natural}»`, onclick: () => voz.hablar(m.natural) }, icono('sonido'))
          ),
          m.por_que && h('small', { class: 'suave' }, m.por_que)
        )
      )
    )
  );
}
