// Inicio (fase 2A): nivel, racha y el anillo de la meta arriba; la tutora con «Hablar ahora» a un toque
// (se cambia deslizando o con los puntos); «Tu práctica de hoy»; el año en puntos en pequeño; el repaso.
import { h, aviso } from '../util.js';
import { db, rachaActual, erroresTop, modoDemo, guardarPerfil, apodo } from '../store.js';
import { anilloMeta, anioEnPuntos, hoyEnMeta } from '../componentes.js';
import { Avatar } from '../avatar.js';
import { ir } from '../app.js';
import { desbloquear } from '../voz.js';
import { lineaProgreso } from './resumen.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { icono } from '../iconos.js';
import { estadoHoy } from '../rutina.js';
import { escenario } from '../datos.js';

function saludo() {
  const hora = new Date().getHours();
  return hora < 12 ? 'Good morning' : hora < 19 ? 'Good afternoon' : 'Good evening';
}

export function inicio() {
  const racha = rachaActual();
  const repaso = erroresTop(3);
  const nombre = apodo();
  const { min, meta } = hoyEnMeta();
  const repintar = () => ir('#/inicio');

  return h(
    'section',
    { class: 'pantalla inicio' },
    h(
      'header',
      { class: 'barra-top' },
      h('span', { class: 'pildora', id: 'nivel-pill', title: 'Tu nivel' }, db().perfil.nivel || 'A1'),
      h('span', { class: 'marca marca-chica' }, 'hi'),
      h(
        'span',
        { class: 'fila-pildoras' },
        modoDemo() && h('span', { class: 'etiqueta-demo' }, 'Demo'),
        h('button', { type: 'button', class: 'pildora racha', id: 'racha', onclick: () => ir('#/progreso'), 'aria-label': `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'} con tu meta` }, `🔥 ${racha}`)
      )
    ),
    h('h1', { class: 'titulo-grande' }, `${saludo()}${nombre ? `, ${nombre}` : ''}`),
    // Fase 2A: la meta de hoy arriba, con el anillo (tocarlo cambia la meta).
    h(
      'div',
      { class: 'tarjeta meta-hoy' },
      anilloMeta({ alCambiar: repintar }),
      h(
        'div',
        { class: 'meta-texto' },
        h('strong', {}, min >= meta ? '¡Meta de hoy cumplida!' : min ? `Llevas ${min} de ${meta} min` : `Tu meta: ${meta} min al día`),
        h('small', { class: 'suave' }, min >= meta ? 'Lo que sumes ahora también cuenta.' : 'Cuenta el tiempo en charla, reto y repaso.'),
        h('div', { id: 'nivel' }, lineaProgreso())
      )
    ),
    tarjetaApodo(),
    heroeTutora(),
    tarjetaRutina(),
    anioEnPuntos({ pequeno: true, alTocar: () => ir('#/progreso') }),
    repaso.length > 0 &&
      h(
        'div',
        { class: 'tarjeta repaso', id: 'repaso' },
        h('h3', {}, 'Tus errores más repetidos'),
        h('p', { class: 'suave pequeno' }, `${tutora().NOMBRE} te los hará practicar.`),
        h(
          'ul',
          {},
          repaso.map((e) =>
            h(
              'li',
              {},
              h('div', { class: 'tachado' }, e.dijiste),
              h('div', { class: 'bien' }, e.mejor),
              h('small', { class: 'suave' }, `${e.categoria} · ${e.veces} ${e.veces === 1 ? 'vez' : 'veces'}`)
            )
          )
        )
      )
  );
}

/** La tutora grande con su botón para hablar. Deslizar (o tocar los puntos) cambia de tutora. */
function heroeTutora() {
  const t = tutora();
  const av = new Avatar('grande', t.ID);
  if (t.ID === 'sabrina') setTimeout(() => av.antifaz(true), 250);
  const cambiar = (paso) => {
    const i = TUTORAS.findIndex((x) => x.ID === tutoraId());
    elegirTutora(TUTORAS[(i + paso + TUTORAS.length) % TUTORAS.length].ID);
    const viejo = document.querySelector('.heroe-tutora');
    if (viejo) viejo.replaceWith(heroeTutora());
    const hb = document.querySelector('#hablar-eva');
    if (hb) hb.focus({ preventScroll: true });
  };
  const caja = h(
    'div',
    { class: `heroe-tutora tutora-${t.ID}`, dataset: { tutora: t.ID } },
    h('div', { class: 'heroe-escena' }, av.el),
    h('div', { class: 'heroe-nombre' }, h('strong', {}, t.NOMBRE), h('span', {}, t.DESCRIPCION)),
    h(
      'button',
      { class: 'btn btn-heroe', id: 'hablar-eva', onclick: () => (desbloquear(true), ir('#/charla/libre')) },
      icono('mic'),
      'Hablar ahora'
    ),
    h(
      'div',
      { class: 'puntos', role: 'tablist', 'aria-label': 'Elegir tutora' },
      TUTORAS.map((x) =>
        h('button', {
          class: `punto${x.ID === t.ID ? ' activo' : ''}`,
          role: 'tab',
          'aria-selected': x.ID === t.ID ? 'true' : 'false',
          'aria-label': x.NOMBRE,
          onclick: () => x.ID !== t.ID && cambiar(TUTORAS.indexOf(x) - TUTORAS.findIndex((y) => y.ID === t.ID)),
        })
      )
    )
  );
  // Deslizar con el dedo (como un carrusel de iPhone).
  let x0 = null;
  caja.addEventListener('pointerdown', (e) => (x0 = e.clientX), { passive: true });
  caja.addEventListener(
    'pointerup',
    (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) cambiar(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );
  return caja;
}

/** Para quien hizo el cuestionario antes de la fase 1.2: pregunta cómo quiere que lo llame Eva. */
function tarjetaApodo() {
  const p = db().perfil;
  if (p.apodo || p.apodoPreguntado) return null;
  const campo = h('input', { class: 'campo', type: 'text', id: 'apodo-inicio', maxlength: '30', placeholder: 'Tu nombre o apodo', autocomplete: 'given-name' });
  const tarjeta = h(
    'form',
    {
      class: 'tarjeta',
      id: 'tarjeta-apodo',
      onsubmit: (e) => {
        e.preventDefault();
        p.apodo = campo.value.trim();
        p.apodoPreguntado = true;
        guardarPerfil(p);
        tarjeta.remove();
        aviso(p.apodo ? `¡Listo! ${tutora().NOMBRE} te llamará «${p.apodo}».` : 'Puedes ponerlo después en Perfil.');
      },
    },
    h('h3', {}, `¿Cómo quieres que te llame ${tutora().NOMBRE}?`),
    h('div', { class: 'apodo-inicio' }, campo, h('button', { class: 'btn btn-principal btn-chico', type: 'submit' }, 'Guardar'))
  );
  return tarjeta;
}

/** Fase 1.8: «Tu práctica de hoy»: 3 pasos con sus minutos; cada uno se marca solo al cumplirlo. */
function tarjetaRutina() {
  const e = estadoHoy();
  const esc = escenario(e.charla);
  const abrirCharla = () => (desbloquear(true), ir(`#/charla/${e.charla}`));
  const DETALLE = {
    repaso: e.quedan ? `${e.quedan} ${e.quedan === 1 ? 'cosa' : 'cosas'} de otros días, en voz alta` : 'Hoy no toca nada: tu tiempo pasa a la charla',
    charla: e.charla === 'libre' ? 'Charla libre con tu tutora' : `Situación: ${esc.icono} ${esc.nombre}`,
    reto: 'Reto de 1 minuto y «Dila tú»',
    leccion: e.leccion ? `«${e.leccion.titulo}»` : 'Ruta de lecciones', // fase 3A
  };
  const ACCION = { repaso: () => ir('#/repaso'), charla: abrirCharla, reto: () => (desbloquear(false), ir('#/reto')), leccion: () => (desbloquear(false), ir(e.leccion ? `#/leccion/${e.leccion.id}` : '#/lecciones')) };
  const siguiente = e.pasos.find((p) => !p.hecho);
  return h(
    'div',
    { class: `tarjeta rutina ${e.completa ? 'completa' : ''}`, id: 'rutina', dataset: { completa: String(e.completa) } },
    h('div', { class: 'rutina-cabecera' }, h('h2', {}, 'Tu práctica de hoy'), h('small', { class: 'suave' }, `${Math.min(e.total, e.meta)}/${e.meta} min`)),
    e.completa && h('p', { class: 'rutina-hecha' }, '🎉 Rutina completa. ¡Mañana más!'),
    h(
      'ol',
      { class: 'pasos-rutina' },
      e.pasos.map((p, i) =>
        h(
          'li',
          { class: `paso-rutina ${p.hecho ? 'hecho' : ''} ${siguiente === p ? 'siguiente' : ''}`, dataset: { paso: p.id } },
          h(
            'button',
            { type: 'button', class: 'paso-boton', onclick: ACCION[p.id], 'aria-label': `${p.titulo}, ${p.minutos} minutos${p.hecho ? ', hecho' : ''}` },
            h('span', { class: 'paso-num' }, p.hecho ? '✓' : String(i + 1)),
            h('span', { class: 'paso-texto' }, h('strong', {}, p.titulo), h('small', { class: 'suave' }, DETALLE[p.id])),
            h('span', { class: 'paso-min' }, p.minutos ? `${Math.min(p.hechos, p.minutos)}/${p.minutos} min` : '—')
          )
        )
      )
    ),
    h('small', { class: 'suave pequeno', id: 'dias-rutina' }, `Días con la rutina completa: ${e.dias}`)
  );
}
