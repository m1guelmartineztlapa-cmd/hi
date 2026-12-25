// Perfil: una portada corta con filas agrupadas (como Ajustes del iPhone) y una subpantalla por tema: #/perfil/<tema>.
// La portada enseña el valor de ahora de cada cosa; el detalle y lo que casi nunca se toca viven dentro.
import { h, aviso, hoyLocal } from '../util.js';
import { PREGUNTAS } from '../datos.js';
import { db, guardar, guardarPerfil, leerClave, borrarClave, claveDe, rachaActual, validarRespaldo, importar, borrarTodo, modoDemo, apodo, leerNube } from '../store.js';
import { calcularRacha } from '../racha.js';
import { vocesIngles, mejorVoz, hablar, desbloquear, motorActivo, alUsarRespaldo } from '../voz.js';
import * as google from '../tts-google.js';
import * as edge from '../tts-edge.js';
import { OPCIONES_SILENCIO, silencioParaParar } from '../grabadora.js';
import { puntos, olvidar } from '../aprendizaje.js';
import { bloqueClave } from './onboarding.js';
import { ir } from '../app.js';
import { pruebas, comprobado, textoNivel, nivelActual } from '../nivel.js';
import { prioridad, foco, Mayus } from '../alumno.js';
import * as diag from '../diag.js';
import { metaMinutos } from '../rutina.js';
import { abrirHojaMeta, cabezaSub, fila, grupo } from '../componentes.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import * as peldano from '../peldano.js';
import { crearAvatar } from '../avatar.js';
import { icono, macizo } from '../iconos.js';
import { VERSION } from '../version.js';
import { DE_GEMINI } from '../tuyas.js';
import { buscar } from '../actualizar.js';
import { sacarRespaldo, diasSinRespaldo, ultimaCopia, borrarCopias, quitarClaveDeCopias } from '../respaldo.js';

const TEMAS = { tutora: temaTutora, conversacion: temaConversacion, respuestas: temaRespuestas, sabe: temaSabe, datos: temaDatos, gemini: temaGemini, diagnostico: temaDiagnostico, icono: temaIcono };

export function perfil(sub) {
  if (sub === 'ajustes') sub = 'gemini'; // así lo llaman los avisos de «falta la clave»
  const tema = TEMAS[sub];
  if (!tema) return portada();
  const [titulo, ...hijos] = tema();
  return h('section', { class: 'pantalla perfil', dataset: { tema: sub } }, cabezaSub(titulo, '#/perfil', 'Perfil'), hijos);
}

// ---------- Portada ----------
function portada() {
  const d = db();
  const p = d.perfil;
  const nombre = apodo();
  const t = tutora();
  const abrir = (sub) => () => ir(`#/perfil/${sub}`);
  const sabe = puntos().length + (d.sobreTi || []).length;
  const charlas = d.sesiones.length;
  return h(
    'section',
    { class: 'pantalla perfil' },
    h('header', { class: 'cabecera' }, h('h1', { class: 'titulo-grande' }, 'Perfil')),
    h(
      'button',
      { type: 'button', class: 'tarjeta yo', id: 'yo', onclick: abrir('respuestas') },
      h('span', { class: 'yo-inicial', 'aria-hidden': 'true' }, nombre ? nombre[0].toUpperCase() : macizo('perfil')),
      h('span', { class: 'fila-info' }, h('strong', {}, nombre || 'Ponle tu nombre'), h('small', {}, `Nivel ${nivelActual()} · ${charlas} ${charlas === 1 ? 'sesión' : 'sesiones'} · ${d.vocabulario.length} ${d.vocabulario.length === 1 ? 'palabra' : 'palabras'}`)),
      icono('flecha', 'ico-flecha')
    ),
    grupo('Tu práctica', [
      fila({ id: 'fila-meta', ico: 'objetivo', tono: 'azul', titulo: 'Meta diaria', valor: `${metaMinutos()} min`, alTocar: () => abrirHojaMeta(() => ir('#/perfil')) }),
      fila({ id: 'fila-tutora', ico: 'sonido', tono: 'morado', titulo: 'Tutora y voz', valor: t.NOMBRE, alTocar: abrir('tutora') }),
      fila({ id: 'fila-conversacion', ico: 'charla', tono: 'menta', titulo: 'Conversación', valor: `Peldaño ${peldano.actual()}`, alTocar: abrir('conversacion') }),
    ]),
    grupo('Sobre ti', [
      fila({ id: 'fila-respuestas', ico: 'gramatica', tono: 'naranja', titulo: 'Tus respuestas', alTocar: abrir('respuestas') }),
      fila({ id: 'fila-sabe', ico: 'idea', tono: 'naranja', titulo: `Lo que ${t.NOMBRE} sabe de ti`, valor: sabe ? String(sabe) : 'Nada aún', alTocar: abrir('sabe') }),
    ]),
    h('section', { class: 'grupo', id: 'aspecto' }, h('h2', { class: 'grupo-titulo' }, 'Aspecto'), selectorAspecto()),
    grupo('La app', [
      filaActualizar(),
      fila({ id: 'fila-datos', ico: 'nube', tono: 'verde', titulo: 'Respaldo y datos', valor: textoRespaldo(), alTocar: abrir('datos') }),
      fila({ id: 'fila-gemini', ico: 'llave', tono: 'morado', titulo: 'Conexión con Gemini', valor: modoDemo() ? 'Modo demo' : 'Conectada', alTocar: abrir('gemini') }),
      fila({ id: 'fila-diagnostico', ico: 'pulso', tono: 'rojo', titulo: 'Diagnóstico', alTocar: abrir('diagnostico') }),
      // Solo en iPhone y iPad: es donde el icono se queda como estaba al agregar la app.
      'standalone' in window.navigator && fila({ id: 'fila-icono', ico: 'cambiar', tono: 'azul', titulo: 'Cambiar el icono', alTocar: abrir('icono') }),
    ]),
    h('p', { class: 'suave pequeno centrado', id: 'licencias' }, 'Palabras frecuentes: ', h('a', { href: 'https://www.newgeneralservicelist.com', target: '_blank', rel: 'noopener' }, 'New General Service List 1.2'), ', de Browne, Culligan y Phillips. Licencia ', h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es', target: '_blank', rel: 'noopener' }, 'CC BY-SA 4.0'), '; traducciones, definiciones y ejemplos añadidos por hi.'),
    h('p', { class: 'suave pequeno centrado', id: 'creditos-zuri' }, 'Zuri parte de una imagen de Miguel. Su modelo, su pelo y sus gestos están hechos en Blender.')
  );
}

const textoRespaldo = () => ((leerNube() || {}).activo ? 'Automático' : textoArchivo());
function textoArchivo() {
  if (!db().ajustes.ultimoRespaldo) return 'Sin respaldo';
  const n = diasSinRespaldo();
  return n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : `Hace ${n} días`;
}

/** Siempre a la vista: dice qué versión tienes y, al tocarla, busca otra y la instala. */
function filaActualizar() {
  const DICE = {
    'al-dia': 'Ya tienes la última versión.',
    nueva: 'Hay una nueva: la app se recarga sola.',
    'sin-red': 'Sin internet: inténtalo cuando tengas señal.',
    'no-disponible': 'Ahora no se puede comprobar. Cierra la app y ábrela otra vez.',
  };
  const b = fila({
    id: 'buscar-actualizacion',
    ico: 'actualizar',
    tono: 'azul',
    titulo: 'Buscar actualizaciones',
    detalle: 'Se actualiza sola al abrirla',
    valor: VERSION,
    flecha: false,
    alTocar: async () => {
      const nota = b.querySelector('small');
      if (b.disabled) return;
      b.disabled = true;
      nota.textContent = 'Buscando…';
      nota.textContent = DICE[await buscar()];
      b.disabled = false;
    },
  });
  b.querySelector('small').setAttribute('aria-live', 'polite');
  return b;
}

// ---------- Tutora y voz ----------
function temaTutora() {
  const d = db();
  const voces = vocesIngles();
  if (!voces.length && window.speechSynthesis && window.speechSynthesis.addEventListener) {
    const repintar = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', repintar);
      if (location.hash === '#/perfil/tutora') ir(location.hash);
    };
    window.speechSynthesis.addEventListener('voiceschanged', repintar);
  }
  // Eva (cálida) o Zuri (cebra universitaria, pícara): se elige viéndolas.
  const CARACTER = { eva: 'Cálida y paciente', zuri: 'Pícara, te reta y te corrige sin rodeos' };
  const tarjetas = TUTORAS.map((t) =>
    h(
      'button',
      {
        type: 'button',
        class: 'ficha tutora-op',
        dataset: { tutora: t.ID },
        onclick: () => {
          elegirTutora(t.ID);
          marcar();
        },
      },
      crearAvatar('chico', t.ID).el,
      h('strong', {}, t.NOMBRE),
      h('small', {}, CARACTER[t.ID] || '')
    )
  );
  const marcar = () => tarjetas.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tutora === tutoraId())));
  marcar();

  // Edge por defecto; Google solo aparece si hay clave de Google; la del teléfono, siempre.
  const hayGoogle = !!google.leerClaveTts();
  const motorGuardado = d.ajustes.motorVoz === 'google' && !hayGoogle ? 'edge' : d.ajustes.motorVoz || 'edge';
  const selMotor = selector(
    'De dónde sale la voz',
    [['edge', 'Natural (Edge)'], ...(hayGoogle ? [['google', 'Google, con tu clave']] : []), ['sistema', 'La del teléfono']],
    motorGuardado,
    (v) => {
      d.ajustes.motorVoz = v;
      guardar();
      mostrarSelectores();
      probarVoz();
    },
    'motor-voz'
  );
  const cambiaVoz = (campo) => (v) => {
    d.ajustes[campo] = v;
    guardar();
    probarVoz();
  };
  const selGoogle = selector('Voz', google.VOCES, google.vozElegida(), cambiaVoz('vozGoogle'), 'voz-google');
  const selEdge = selector('Voz', edge.VOCES, edge.vozElegida(), cambiaVoz('vozEdge'), 'voz-edge');
  const actual = mejorVoz();
  const selVoz = selector('Voz del teléfono', voces.length ? voces.map((v) => [v.name, `${v.name} · ${v.lang}${v.localService ? '' : ' · en línea'}`]) : [['', 'Voz del sistema (en-US)']], actual ? actual.name : '', cambiaVoz('voz'), 'voz');
  const mostrarSelectores = () => {
    const m = d.ajustes.motorVoz || 'edge';
    selEdge.hidden = m !== 'edge';
    selGoogle.hidden = m !== 'google';
  };
  mostrarSelectores();

  const vozActual = h('p', { class: 'suave pequeno', id: 'voz-actual', 'aria-live': 'polite' });
  const textoVozActual = () => {
    if (motorActivo() === 'edge') return `Suena ${(edge.VOCES.find(([id]) => id === edge.vozElegida()) || [, 'la voz natural'])[1].split(' ·')[0]}. Si falla, la del teléfono.`;
    if ((d.ajustes.motorVoz || 'edge') === 'edge') return 'La voz natural no está disponible: suena la del teléfono.';
    if (motorActivo() === 'google') return `Suena Google, «${google.vozElegida().replace('en-US-Chirp3-HD-', '')}». Si falla, la del teléfono.`;
    const v = mejorVoz();
    return v ? `Suena «${v.name}» (${v.lang}).` : 'No hay voces en inglés en este teléfono.';
  };
  vozActual.textContent = textoVozActual();
  const probarVoz = () => {
    desbloquear(false);
    vozActual.textContent = textoVozActual();
    alUsarRespaldo((txt) => (vozActual.textContent = txt));
    hablar(`Hi! I'm ${tutora().NOMBRE}. Let's practice English together. How was your day?`);
  };
  const vel = h('input', { type: 'range', min: '0.7', max: '1.2', step: '0.05', value: String(d.ajustes.velocidad), class: 'deslizador', id: 'velocidad', 'aria-label': 'Velocidad de la voz' });
  const velTxt = h('span', { class: 'suave' }, `${Number(d.ajustes.velocidad).toFixed(2)}×`);
  vel.addEventListener('input', () => {
    d.ajustes.velocidad = Number(vel.value);
    velTxt.textContent = `${Number(vel.value).toFixed(2)}×`;
    guardar();
  });
  vel.addEventListener('change', probarVoz);

  return [
    'Tutora y voz',
    h('div', { class: 'tutoras-op', id: 'elegir-tutora', role: 'group', 'aria-label': 'Tutora' }, tarjetas),
    h(
      'div',
      { class: 'tarjeta' },
      selMotor,
      selEdge,
      selGoogle,
      h('div', { class: 'etiqueta-campo' }, h('span', { class: 'campo-titulo' }, 'Velocidad', velTxt), vel),
      vozActual,
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'probar-voz', onclick: probarVoz }, icono('sonido'), 'Escuchar')
    ),
    h(
      'details',
      { class: 'tarjeta mas-opciones', id: 'mas-voz' },
      h('summary', {}, 'Más opciones de voz'),
      selVoz,
      h('p', { class: 'suave pequeno' }, 'La del teléfono solo se usa si la otra falla, y con el iPhone en silencio no se oye.'),
      h('p', { class: 'suave pequeno', id: 'voz-mejorada' }, 'Para que suene mejor: Ajustes › Accesibilidad › Contenido leído › Voces › Inglés, y descarga «Ava (Premium)». hi la usa sola.'),
      claveGoogle(() => {
        const sm = selMotor.querySelector('select');
        if (!sm.querySelector('option[value="google"]')) sm.querySelector('option[value="sistema"]').before(h('option', { value: 'google' }, 'Google, con tu clave'));
        sm.value = d.ajustes.motorVoz || 'edge';
        mostrarSelectores();
        probarVoz();
      })
    ),
  ];
}

/** Clave de Google Cloud Text-to-Speech (opcional). Se guarda solo en este teléfono. */
function claveGoogle(probarVoz) {
  const hay = !!google.leerClaveTts();
  const entrada = h('input', { type: 'password', class: 'campo', id: 'entrada-clave-tts', placeholder: 'Pega aquí la clave de la voz', autocomplete: 'off', spellcheck: 'false', value: google.leerClaveTts(), 'aria-label': 'Clave de la voz de Google' });
  const estado = h('p', { class: 'estado-clave suave', id: 'estado-clave-tts', 'aria-live': 'polite' }, hay ? 'Hay una clave guardada en este teléfono.' : '');
  const probar = h('button', { type: 'button', class: 'btn btn-secundario', id: 'probar-clave-tts' }, 'Guardar y probar');
  probar.addEventListener('click', async () => {
    if (!entrada.value.trim()) return (estado.textContent = 'Primero pega la clave.');
    desbloquear(false);
    google.guardarClaveTts(entrada.value);
    probar.disabled = true;
    estado.textContent = 'Probando…';
    const t0 = performance.now();
    try {
      await google.sintetizar("Hi! Let's practice English together. How was your day?", { forzar: true });
      estado.textContent = `La clave funciona (la voz tardó ${((performance.now() - t0) / 1000).toFixed(1)} s).`;
      if (!db().ajustes.motorVoz) db().ajustes.motorVoz = 'google';
      guardar();
      probarVoz();
    } catch (e) {
      estado.textContent = `${e.message}`;
    } finally {
      probar.disabled = false;
    }
  });
  return h(
    'div',
    { id: 'clave-tts', class: 'clave-google' },
    h('h3', {}, 'Voz de Google (opcional)'),
    h('p', { class: 'suave pequeno' }, 'Usa otra clave, distinta de la de Gemini: la de Google Cloud con «Cloud Text-to-Speech» activada. Tu respaldo la incluye.'),
    h('div', { class: 'bloque-clave' }, entrada, h('div', { class: 'fila' }, probar), estado),
    hay &&
      h('button', {
        type: 'button',
        class: 'btn btn-texto',
        onclick: () => {
          if (!confirm('¿Borrar la clave de la voz de este teléfono?')) return;
          google.borrarClaveTts();
          quitarClaveDeCopias('hi.claveTts');
          ir('#/perfil/tutora');
        },
      }, 'Borrar la clave de la voz')
  );
}

// ---------- Conversación ----------
function temaConversacion() {
  const d = db();
  const p = d.perfil;
  return [
    'Conversación',
    h(
      'div',
      { class: 'tarjeta' },
      selectorPeldano(),
      selector('Corrección', PREGUNTAS.find((q) => q.id === 'correccion').opciones.map((o) => [o.v, o.t]), p.correccion, (v) => {
        p.correccion = v;
        guardarPerfil(p);
      }),
      selector(
        'Si te quedas a medias, espera',
        OPCIONES_SILENCIO.map((n) => [String(n), `${n} segundos${n === 3 ? ' (recomendado)' : n === 2 ? ' (más rápido)' : ' (más tiempo para pensar)'}`]),
        String(silencioParaParar()),
        (v) => {
          d.ajustes.silencio = Number(v);
          guardar();
        },
        'silencio'
      )
    ),
    h(
      'div',
      { class: 'tarjeta interruptores' },
      interruptor('traduccion', 'Mostrar siempre la traducción', 'Encendido, cada respuesta cuenta como un «Traducir» para subir de peldaño.', d.ajustes.traduccion !== false, (si) => (d.ajustes.traduccion = si)),
      interruptor('oir-primero', 'Oír primero', 'El texto de tu tutora sale cuando termina de hablar, o antes si tocas «Ver texto».', !!d.ajustes.oirPrimero, (si) => (d.ajustes.oirPrimero = si)),
      interruptor('contestar-pronto', 'Contestar en cuanto termino', 'Le basta una pausa corta si tu frase está completa. Si te corta mientras piensas, apágalo.', d.ajustes.contestarPronto !== false, (si) => (d.ajustes.contestarPronto = si)),
      interruptor('entrada-voz', 'Respuesta rápida', 'El teléfono escribe lo que dices. Si lo apagas, tu tutora escucha el audio: tarda más.', d.ajustes.entradaVoz !== 'audio', (si) => (d.ajustes.entradaVoz = si ? 'telefono' : 'audio')),
      // Nota por sonido de Azure (opcional). Sin la clave en el Worker no hace nada y se usa el teléfono.
      interruptor('nota-azure', 'Nota por sonido (Azure)', 'Puntúa cada sonido al repetir. Necesita una clave en el servidor; sin ella se usa lo que entendió el teléfono.', !!d.ajustes.notaAzure, (si) => (d.ajustes.notaAzure = si))
    ),
  ];
}

/** Cuánto español usa la tutora, a mano (subir o bajar). La cuenta de charlas buenas vuelve a 0. */
function selectorPeldano() {
  const e = peldano.estado();
  const nota = h('p', { class: 'suave pequeno', id: 'peldano-nota' }, `${peldano.PELDANOS[e.actual].detalle} Sube solo con ${peldano.BUENAS_PARA_SUBIR} charlas buenas seguidas (llevas ${e.buenas || 0}); nunca baja solo.`);
  const sel = selector(
    'Español de la tutora',
    peldano.PELDANOS.filter(Boolean).map((p) => [String(p.n), `${p.n} · ${p.nombre}`]),
    String(e.actual),
    (v) => {
      const n = peldano.fijar(Number(v));
      nota.textContent = `${peldano.PELDANOS[n.actual].detalle} Guardado: peldaño ${n.actual}. La cuenta para subir empieza de nuevo.`;
      aviso(`Peldaño ${n.actual}: ${peldano.PELDANOS[n.actual].nombre.toLowerCase()}.`);
    },
    'peldano'
  );
  return h('div', { id: 'elegir-peldano' }, sel, nota);
}

// ---------- Tus respuestas ----------
function temaRespuestas() {
  const p = db().perfil;
  const campos = PREGUNTAS.filter((q) => !['nivel', 'correccion', 'minutos'].includes(q.id)).map((q) => {
    if (q.texto) {
      const campo = h('input', { class: 'campo', type: 'text', id: 'perfil-' + q.id, maxlength: '30', placeholder: q.placeholder || '', value: p[q.id] || '' });
      campo.addEventListener('change', () => {
        p[q.id] = campo.value.trim();
        guardarPerfil(p);
        aviso(p[q.id] ? `${tutora().NOMBRE} te llamará «${p[q.id]}».` : `${tutora().NOMBRE} no usará ningún nombre.`);
      });
      return h('label', { class: 'etiqueta-campo' }, q.titulo, campo);
    }
    if (q.multiple) {
      return h(
        'fieldset',
        { class: 'campo-grupo' },
        h('legend', {}, q.titulo),
        h(
          'div',
          { class: 'chips' },
          q.opciones.map((o) => {
            const cb = h('input', { type: 'checkbox', value: o.v, checked: (p[q.id] || []).includes(o.v) });
            cb.addEventListener('change', () => {
              const sel = new Set(p[q.id] || []);
              cb.checked ? sel.add(o.v) : sel.delete(o.v);
              p[q.id] = [...sel];
              guardarPerfil(p);
            });
            return h('label', { class: 'chip' }, cb, o.t);
          })
        )
      );
    }
    return selector(q.titulo, q.opciones.map((o) => [o.v, o.t]), p[q.id], (v) => {
      p[q.id] = typeof q.opciones[0].v === 'number' ? Number(v) : v;
      guardarPerfil(p);
    });
  });
  // El nivel no se elige aquí: sale de la prueba de ubicación y del examen.
  const sinPrueba = !pruebas().ubicacion && !comprobado();
  const nivel = fila({ id: 'respuestas-nivel', ico: 'progreso', tono: 'verde', titulo: textoNivel(), detalle: sinPrueba ? 'Compruébalo con una prueba de 15 minutos' : 'Sube al aprobar el examen. Mira lo que te falta', alTocar: () => ir(sinPrueba ? '#/ubicacion' : '#/progreso') });
  return ['Tus respuestas', h('p', { class: 'suave sub-intro' }, 'Con esto tu tutora elige de qué hablar y cómo explicarte. Los cambios se guardan solos.'), grupo('Tu nivel', [nivel]), h('div', { class: 'tarjeta', id: 'respuestas' }, campos)];
}

// ---------- Lo que tu tutora sabe de ti ----------
function temaSabe() {
  const lista = h('ul', { class: 'lista-sabe', id: 'lo-que-sabe' });
  const pintar = () => {
    const ps = puntos();
    lista.replaceChildren(
      ...(ps.length
        ? ps.map((x) =>
            h(
              'li',
              { dataset: { clave: x.clave } },
              h('span', {}, x.texto),
              h('button', {
                type: 'button',
                class: 'btn-mini',
                'aria-label': 'Olvidar este punto',
                onclick: () => {
                  olvidar(x.clave);
                  pintar();
                  aviso('Olvidado.');
                },
              }, 'Olvidar')
            )
          )
        : [h('li', { class: 'suave' }, 'Cómo te conviene que te explique lo va descubriendo al terminar cada charla.')])
    );
  };
  pintar();
  // Fase 7D: tus fuertes y lo que te cuesta, de la misma ficha que elige la lección, la charla y la práctica.
  const todas = prioridad();
  const NIVEL = { A1: 1, A2: 2, B1: 3, B2: 4 };
  const fuertes = todas.filter((x) => x.estado === 'dominada').sort((a, b) => NIVEL[b.nivel] - NIVEL[a.nivel] || b.usada - a.usada);
  const cuestan = todas.filter((x) => x.estado === 'cuesta');
  const nombres = (l) => `${l.slice(0, 4).map((x) => x.nombre).join(', ')}${l.length > 4 ? ` y ${l.length - 4} más` : ''}`;
  const f = foco();
  const ficha = grupo(null, [
    fila({ id: 'sabe-foco', ico: 'objetivo', titulo: `Hoy trabajan: ${f.nombre}`, detalle: f.porqueCorto, alTocar: () => ir(`#/silencio/${f.id}`) }),
    cuestan.length && fila({ id: 'sabe-cuestan', ico: 'repaso', tono: 'rojo', titulo: `Te ${cuestan.length === 1 ? 'cuesta 1 estructura' : `cuestan ${cuestan.length} estructuras`}`, detalle: Mayus(nombres(cuestan)), alTocar: () => ir('#/progreso/mapa') }),
    fuertes.length && fila({ id: 'sabe-fuertes', ico: 'progreso', tono: 'verde', titulo: `Dominas ${fuertes.length} ${fuertes.length === 1 ? 'estructura' : 'estructuras'}`, detalle: Mayus(nombres(fuertes)), alTocar: () => ir('#/progreso/mapa') }),
  ]);
  // Fase 9A: lo que cuentas de tu vida en las charlas. Lo que borras no vuelve.
  const cuentas = (db().sobreTi || []).slice().reverse().map(({ dato }) => {
    const li = h('li', { dataset: { dato } }, h('span', { lang: 'en' }, dato), h('button', { type: 'button', class: 'btn-mini', 'aria-label': `Olvidar «${dato}»`, onclick: () => import('../sobre-ti.js').then((m) => (m.olvidarDato(dato), li.remove(), aviso('Olvidado. No volverá.'))) }, 'Olvidar'));
    return li;
  });
  const vida = h('div', { class: 'tarjeta', id: 'sobre-ti' }, h('h3', {}, 'Lo que le has contado'), h('p', { class: 'suave pequeno' }, `Te pregunta por esto ${Object.values(DE_GEMINI).some(Boolean) ? 'y lo usa en tus ejercicios' : 'en las charlas'}. Nada de salud, dinero ni datos privados.`), h('ul', { class: 'lista-sabe' }, cuentas.length ? cuentas : h('li', { class: 'suave' }, 'Aún nada. Cuéntale de tu día en una charla libre.')));
  return [`Lo que ${tutora().NOMBRE} sabe de ti`, h('p', { class: 'suave sub-intro' }, 'Lo usa para elegir qué practicar contigo, cómo explicarte y qué tan largo responder. Se actualiza al terminar cada sesión.'), ficha, vida, h('div', { class: 'tarjeta', id: 'sabe' }, lista)];
}

// ---------- Respaldo y datos ----------
function temaDatos() {
  const archivo = entradaImportar();
  const secreto = leerClave() ? 'tu clave de Gemini' : google.leerClaveTts() ? 'tu clave de la voz' : (leerNube() || {}).confirmado && 'tu código de respaldo';
  const hayClaves = !!secreto;
  const auto = h('div');
  import('./nube.js').then((m) => auto.replaceWith(m.panel())).catch(() => {});
  const cuando = h('p', { class: 'suave pequeno', id: 'cuando-respaldo' });
  const pintarCuando = () => (cuando.textContent = db().ajustes.ultimoRespaldo ? `Último respaldo: ${textoArchivo().toLowerCase()}.` : 'Aún no has guardado ninguno.');
  pintarCuando();
  const copia = h('p', { class: 'suave pequeno', id: 'copia-interna' }, 'Además, hi guarda una copia interna al día por si algo se daña.');
  ultimaCopia().then((c) => c && (copia.textContent = `Además, hi guarda una copia interna al día (la última, ${c.fecha === hoyLocal() ? 'de hoy' : `del ${new Date(`${c.fecha}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}`}). Se pierde si borras la app: para eso está el respaldo.`));
  return [
    'Respaldo y datos',
    auto,
    h(
      'div',
      { class: 'tarjeta', id: 'respaldo' },
      h('h3', {}, 'Respaldo en un archivo'),
      h('p', { class: 'suave pequeno' }, 'Guarda el archivo en iCloud o en Archivos: al traerlo, todo queda como antes.'),
      cuando,
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'exportar', onclick: async () => (await sacarRespaldo()) && pintarCuando() }, 'Guardar respaldo'),
      hayClaves && h('p', { class: 'suave pequeno', id: 'aviso-claves' }, `Incluye ${secreto}: guárdalo para ti, no lo envíes a nadie.`),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'importar', onclick: () => archivo.click() }, 'Traer un respaldo'),
      archivo,
      hayClaves && h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'exportar-sin-claves', onclick: () => sacarRespaldo({ sinClaves: true }) }, 'Guardar una copia sin claves, para compartir'),
      copia
    ),
    h(
      'div',
      { class: 'tarjeta peligro' },
      h('h3', {}, 'Borrar todo'),
      h('p', { class: 'suave pequeno' }, 'Elimina de este teléfono tus respuestas, progreso, errores, palabras, copias internas y claves.'),
      h('button', {
        type: 'button',
        class: 'btn btn-peligro btn-ancho',
        id: 'borrar-todo',
        onclick: async () => {
          if (!confirm(`¿Borrar todos tus datos de este teléfono? No se puede deshacer. ${(leerNube() || {}).confirmado ? 'Las copias de internet no se borran: se recuperan con tu código.' : 'Guarda un respaldo antes si lo quieres conservar.'}`)) return;
          await borrarCopias();
          await edge.vaciarCajon();
          edge.vaciarRecientes();
          borrarTodo();
          ir('#/bienvenida');
        },
      }, 'Borrar todo')
    ),
  ];
}

const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** «12 días de racha, 80 palabras, 15 errores y tu clave de Gemini» (las claves no se enseñan nunca). */
function queTrae(datos) {
  const lista = [
    contar(calcularRacha(datos.diario || {}), 'día de racha', 'días de racha'),
    contar(datos.vocabulario.length, 'palabra', 'palabras'),
    contar(datos.errores.length, 'error', 'errores'),
    claveDe(datos, 'hi.clave') && 'tu clave de Gemini',
    claveDe(datos, 'hi.claveTts') && 'tu clave de la voz',
    datos.nube && 'tu código de respaldo',
  ].filter(Boolean);
  return `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`;
}

/** Campo oculto para importar un respaldo (se usa en Perfil y en la bienvenida). */
export function entradaImportar() {
  const archivo = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, class: 'archivo-importar' });
  archivo.addEventListener('change', async () => {
    const f = archivo.files[0];
    if (!f) return;
    try {
      const datos = validarRespaldo(await f.text());
      if (!confirm(`Este respaldo trae ${queTrae(datos)}.\n¿Reemplazar todo lo de este teléfono? No se puede deshacer.`)) return;
      importar(datos);
      aviso('Todo listo: quedó como antes.', 5000);
      ir(db().perfil && db().perfil.listo ? '#/inicio' : '#/bienvenida');
    } catch (e) {
      aviso(e.message, 5000);
    } finally {
      archivo.value = '';
    }
  });
  return archivo;
}

// ---------- Cambiar el icono ----------
// iOS guarda el icono al agregar la app y una web no puede cambiarlo: se agrega otra vez y se trae el respaldo.
function temaIcono() {
  const direccion = location.origin + location.pathname;
  const copiar = h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'icono-direccion' }, 'Copiar dirección');
  copiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(direccion);
      aviso('Dirección copiada.');
    } catch {
      aviso('Mantén el dedo sobre la dirección para copiarla.', 5000);
    }
  });
  const paso = (titulo, ...hijos) => h('li', { class: 'tarjeta' }, h('h3', {}, titulo), ...hijos);
  const nota = (texto) => h('p', { class: 'suave pequeno' }, texto);
  return [
    'Cambiar el icono',
    h('img', { class: 'icono-nuevo', src: 'icons/apple-touch-icon.png', alt: 'El icono nuevo de hi', width: 96, height: 96 }),
    h('p', { class: 'suave sub-intro' }, 'El iPhone guarda el icono cuando agregas la app, y una web no puede cambiarlo. Se agrega otra vez y se traen tus datos.'),
    h('p', { class: 'icono-ahora', id: 'icono-ahora' }, `Ahora tienes ${contar(rachaActual(), 'día de racha', 'días de racha')} y ${contar(db().vocabulario.length, 'palabra', 'palabras')}.`),
    h(
      'ol',
      { class: 'guia-pasos' },
      paso('Guarda tu respaldo', nota('Elige «Guardar en Archivos».'), h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'icono-respaldo', onclick: async () => (await sacarRespaldo()) && aviso('Respaldo guardado.') }, 'Guardar respaldo')),
      paso('Agrega la app otra vez', nota('Abre esta dirección en Safari y toca Compartir › Agregar a inicio. No borres todavía la app vieja.'), h('p', { class: 'guia-direccion', id: 'icono-url' }, direccion), copiar),
      paso('Trae tus datos', nota('Abre la app nueva, toca «Ya tengo un respaldo» y elige el archivo.')),
      paso('Comprueba y borra la vieja', nota(`Mira que la racha y las palabras coincidan y que ${tutora().NOMBRE} te conteste. Solo entonces borra la app vieja: al borrarla se eliminan sus datos.`), nota('El iPhone te pedirá otra vez permiso para el micrófono.'))
    ),
  ];
}

// ---------- Conexión con Gemini ----------
function temaGemini() {
  const d = db();
  const clave = leerClave();
  return [
    'Conexión con Gemini',
    h('p', { class: 'suave sub-intro' }, clave ? 'Hay una clave guardada en este teléfono.' : 'No hay clave: la app funciona en modo demo.', modoDemo() && clave ? ' El modo demo está encendido.' : ''),
    h(
      'div',
      { class: 'tarjeta', id: 'clave' },
      bloqueClave({ alGuardar: () => aviso('Clave guardada.') }),
      interruptor('modo-demo', 'Modo demo', 'Respuestas de ejemplo, sin gastar tu límite.', !!d.ajustes.demo, (si) => (d.ajustes.demo = si)),
      clave &&
        h('button', {
          type: 'button',
          class: 'btn btn-texto',
          onclick: () => {
            if (!confirm('¿Borrar la clave de este teléfono?')) return;
            borrarClave();
            quitarClaveDeCopias('hi.clave');
            ir('#/perfil/gemini');
          },
        }, 'Borrar la clave')
    ),
    h('p', { class: 'suave pequeno' }, 'En el nivel gratuito, Google puede usar tus audios y textos para mejorar sus productos.'),
  ];
}

// ---------- Diagnóstico ----------
function temaDiagnostico() {
  const caja = h('pre', { class: 'diag-lista', id: 'diag-lista' }, diag.leer().slice().reverse().map((e) => `${e.hora} · ${e.paso}${e.error_name ? ` · ${e.error_name}: ${e.error_message}` : ''}${e.detalle ? ` · ${e.detalle}` : ''}`).join('\n') || 'Sin registros todavía.');
  const copiar = h('button', { type: 'button', class: 'btn btn-secundario', id: 'diag-copiar' }, 'Copiar');
  copiar.addEventListener('click', async () => {
    const texto = diag.textoParaCopiar();
    try {
      await navigator.clipboard.writeText(texto);
      aviso('Diagnóstico copiado. Pégalo en el chat.');
    } catch {
      const ta = h('textarea', { class: 'campo', rows: '6', readonly: true });
      ta.value = texto;
      caja.after(ta);
      ta.select();
      aviso('Selecciona el texto y cópialo.');
    }
  });
  return [
    'Diagnóstico',
    h('p', { class: 'suave sub-intro' }, 'Lo último que pasó con la voz, el micrófono y Gemini. No incluye tu clave. Si algo falla, cópialo y pégalo en el chat.'),
    h('div', { class: 'tarjeta', id: 'diagnostico' }, caja, h('div', { class: 'fila' }, copiar, h('button', { type: 'button', class: 'btn btn-texto', onclick: () => (diag.borrar(), (caja.textContent = 'Sin registros todavía.')) }, 'Vaciar'))),
  ];
}

// ---------- Piezas ----------
/** Automático sigue al teléfono. Se guarda en este aparato y cambia al momento (js/tema.js). */
function selectorAspecto() {
  const botones = [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) =>
    h('button', { type: 'button', 'data-aspecto': v, onclick: () => (window.hiTema.poner(v), marcar()) }, t)
  );
  const marcar = () => botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.aspecto === window.hiTema.leer())));
  marcar();
  return h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Aspecto de la app' }, botones);
}

function selector(titulo, opciones, valor, alCambiar, id) {
  const sel = h('select', { class: 'campo', ...(id ? { id } : {}) }, opciones.map(([v, t]) => h('option', { value: v, selected: String(v) === String(valor) }, t)));
  sel.addEventListener('change', () => alCambiar(sel.value));
  return h('label', { class: 'etiqueta-campo' }, titulo, sel);
}

/** Interruptor nativo de iOS (vibra al tocarlo en iOS 18+). `poner` cambia el ajuste; aquí se guarda. */
function interruptor(id, titulo, detalle, encendido, poner) {
  return h(
    'label',
    { class: 'interruptor' },
    h('input', { type: 'checkbox', switch: true, id, checked: encendido, onchange: (e) => (poner(e.target.checked), guardar()) }),
    h('span', { class: 'inter-texto' }, titulo, h('small', {}, detalle))
  );
}
