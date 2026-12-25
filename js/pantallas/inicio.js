// Inicio (fase 5): la tutora en grande con «Hablar ahora», los minutos de hoy y la práctica del día en tarjetas de color.
// La tutora se cambia deslizando o con los puntos. Sin adornos que no ayuden a decidir qué hacer ahora.
import { h, aviso, hoyLocal } from '../util.js';
import { db, rachaActual, modoDemo, guardar, guardarPerfil, apodo, leerNube } from '../store.js';
import { barraMeta, hoyEnMeta, fechaLarga, segmentos, tiraDias } from '../componentes.js';
import { tocaRespaldo, posponer, sacarRespaldo, diasSinRespaldo, diasSinSubir, hayAlgoQueGuardar } from '../respaldo.js';
import { crearAvatar } from '../avatar.js';
import { ir } from '../app.js';
import { desbloquear } from '../voz.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { icono, macizo } from '../iconos.js';
import { estadoHoy } from '../rutina.js';
import { foco, nombreDe, Mayus } from '../alumno.js';
import { seArma } from '../tuyas.js';
import { tocaSemana } from '../semana.js';
import { comprobado, ofrecerUbicacion, posponerUbicacion, estadoExamen, pruebas, porConfirmar } from '../nivel.js';
import { escenario } from '../datos.js';
import { carrusel, entrarDeLado } from '../movimiento.js';
import { fraseInicio } from '../anfitriona.js';
import { pendientes } from '../repaso.js';
import { prepararRepaso } from './repaso.js';

function saludo() {
  const hora = new Date().getHours();
  return hora < 12 ? 'Good morning' : hora < 19 ? 'Good afternoon' : 'Good evening';
}

/** Fase 7B: en qué trabajan hoy la lección, la charla y la práctica, y por qué. */
function lineaFoco() {
  const f = foco();
  return h('p', { class: 'foco-hoy', id: 'foco-hoy', dataset: { id: f.id } }, 'Hoy: ', h('strong', {}, f.nombre), `. ${f.porqueCorto}`);
}

/** Una tarjeta fina arriba: qué es, un botón y, si se puede dejar para otro día, «Luego». */
function avisoFino({ id, titulo, detalle, boton, alTocar, alPosponer, despues = 'Luego' }) {
  const caja = h(
    'div',
    { class: 'tarjeta aviso-respaldo aviso-nivel', id },
    h('p', {}, h('strong', {}, titulo), h('small', {}, detalle)),
    h('div', { class: 'fila' }, h('button', { type: 'button', class: 'btn btn-principal btn-chico', id: `${id}-ir`, onclick: alTocar }, boton), alPosponer && h('button', { type: 'button', class: 'btn btn-secundario btn-chico', id: `${id}-luego`, onclick: () => (alPosponer(), caja.remove()) }, despues))
  );
  return caja;
}

/** Fase 7B: la prueba de ubicación hasta que la hagas, o el examen cuando se abre o te falta la parte hablada. */
function avisoNivel() {
  const e = estadoExamen();
  const examen = { titulo: `Examen de ${e.nivel}`, alTocar: () => ir('#/examen') };
  if (e.estado === 'hablado') return avisoFino({ ...examen, id: 'aviso-examen', detalle: `Te falta ${e.falta}. Hasta el ${fechaLarga(e.vence)}.`, boton: 'Terminar' });
  if (e.estado === 'amedias') return avisoFino({ ...examen, id: 'aviso-examen', detalle: 'Lo tienes a medias.', boton: 'Seguir' });
  if (tocaSemana()) return avisoFino({ id: 'aviso-semana', titulo: 'Tu semana', detalle: 'Qué avanzó y qué sigue.', boton: 'Ver', alTocar: () => ir('#/semana') });
  const u = porConfirmar();
  if (ofrecerUbicacion()) return avisoFino({ id: 'aviso-ubicacion', titulo: u ? `${u.nivel}, por confirmar` : `${db().perfil.nivel || 'A1'}, sin comprobar`, detalle: u ? `Falta escuchar y hablar. Hasta el ${fechaLarga(u.vence)}.` : pruebas().aMedias ? 'Tienes la prueba a medias.' : '15 minutos para saber tu nivel.', boton: u ? 'Terminar' : pruebas().aMedias ? 'Seguir' : 'Empezar', alTocar: () => ir('#/ubicacion'), alPosponer: posponerUbicacion });
  if (e.estado === 'abierto' && !(pruebas().pospuesta > hoyLocal())) return avisoFino({ ...examen, id: 'aviso-examen', detalle: 'Ya está abierto: unos 15 minutos.', boton: 'Empezar', alPosponer: posponerUbicacion });
  return null;
}

export function inicio() {
  const nombre = apodo();
  setTimeout(() => prepararRepaso(pendientes().slice(0, 6)), 1500); // el repaso de hoy suena al primer toque
  return h(
    'section',
    { class: 'pantalla inicio' },
    h(
      'header',
      { class: 'cabeza' },
      h('p', { class: 'cabeza-fecha' }, fechaLarga(hoyLocal()), modoDemo() && h('span', { class: 'etiqueta-demo' }, 'Demo')),
      h('button', { type: 'button', class: 'cabeza-nivel', id: 'nivel-pill', onclick: () => ir('#/progreso'), 'aria-label': `Tu nivel: ${db().perfil.nivel || 'A1'}${comprobado() ? '' : ', sin comprobar'}. Ver progreso` }, db().perfil.nivel || 'A1'),
      h('h1', { class: 'titulo-grande' }, `${saludo()}${nombre ? `, ${nombre}` : ''}`),
      lineaFoco()
    ),
    tarjetaApodo(),
    avisoNivel(),
    avisoNube(),
    heroeTutora(),
    tarjetaRutina(),
    avisoRespaldo()
  );
}

/** Fase 8A: la invitación a encender el respaldo automático (una sola vez) y el aviso si lleva más de 7 días sin subir. */
function avisoNube() {
  const n = leerNube();
  if (n && n.activo) {
    const dias = diasSinSubir(n);
    return n.fallo && dias > 7 ? h('p', { class: 'foco-hoy', id: 'nube-atrasada' }, h('a', { href: '#/perfil/datos' }, `Tu copia automática lleva ${dias} días sin subir.`)) : null;
  }
  if (db().ajustes.nubeAvisada || (n && n.confirmado) || !hayAlgoQueGuardar()) return null;
  const visto = () => ((db().ajustes.nubeAvisada = true), guardar());
  return avisoFino({ id: 'aviso-nube', titulo: 'Que no se pierda nada', detalle: 'Una copia al día, cifrada y sola.', boton: 'Encender', alTocar: () => (visto(), document.getElementById('aviso-nube').remove(), import('./nube.js').then((m) => m.encender())), alPosponer: visto, despues: 'No, gracias' });
}

/** Cada dos semanas, al final de Inicio: dos toques y tus datos quedan también fuera del teléfono. */
function avisoRespaldo() {
  if (!tocaRespaldo()) return null;
  const quitar = () => caja.remove();
  const caja = h(
    'div',
    { class: 'tarjeta aviso-respaldo', id: 'aviso-respaldo' },
    h('p', {}, h('strong', {}, 'Guarda tus datos'), h('small', {}, db().ajustes.ultimoRespaldo ? `Tu último respaldo es de hace ${diasSinRespaldo()} días.` : 'Tu progreso vive solo en este teléfono.')),
    h('div', { class: 'fila' }, h('button', { type: 'button', class: 'btn btn-principal btn-chico', id: 'guardar-respaldo', onclick: async () => (await sacarRespaldo()) && (quitar(), aviso('Respaldo guardado.')) }, 'Guardar'), h('button', { type: 'button', class: 'btn btn-secundario btn-chico', id: 'luego-respaldo', onclick: () => (posponer(), quitar()) }, 'Luego'))
  );
  return caja;
}

/** La tutora grande con su botón para hablar. Deslizar (o tocar los puntos) cambia de tutora. */
function heroeTutora() {
  const t = tutora();
  const av = crearAvatar('escena', t.ID);
  const cambiar = (paso) => {
    const i = TUTORAS.findIndex((x) => x.ID === tutoraId());
    elegirTutora(TUTORAS[(i + paso + TUTORAS.length) % TUTORAS.length].ID);
    const viejo = document.querySelector('.heroe-tutora');
    const nuevo = heroeTutora();
    if (viejo) viejo.replaceWith(nuevo);
    const hb = document.querySelector('#hablar-eva');
    if (hb) hb.focus({ preventScroll: true });
    return nuevo.querySelector('.heroe-pieza');
  };
  const caja = h(
    'div',
    { class: `heroe-tutora tutora-${t.ID}`, dataset: { tutora: t.ID } },
    h('div', { class: 'heroe-pieza' }, h('div', { class: 'heroe-escena' }, av.el), h('div', { class: 'heroe-nombre' }, h('strong', {}, t.NOMBRE), h('span', { class: 'heroe-dice' }, fraseInicio(t.ID, hoyEnMeta())))),
    h(
      'button',
      { class: 'btn btn-heroe', id: 'hablar-eva', onclick: () => (desbloquear(true), ir('#/charla/libre')) },
      icono('mic'),
      'Hablar ahora'
    ),
    h('button', { class: 'btn btn-callado', id: 'en-silencio', onclick: () => ir('#/silencio') }, icono('silencio'), 'En silencio'),
    h(
      'div',
      { class: 'puntos', role: 'tablist', 'aria-label': 'Elegir tutora' },
      TUTORAS.map((x) =>
        h('button', {
          class: `punto${x.ID === t.ID ? ' activo' : ''}`,
          role: 'tab',
          'aria-selected': x.ID === t.ID ? 'true' : 'false',
          'aria-label': x.NOMBRE,
          onclick: () => {
            const paso = TUTORAS.indexOf(x) - TUTORAS.findIndex((y) => y.ID === t.ID);
            if (paso) entrarDeLado(cambiar(paso), Math.sign(paso));
          },
        })
      )
    )
  );
  // Deslizar con el dedo (como un carrusel de iPhone).
  carrusel(caja, caja.querySelector('.heroe-pieza'), cambiar);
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

const CORTO = { repaso: 'Repaso', leccion: 'Lección', practica: 'En silencio', escucha: 'Escucha', charla: 'Charla', reto: 'Reto' };

/** «Tu práctica de hoy»: los pasos del día en tarjetas de color; cada una se llena sola al cumplirla. La última es la racha. */
function tarjetaRutina() {
  const e = estadoHoy();
  const racha = rachaActual();
  const DETALLE = {
    repaso: e.quedan ? `${e.quedan} ${e.quedan === 1 ? 'cosa' : 'cosas'} por repasar` : 'Hoy no toca nada',
    charla: e.charla === 'libre' ? 'De lo que quieras' : escenario(e.charla).nombre,
    reto: 'Un minuto sin parar',
    leccion: seArma(e.leccion.id) ? Mayus(nombreDe(e.leccion.id)) : e.leccion.titulo, // fase 3A; 7B: la del foco de hoy; 9A: si aún no está armada, de qué va
    practica: `Practica: ${e.foco.nombre}`,
    escucha: 'Un audio y tres preguntas',
  };
  const ACCION = { repaso: () => ir('#/repaso'), charla: () => (desbloquear(true), ir(`#/charla/${e.charla}`)), reto: () => (desbloquear(false), ir('#/reto')), leccion: () => (desbloquear(false), ir(`#/leccion/${seArma(e.leccion.id) ? 'para-' : ''}${e.leccion.id}`)), practica: () => ir(`#/silencio/${e.foco.id}`), escucha: () => ir('#/escucha') };
  const siguiente = e.pasos.find((p) => !p.hecho);
  return h(
    'div',
    { class: `rutina${e.completa ? ' completa' : ''}`, id: 'rutina', dataset: { completa: String(e.completa) } },
    h('div', { class: 'rutina-cabecera' }, h('h2', {}, 'Tu práctica de hoy'), barraMeta({ alCambiar: () => ir('#/inicio') })),
    e.completa && h('p', { class: 'rutina-hecha' }, 'Rutina completa. ¡Mañana más!'),
    h(
      'ol',
      { class: 'pasos-rutina' },
      e.pasos.map((p) =>
        h(
          'li',
          { class: `paso-rutina ${p.hecho ? 'hecho' : ''} ${siguiente === p ? 'siguiente' : ''}`, dataset: { paso: p.id } },
          h(
            'button',
            { type: 'button', class: 'ficha paso-boton', onclick: ACCION[p.id], 'aria-label': `${p.titulo}, ${p.minutos} minutos${p.hecho ? ', hecho' : ''}` },
            h('span', { class: 'ficha-arriba' }, macizo({ practica: 'silencio', escucha: 'comprension' }[p.id] || p.id), p.hecho && h('span', { class: 'ficha-hecho' }, icono('hecho'))),
            h('span', { class: 'paso-texto' }, h('strong', {}, CORTO[p.id]), h('small', {}, DETALLE[p.id])),
            segmentos(p.hecho ? 1 : p.hechos / p.minutos, 5),
            h('span', { class: 'paso-min' }, p.minutos ? `${Math.min(p.hechos, p.minutos)}/${p.minutos} min` : 'Libre')
          )
        )
      ),
      h(
        'li',
        { class: 'paso-racha' },
        h(
          'button',
          { type: 'button', class: 'ficha', id: 'racha', onclick: () => ir('#/progreso'), 'aria-label': `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'} con tu meta. Ver progreso` },
          h('span', { class: 'ficha-arriba' }, macizo('racha')),
          h('span', { class: 'paso-texto' }, h('strong', { class: 'racha-num' }, String(racha)), h('small', {}, racha === 1 ? 'día seguido' : 'días seguidos')),
          tiraDias()
        )
      )
    )
  );
}
