// Fase 3A: la ruta de lecciones (pestaña «Lecciones»). Camino vertical por nivel (A1 → B2), con las hechas con ✓.
// Fase 7B: arriba va la recomendada (la del foco del día) con su porqué; las de tu nivel y las anteriores están abiertas.
// Tocar una abre su vista previa (hoja) con «Empezar» y «Ya me lo sé».
// Lecciones nombradas con una frase de ejemplo (estructura tomada de la inspección; textos propios). 0 peticiones.
import { h } from '../util.js';
import { LECCIONES, NIVELES_LECCION, leccion } from '../lecciones-datos.js';
import { estado, apertura, resumenRuta, enCurso, PASOS, indice, porqueSiguiente } from '../lecciones.js';
import { mapa, nombreDe, Mayus } from '../alumno.js';
import { ir } from '../app.js';
import { desbloquear } from '../voz.js';
import { icono, macizo } from '../iconos.js';
import { segmentos, grupo, fila } from '../componentes.js';
import { comenta, fraseLecciones } from '../anfitriona.js';
import { hoyLocal } from '../util.js';
import { estadoHoy } from '../rutina.js';
import { verTaller, listas, hayNiveles, seArma } from '../tuyas.js';

const NOMBRE_PASO = ['Explicación', 'Decir en voz alta', 'Huecos', 'Mini charla'];

/** Qué falta para abrir las lecciones de un nivel: «60 % de A1 en camino o dominado (llevas 9 de 14)». */
function paraAbrir(nivel) {
  const antes = NIVELES_LECCION[NIVELES_LECCION.indexOf(nivel) - 1];
  const de = mapa().filter((x) => x.nivel === antes);
  const van = de.filter((x) => x.estado === 'camino' || x.estado === 'dominada').length;
  return { antes, van, hacen: Math.ceil(de.length * 0.6) };
}

export function lecciones() {
  const r = resumenRuta();
  const a = apertura();
  const sig = a.recomendada;
  const curso = enCurso();
  // Fase 9A: la hecha para ti: la que dejaste a medias, la de hoy o, si la del foco ya está hecha, la que esté lista.
  const mias = listas(hoyLocal());
  const dia = estadoHoy();
  const mia = mias.find((l) => curso && l.id === curso.id) || dia.tuya || (!(sig && sig.id === dia.foco.id) && mias[0]);
  const paso = mia && curso && curso.id === mia.id && curso.paso;
  const vista = h(
    'section',
    { class: 'pantalla pantalla-lecciones' },
    h('header', { class: 'cabecera' }, h('h1', { class: 'titulo-grande' }, 'Lecciones'), h('p', { class: 'suave', id: 'avance-ruta' }, `${r.hechas} de ${r.total} hechas · A1 → B2`)),
    comenta(r.hechas < r.total || !hayNiveles() ? fraseLecciones(r.hechas, r.total) : 'Las de siempre ya son tuyas. Ahora las escribo para ti.', { id: 'zuri-lecciones' }),
    mia
      ? h(
          'button',
          { type: 'button', class: 'ficha leccion-actual', id: 'leccion-tuya', dataset: { id: mia.id }, onclick: () => (desbloquear(false), ir(`#/leccion/${mia.id}`)) },
          h('span', { class: 'ficha-arriba' }, macizo('leccion'), h('small', {}, `${mia.banco ? 'Elegida' : 'Hecha'} para ti · ${leccion(mia.tema).nivel}`)),
          h('strong', { class: 'titulo-leccion', lang: 'en' }, mia.titulo),
          h('small', {}, `Para ${mia.metaEs}`),
          h('p', { class: 'porque-leccion', id: 'porque-leccion' }, porqueSiguiente(leccion(mia.tema))),
          segmentos((paso || 0) / 5, 5),
          h('span', { class: 'btn btn-principal btn-chico' }, paso ? `Seguir (paso ${paso + 1} de 5)` : 'Empezar')
        )
      : sig
      ? h(
          'button',
          { type: 'button', class: 'ficha leccion-actual', id: 'leccion-actual', onclick: () => (seArma(sig.id) ? (desbloquear(false), ir(`#/leccion/para-${sig.id}`)) : abrirVistaPrevia(sig.id)) },
          h('span', { class: 'ficha-arriba' }, macizo('leccion'), h('small', {}, seArma(sig.id) ? `Elegida para ti · ${sig.nivel}` : `Lección ${indice(sig.id) + 1} · ${sig.nivel}`)),
          h('strong', { class: 'titulo-leccion' }, seArma(sig.id) ? Mayus(nombreDe(sig.id)) : sig.titulo),
          h('small', {}, sig.estructura),
          h('p', { class: 'porque-leccion', id: 'porque-leccion' }, porqueSiguiente(sig)),
          segmentos(curso && curso.id === sig.id ? curso.paso / 4 : 0, seArma(sig.id) ? 5 : 4),
          h('span', { class: 'btn btn-principal btn-chico' }, curso && curso.id === sig.id ? `Seguir (paso ${curso.paso + 1} de 4)` : 'Empezar')
        )
      : r.hechas === r.total && !hayNiveles()
        ? h('div', { class: 'tarjeta', id: 'ruta-completa' }, h('h2', {}, '¡Terminaste la ruta A1-B2!'), h('p', { class: 'suave' }, 'Puedes repetir cualquier lección cuando quieras.'))
        : h('div', { class: 'tarjeta', id: 'ruta-al-dia' }, h('h2', {}, 'Vas al día'), h('p', { class: 'suave' }, r.hechas === r.total ? 'Tu siguiente lección se está preparando. Mientras, practica en silencio.' : 'Ya hiciste todas las lecciones abiertas. Practícalas en silencio y se abrirán las siguientes.')),
    grupo('', [
      hayNiveles() && fila({ id: 'conversacion', ico: 'charla', tono: 'morado', titulo: verTaller().dice ? 'Quieres dominar' : '¿Qué conversación quieres dominar?', detalle: verTaller().dice || 'Elige y tus lecciones irán de eso', alTocar: () => import('./conversacion.js').then((m) => m.abrirConversacion()) }),
      fila({ id: 'ir-escucha', ico: 'comprension', tono: 'menta', titulo: 'Escucha', detalle: 'Un audio corto y tres preguntas', alTocar: () => ir('#/escucha') }),
    ]),
    NIVELES_LECCION.map((nivel) =>
      h(
        'details', // abierto solo el nivel en el que vas; los demás, a un toque
        { class: 'tramo-ruta', dataset: { nivel }, open: nivel === (sig || LECCIONES[LECCIONES.length - 1]).nivel },
        h('summary', { class: 'titulo-tramo' }, { A1: 'Lo básico', A2: 'Me defiendo', B1: 'Converso', B2: 'Con soltura' }[nivel], h('small', {}, `${nivel} · ${LECCIONES.filter((l) => l.nivel === nivel && estado(l.id, a) === 'hecha').length} de ${LECCIONES.filter((l) => l.nivel === nivel).length}`)),
        h(
          'ol',
          { class: 'ruta' },
          LECCIONES.filter((l) => l.nivel === nivel).map((l) => {
            const e = estado(l.id, a);
            const i = indice(l.id);
            return h(
              'li',
              { class: `nodo-ruta ${e}`, dataset: { id: l.id, estado: e } },
              h(
                'button',
                { type: 'button', class: 'nodo-boton', onclick: () => abrirVistaPrevia(l.id), 'aria-label': `${l.titulo}. ${{ hecha: 'Hecha', actual: 'Recomendada hoy', abierta: 'Abierta', bloqueada: 'Aún no se abre' }[e]}` },
                h('span', { class: 'nodo-circulo', 'aria-hidden': 'true' }, e === 'hecha' ? icono('hecho') : String(i + 1)),
                h('span', { class: 'nodo-texto' }, h('strong', {}, l.titulo), h('small', { class: 'suave' }, l.estructura))
              )
            );
          })
        )
      )
    )
  );
  return vista;
}

/** Hoja con la vista previa de una lección: qué aprendes, sus 4 pasos y «Empezar» (o por qué está bloqueada). */
export function abrirVistaPrevia(id) {
  document.querySelector('.hoja-fondo')?.remove();
  const l = leccion(id);
  if (!l) return null;
  const e = estado(id);
  const curso = enCurso(id);
  const i = indice(id);
  const falta = e === 'bloqueada' ? paraAbrir(l.nivel) : null;
  const cerrar = () => {
    fondo.classList.add('saliendo');
    setTimeout(() => fondo.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  };
  const ir2 = (deNuevo) => {
    desbloquear(false);
    fondo.remove();
    ir(`#/leccion/${id}${deNuevo ? '/nueva' : ''}`);
  };
  const fondo = h(
    'div',
    { class: 'hoja-fondo', onclick: (ev) => ev.target === fondo && cerrar() },
    h(
      'div',
      { class: 'hoja', id: 'hoja-leccion', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'hoja-leccion-titulo', dataset: { id } },
      h('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
      h('small', { class: 'suave' }, `Lección ${i + 1} de ${LECCIONES.length} · ${l.nivel}`),
      h('h2', { id: 'hoja-leccion-titulo', class: 'titulo-leccion' }, l.titulo),
      h('p', { class: 'estructura-leccion' }, l.estructura),
      h('ol', { class: 'pasos-leccion' }, PASOS.map((_, k) => h('li', { class: curso && k < curso.paso ? 'hecho' : '' }, NOMBRE_PASO[k], k === 3 ? h('small', { class: 'suave' }, ` · ${l.charla.tema}`) : null))),
      h('p', { class: 'suave pequeno' }, 'Unos 5-7 minutos. Los pasos 1-3 no usan internet; la mini charla hace 1 petición por turno.'),
      e === 'bloqueada'
        ? h('div', { class: 'aviso-bloqueada', id: 'leccion-bloqueada' }, h('p', {}, `Las de ${l.nivel} se abren cuando lleves ${falta.hacen} estructuras de ${falta.antes} en camino o dominadas. Llevas ${falta.van}.`))
        : curso
          ? [
              h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'seguir-leccion', onclick: () => ir2(false) }, `Seguir donde ibas (paso ${curso.paso + 1} de 4)`),
              h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'reiniciar-leccion', onclick: () => ir2(true) }, 'Empezar de nuevo'),
            ]
          : h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'empezar-leccion', onclick: () => ir2(false) }, e === 'hecha' ? 'Repetir la lección' : 'Empezar'),
      (e === 'actual' || e === 'abierta') && h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'ya-me-lo-se', onclick: () => ir(`#/leccion/${id}/prueba`) }, 'Ya me lo sé (5 preguntas)'),
      e === 'hecha' && h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'practicar-callado', onclick: () => ir(`#/silencio/${id}`) }, icono('silencio'), 'Practicarla en silencio'),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', onclick: cerrar }, 'Cerrar')
    )
  );
  document.body.append(fondo);
  return fondo;
}
