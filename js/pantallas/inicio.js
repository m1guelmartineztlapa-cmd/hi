// Inicio (fase 1.6, aspecto de app de iPhone): nivel y racha arriba, la tutora grande con «Hablar» a un toque
// (se cambia deslizando o con los puntos), la meta de hoy, situaciones en fila y el repaso.
import { h, aviso } from '../util.js';
import { db, rachaActual, minutosHoy, erroresTop, modoDemo, guardarPerfil, apodo } from '../store.js';
import { Avatar } from '../avatar.js';
import { ir } from '../app.js';
import { desbloquear } from '../voz.js';
import { lineaProgreso } from './resumen.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { ESCENARIOS } from '../datos.js';
import { icono } from '../iconos.js';
import { estadoHoy, metaMinutos } from '../rutina.js';
import { escenario } from '../datos.js';

function saludo() {
  const hora = new Date().getHours();
  return hora < 12 ? 'Good morning' : hora < 19 ? 'Good afternoon' : 'Good evening';
}

export function inicio() {
  const meta = metaMinutos(); // fase 1.8: 20 min por defecto, ajustable en Perfil
  const min = minutosHoy();
  const racha = rachaActual();
  const repaso = erroresTop(3);
  const nombre = apodo();
  const lleno = Math.min(100, Math.round((min / meta) * 100));

  return h(
    'section',
    { class: 'pantalla inicio' },
    h(
      'header',
      { class: 'barra-top' },
      h('span', { class: 'pildora', id: 'nivel-pill', title: 'Tu nivel' }, `🇺🇸 ${db().perfil.nivel || 'A1'}`),
      h('span', { class: 'marca marca-chica' }, 'hi'),
      h(
        'span',
        { class: 'fila-pildoras' },
        modoDemo() && h('span', { class: 'etiqueta-demo' }, 'Demo'),
        h('span', { class: 'pildora racha', id: 'racha', 'aria-label': `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'}` }, `🔥 ${racha}`)
      )
    ),
    h('h1', { class: 'titulo-grande' }, `${saludo()}${nombre ? `, ${nombre}` : ''}`),
    h('p', { class: 'subtitulo' }, '¿Practicamos un poco hoy?'),
    tarjetaApodo(),
    heroeTutora(),
    h(
      'div',
      { class: 'tarjeta meta-hoy', id: 'minutos' },
      h('div', { class: 'anillo', style: `--lleno:${lleno}`, role: 'img', 'aria-label': `${min} de ${meta} minutos hoy` }, h('span', {}, `${min}`)),
      h('div', { class: 'meta-texto' }, h('strong', {}, `${min}/${meta} min de hoy`), h('div', { id: 'nivel' }, lineaProgreso()))
    ),
    tarjetaRutina(),
    h(
      'div',
      { class: 'titulo-seccion' },
      h('h2', {}, 'Situaciones'),
      h('button', { class: 'enlace', id: 'situacion', onclick: () => ir('#/hablar') }, 'Ver todas')
    ),
    h(
      'div',
      { class: 'carrusel', role: 'list' },
      ESCENARIOS.slice(0, 6).map((e) =>
        h(
          'button',
          { class: 'tarjeta mini-escenario', role: 'listitem', onclick: () => (desbloquear(true), ir(`#/charla/${e.id}`)) },
          h('span', { class: 'emoji-circulo' }, e.icono),
          h('small', { class: 'categoria' }, e.categoria),
          h('strong', {}, e.nombre),
          h('small', { class: 'duracion' }, icono('reloj'), `${e.minutos} min`)
        )
      )
    ),
    repaso.length > 0 &&
      h(
        'div',
        { class: 'tarjeta repaso', id: 'repaso' },
        h('h3', {}, 'Tus errores más repetidos'),
        h('p', { class: 'suave pequeno' }, `Tus errores más repetidos. ${tutora().NOMBRE} te los hará practicar.`),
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
      `Hablar con ${t.NOMBRE}`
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
  };
  const ACCION = { repaso: () => ir('#/repaso'), charla: abrirCharla, reto: () => (desbloquear(false), ir('#/reto')) };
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
