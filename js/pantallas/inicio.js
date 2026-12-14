// Inicio: saludo de Eva, racha, minutos de hoy, botón Hablar y «Repaso de hoy».
import { h, aviso } from '../util.js';
import { db, rachaActual, minutosHoy, erroresTop, modoDemo, guardarPerfil } from '../store.js';
import { Avatar } from '../avatar.js';
import { ir } from '../app.js';
import { desbloquear } from '../voz.js';
import { lineaProgreso } from './resumen.js';
import { tutora } from '../tutoras.js';

function saludo() {
  const hora = new Date().getHours();
  return hora < 12 ? 'Good morning!' : hora < 19 ? 'Good afternoon!' : 'Good evening!';
}

export function inicio() {
  const meta = Number(db().perfil.minutos) || 10;
  const min = minutosHoy();
  const racha = rachaActual();
  const repaso = erroresTop(3);
  const t = tutora();
  const eva = new Avatar('chico', t.ID);
  if (t.ID === 'sabrina') eva.antifaz(true);

  return h(
    'section',
    { class: 'pantalla inicio' },
    h('header', { class: 'cabecera' }, h('div', { class: 'marca' }, 'hi'), modoDemo() && h('span', { class: 'etiqueta-demo' }, 'Modo demo')),
    h('div', { class: 'saludo' }, eva.el, h('div', { class: 'globo' }, h('strong', {}, saludo()), h('br'), h('span', { class: 'suave' }, '¿Practicamos un poco hoy?'))),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato', id: 'racha' }, h('span', { class: 'dato-num' }, `🔥 ${racha}`), h('span', { class: 'suave' }, racha === 1 ? 'día seguido' : 'días seguidos')),
      h(
        'div',
        { class: 'tarjeta dato', id: 'minutos' },
        h('span', { class: 'dato-num' }, `${min}/${meta}`),
        h('span', { class: 'suave' }, 'min de hoy'),
        h('div', { class: 'progreso' }, h('div', { class: 'progreso-lleno', style: `width:${Math.min(100, (min / meta) * 100)}%` }))
      )
    ),
    tarjetaApodo(),
    h('div', { class: 'tarjeta nivel-inicio', id: 'nivel' }, lineaProgreso()),
    h('button', { class: 'btn btn-principal btn-hablar', id: 'hablar-eva', onclick: () => { desbloquear(true); ir('#/charla/libre'); } }, `Hablar con ${t.NOMBRE}`),
    h('button', { class: 'tarjeta escenario situacion', id: 'situacion', onclick: () => ir('#/hablar') }, h('span', { class: 'emoji' }, '🎭'), h('span', {}, h('strong', {}, 'Practicar una situación'), h('br'), h('small', { class: 'suave' }, 'Restaurante, aeropuerto, entrevista y 5 más'))),
    repaso.length > 0 &&
      h(
        'div',
        { class: 'tarjeta repaso', id: 'repaso' },
        h('h3', {}, 'Repaso de hoy'),
        h('p', { class: 'suave pequeno' }, 'Tus errores más repetidos. Eva te los hará practicar.'),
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
        aviso(p.apodo ? `¡Listo! Eva te llamará «${p.apodo}».` : 'Puedes ponerlo después en Perfil.');
      },
    },
    h('h3', {}, '¿Cómo quieres que te llame Eva?'),
    h('div', { class: 'apodo-inicio' }, campo, h('button', { class: 'btn btn-principal btn-chico', type: 'submit' }, 'Guardar'))
  );
  return tarjeta;
}
