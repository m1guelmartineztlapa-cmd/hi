// Fase 2A: piezas que comparten Inicio, Progreso y Perfil: el anillo de la meta, la hoja para cambiarla,
// el año en puntos y la fila de la semana. Todo se dibuja con los datos del teléfono (0 peticiones).
import { h, hoyLocal } from './util.js';
import { db } from './store.js';
import { METAS, metaMinutos, cambiarMeta } from './rutina.js';
import { cumplida, diasDelAnio, porcentajeAnio, sumarDias } from './racha.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

/** Minutos y meta de hoy (la meta guardada en el día manda; si no hay día, la meta elegida). */
export function hoyEnMeta() {
  const reg = (db().diario || {})[hoyLocal()];
  const meta = (reg && reg.meta) || metaMinutos();
  return { min: Math.floor(((reg && reg.segundos) || 0) / 60), meta };
}

/**
 * Anillo de la meta (SVG): «12/20 min». Al tocarlo se abre la hoja para cambiar la meta.
 * tamano: 'grande' (Inicio y Progreso) o 'chico'.
 */
export function anilloMeta({ tamano = 'grande', id = 'minutos', alCambiar } = {}) {
  const { min, meta } = hoyEnMeta();
  const frac = Math.min(1, min / meta);
  const R = 42;
  const C = 2 * Math.PI * R;
  const dib = svg('svg', { viewBox: '0 0 100 100', class: 'anillo-svg', 'aria-hidden': 'true' });
  dib.append(
    ...[
    svg('circle', { cx: 50, cy: 50, r: R, class: 'anillo-fondo' }),
    frac > 0 && svg('circle', { cx: 50, cy: 50, r: R, class: 'anillo-lleno', 'stroke-dasharray': `${(C * frac).toFixed(2)} ${C.toFixed(2)}`, transform: 'rotate(-90 50 50)' }),
    ].filter(Boolean)
  );
  const logrado = min >= meta;
  return h(
    'button',
    {
      type: 'button',
      class: `anillo-meta anillo-${tamano}${logrado ? ' logrado' : ''}`,
      id,
      'aria-label': `${min} de ${meta} minutos hoy. Toca para cambiar tu meta diaria`,
      onclick: () => abrirHojaMeta(alCambiar),
    },
    dib,
    h('span', { class: 'anillo-texto' }, h('strong', { class: 'anillo-min' }, String(min)), h('span', { class: 'anillo-meta-txt' }, `/${meta} min`))
  );
}

/** Hoja de abajo con las metas de 5 a 60. Al elegir una se guarda y se cierra. */
export function abrirHojaMeta(alCambiar) {
  document.querySelector('.hoja-fondo')?.remove();
  const actual = metaMinutos();
  const cerrar = () => {
    fondo.classList.add('saliendo');
    setTimeout(() => fondo.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  };
  const fondo = h(
    'div',
    { class: 'hoja-fondo', onclick: (e) => e.target === fondo && cerrar() },
    h(
      'div',
      { class: 'hoja', id: 'hoja-meta', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'hoja-meta-titulo' },
      h('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
      h('h2', { id: 'hoja-meta-titulo' }, 'Tu meta diaria'),
      h('p', { class: 'suave' }, 'Minutos practicando de verdad (charla, reto y repaso). Cambiarla hoy cuenta para hoy.'),
      h(
        'div',
        { class: 'rejilla-metas' },
        METAS.map((n) =>
          h(
            'button',
            {
              type: 'button',
              class: `meta-op${n === actual ? ' elegida' : ''}`,
              dataset: { min: String(n) },
              'aria-pressed': n === actual ? 'true' : 'false',
              onclick: () => {
                cambiarMeta(n);
                cerrar();
                alCambiar && alCambiar(n);
              },
            },
            h('strong', {}, String(n)),
            h('small', {}, 'min')
          )
        )
      ),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', onclick: cerrar }, 'Cerrar')
    )
  );
  document.body.append(fondo);
  fondo.querySelector('.meta-op.elegida')?.focus({ preventScroll: true });
  return fondo;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export function fechaLarga(f) {
  const d = new Date(`${f}T12:00:00`);
  return `${DIAS_SEM[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** Años con datos en diario (para las flechas). */
const aniosConDatos = () => [...new Set(Object.keys(db().diario || {}).map((f) => Number(f.slice(0, 4))))].sort();

/**
 * El año en puntos: un punto por día (365/366) en filas seguidas. Solo los días con la meta cumplida
 * llevan punto azul; el resto es un hueco tenue del mismo tamaño; hoy lleva aro.
 * pequeno: sin flechas ni toques por punto (tocarlo entero lleva a Progreso).
 */
export function anioEnPuntos({ anio = Number(hoyLocal().slice(0, 4)), pequeno = false, alTocar } = {}) {
  const diario = db().diario || {};
  const hoy = hoyLocal();
  const total = diasDelAnio(anio);
  let logrados = 0;
  const puntos = [];
  let f = `${anio}-01-01`;
  for (let i = 0; i < total; i++) {
    const reg = diario[f];
    const ok = cumplida(reg);
    if (ok) logrados++;
    const clase = `dia${ok ? ' logrado' : ''}${f === hoy ? ' hoy' : ''}${f > hoy ? ' futuro' : ''}`;
    puntos.push(pequeno ? h('span', { class: clase }) : h('button', { type: 'button', class: clase, dataset: { fecha: f }, 'aria-label': fechaLarga(f) }));
    f = sumarDias(f, 1);
  }
  const titulo = h(
    'p',
    { class: 'anio-titulo' },
    h('strong', {}, String(anio)),
    ` · ${logrados} ${logrados === 1 ? 'día' : 'días'} con tu meta · el año va por el ${porcentajeAnio(anio, hoy)} %`
  );
  const rejilla = h('div', { class: 'anio-rejilla', role: pequeno ? 'img' : 'group', 'aria-label': `${anio}: ${logrados} días con la meta cumplida` }, puntos);
  if (pequeno) {
    return h('button', { type: 'button', class: 'tarjeta anio-puntos pequeno', id: 'anio-inicio', onclick: alTocar, 'aria-label': `Tu año: ${logrados} días con la meta. Ver progreso` }, titulo, rejilla);
  }
  const info = h('p', { class: 'anio-info', id: 'anio-info', 'aria-live': 'polite' }, 'Toca un punto para ver ese día.');
  rejilla.addEventListener('click', (e) => {
    const b = e.target.closest('.dia');
    if (!b) return;
    rejilla.querySelector('.dia.tocado')?.classList.remove('tocado');
    b.classList.add('tocado');
    const reg = diario[b.dataset.fecha];
    const min = Math.floor(((reg && reg.segundos) || 0) / 60);
    const meta = (reg && reg.meta) || metaMinutos();
    info.textContent = b.dataset.fecha > hoy ? `${fechaLarga(b.dataset.fecha)} · todavía no llega` : `${fechaLarga(b.dataset.fecha)} · ${min} min de ${meta}${cumplida(reg) ? ' · meta cumplida ✓' : ''}`;
  });
  const anios = aniosConDatos();
  const hayAnterior = anios.some((a) => a < anio);
  const actual = Number(hoy.slice(0, 4));
  const caja = h('div', { class: 'tarjeta anio-puntos', id: 'anio-puntos', dataset: { anio: String(anio) } });
  const ir = (a) => caja.replaceWith(anioEnPuntos({ anio: a }));
  caja.append(
    h(
      'div',
      { class: 'anio-cabecera' },
      titulo,
      h(
        'span',
        { class: 'anio-flechas' },
        h('button', { type: 'button', class: 'btn-flecha', id: 'anio-anterior', disabled: !hayAnterior, 'aria-label': 'Año anterior', onclick: () => ir(anio - 1) }, '‹'),
        h('button', { type: 'button', class: 'btn-flecha', id: 'anio-siguiente', disabled: anio >= actual, 'aria-label': 'Año siguiente', onclick: () => ir(anio + 1) }, '›')
      )
    ),
    rejilla,
    info
  );
  return caja;
}

/** Fila de la semana (lunes a domingo) con los minutos de cada día. */
export function filaSemana() {
  const diario = db().diario || {};
  const hoy = hoyLocal();
  const d = new Date(`${hoy}T12:00:00`);
  const lunes = sumarDias(hoy, -((d.getDay() + 6) % 7));
  const NOM = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const dias = NOM.map((n, i) => {
    const f = sumarDias(lunes, i);
    const reg = diario[f];
    const min = Math.floor(((reg && reg.segundos) || 0) / 60);
    const meta = (reg && reg.meta) || metaMinutos();
    return { n, f, min, meta, ok: cumplida(reg) };
  });
  const max = Math.max(...dias.map((x) => Math.max(x.min, x.meta)), 1);
  const totalSem = dias.reduce((t, x) => t + x.min, 0);
  return h(
    'div',
    { class: 'tarjeta semana', id: 'semana' },
    h('div', { class: 'rutina-cabecera' }, h('h2', {}, 'Esta semana'), h('small', { class: 'suave' }, `${totalSem} min`)),
    h(
      'ol',
      { class: 'semana-fila' },
      dias.map((x) =>
        h(
          'li',
          { class: `semana-dia${x.ok ? ' logrado' : ''}${x.f === hoy ? ' hoy' : ''}${x.f > hoy ? ' futuro' : ''}`, dataset: { fecha: x.f, min: String(x.min) } },
          h('span', { class: 'semana-min' }, x.f > hoy ? '' : String(x.min)),
          h('span', { class: 'semana-barra' }, h('span', { style: `height:${Math.round((Math.min(x.min, max) / max) * 100)}%` })),
          h('span', { class: 'semana-nombre' }, x.n)
        )
      )
    )
  );
}
