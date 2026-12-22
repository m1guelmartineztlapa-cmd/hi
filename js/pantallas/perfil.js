// Perfil y Ajustes: respuestas del cuestionario, clave, voz, corrección, traducción y respaldo.
import { h, aviso, hoyLocal } from '../util.js';
import { PREGUNTAS, etiqueta } from '../datos.js';
import { db, guardar, guardarPerfil, leerClave, borrarClave, exportar, validarRespaldo, importar, borrarTodo, rachaActual, recordRacha, modoDemo } from '../store.js';
import { vocesIngles, mejorVoz, hablar, desbloquear, motorActivo, alUsarRespaldo } from '../voz.js';
import * as google from '../tts-google.js';
import * as edge from '../tts-edge.js';
import { OPCIONES_SILENCIO, silencioParaParar } from '../grabadora.js';
import { puntos, olvidar } from '../aprendizaje.js';
import { bloqueClave } from './onboarding.js';
import { ir } from '../app.js';
import * as diag from '../diag.js';
import { METAS, META_POR_DEFECTO, metaMinutos, cambiarMeta } from '../rutina.js';
import { barraMeta } from '../componentes.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import * as peldano from '../peldano.js';
import { icono, macizo } from '../iconos.js';

export function perfil(sub) {
  const d = db();
  const p = d.perfil;

  // --- Respuestas del cuestionario (editables) ---
  const campos = PREGUNTAS.filter((q) => q.id !== 'correccion' && q.id !== 'minutos').map((q) => {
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

  // --- Voz ---
  const voces = vocesIngles();
  if (!voces.length && window.speechSynthesis && window.speechSynthesis.addEventListener) {
    const repintar = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', repintar);
      if (location.hash.startsWith('#/perfil')) ir(location.hash);
    };
    window.speechSynthesis.addEventListener('voiceschanged', repintar);
  }
  const actual = mejorVoz();
  // Fase 1.4: Edge por defecto; Google solo aparece si hay clave de Google; el teléfono siempre.
  const hayGoogle = !!google.leerClaveTts();
  const motorGuardado = d.ajustes.motorVoz === 'google' && !hayGoogle ? 'edge' : d.ajustes.motorVoz || 'edge';
  const selMotor = selector(
    'Voz de la tutora',
    [['edge', 'Voz de Edge (natural, suena en silencio)'], ...(hayGoogle ? [['google', 'Voz de Google (con tu clave)']] : []), ['sistema', 'Voz del teléfono']],
    motorGuardado,
    (v) => {
      d.ajustes.motorVoz = v;
      guardar();
      mostrarSelectores();
      probarVoz();
    }
  );
  selMotor.querySelector('select').id = 'motor-voz';
  const selGoogle = selector('Voz de Google', google.VOCES, google.vozElegida(), (v) => {
    d.ajustes.vozGoogle = v;
    guardar();
    probarVoz();
  });
  selGoogle.querySelector('select').id = 'voz-google';
  const selEdge = selector('Voz de Edge', edge.VOCES, edge.vozElegida(), (v) => {
    d.ajustes.vozEdge = v;
    guardar();
    probarVoz();
  });
  selEdge.querySelector('select').id = 'voz-edge';
  const mostrarSelectores = () => {
    const m = d.ajustes.motorVoz || 'edge';
    selEdge.hidden = m !== 'edge';
    selGoogle.hidden = m !== 'google';
  };
  mostrarSelectores();
  const selSilencio = selector(
    'Si te quedas a medias, espera',
    OPCIONES_SILENCIO.map((n) => [String(n), `${n} s de silencio${n === 3 ? ' (recomendado)' : n === 2 ? ' (más rápido)' : ' (más tiempo para pensar)'}`]),
    String(silencioParaParar()),
    (v) => {
      d.ajustes.silencio = Number(v);
      guardar();
    }
  );
  selSilencio.querySelector('select').id = 'silencio';
  // Fase 2A: meta diaria (5-60 min); la rutina de «Tu práctica de hoy» la reparte.
  const selMeta = selector(
    'Minutos al día',
    METAS.map((n) => [String(n), `${n} minutos${n === META_POR_DEFECTO ? ' (recomendado)' : ''}`]),
    String(metaMinutos()),
    (v) => {
      cambiarMeta(v);
      const viejo = document.querySelector('.pantalla.perfil #minutos-perfil');
      if (viejo) viejo.replaceWith(barraMeta({ id: 'minutos-perfil', alCambiar: () => ir('#/perfil') }));
    }
  );
  selMeta.querySelector('select').id = 'meta-minutos';
  const selVoz = selector(
    'Voz del teléfono (respaldo)',
    voces.length ? voces.map((v) => [v.name, `${v.name} · ${v.lang}${v.localService ? '' : ' · en línea'}`]) : [['', 'Voz del sistema (en-US)']],
    actual ? actual.name : '',
    (v) => {
      d.ajustes.voz = v;
      guardar();
      probarVoz();
    }
  );
  selVoz.querySelector('select').id = 'voz';
  const vozActual = h('p', { class: 'suave pequeno', id: 'voz-actual' }, actual ? `Ahora suena: «${actual.name}» (${actual.lang})` : 'No hay voces en inglés en este dispositivo.');
  const textoVozActual = () => {
    if (motorActivo() === 'edge') return `Ahora suena: voz de Edge «${(edge.VOCES.find(([id]) => id === edge.vozElegida()) || [, ''])[1].split(' ·')[0]}». Si falla, la del teléfono.`;
    if ((d.ajustes.motorVoz || 'edge') === 'edge') return 'La voz de Edge no está configurada todavía: la tutora usa la voz del teléfono.';
    if (motorActivo() === 'google') return `Ahora suena: voz de Google «${google.vozElegida().replace('en-US-Chirp3-HD-', '')}». Si falla, la del teléfono.`;
    const v = mejorVoz();
    const pre = (d.ajustes.motorVoz || 'google') === 'google' ? 'Falta la clave de la voz de Google. ' : '';
    return pre + (v ? `Ahora suena: «${v.name}» (${v.lang})` : 'No hay voces en inglés en este dispositivo.');
  };
  vozActual.textContent = textoVozActual();
  const probarVoz = () => {
    desbloquear(false);
    vozActual.textContent = textoVozActual();
    alUsarRespaldo((txt) => {
      vozActual.textContent = txt;
    });
    hablar(`Hi! I'm ${tutora().NOMBRE}. Let's practice English together. How was your day?`);
  };
  const vel = h('input', { type: 'range', min: '0.7', max: '1.2', step: '0.05', value: String(d.ajustes.velocidad), class: 'deslizador', id: 'velocidad' });
  const velTxt = h('span', {}, `${Number(d.ajustes.velocidad).toFixed(2)}×`);
  vel.addEventListener('input', () => {
    d.ajustes.velocidad = Number(vel.value);
    velTxt.textContent = `${Number(vel.value).toFixed(2)}×`;
    guardar();
  });
  vel.addEventListener('change', probarVoz);

  const archivo = entradaImportar();

  const clave = leerClave();
  const vista = h(
    'section',
    { class: 'pantalla perfil' },
    h('header', { class: 'cabecera' }, h('h1', {}, 'Perfil')),
    h(
      'div',
      { class: 'tarjeta meta-perfil', id: 'meta-diaria' },
      h('h3', {}, 'Meta diaria'),
      h('div', { class: 'meta-perfil-fila' }, barraMeta({ id: 'minutos-perfil', alCambiar: () => ir('#/perfil') }), h('p', { class: 'suave pequeno' }, 'Cuenta el tiempo practicando de verdad: charla, reto y repaso, con la app abierta. La racha sube cada día que la cumples.')),
      selMeta
    ),

    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num' }, macizo('racha'), ` ${rachaActual()}`), h('span', { class: 'suave' }, `racha · récord ${recordRacha()}`)),
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num' }, d.sesiones.length), h('span', { class: 'suave' }, 'sesiones')),
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num' }, d.vocabulario.length), h('span', { class: 'suave' }, 'palabras'))
    ),

    h('div', { class: 'tarjeta', id: 'aspecto' }, h('h3', {}, 'Aspecto'), selectorAspecto()),

    h('details', { class: 'tarjeta seccion-perfil', id: 'respuestas' }, h('summary', {}, h('h3', {}, 'Tus respuestas')), h('p', { class: 'suave pequeno' }, `Nivel ${p.nivel} · ${etiqueta('meta', p.meta)} · ${metaMinutos()} min al día`), campos),

    h(
      'div',
      { class: 'tarjeta', id: 'ajustes' },
      h('h3', {}, 'Conversación'),
      // Eva (cálida) o Zuri (cebra 3D con humor seco; fase 2C, reemplaza a Sabrina).
      h('div', { id: 'elegir-tutora' }, selector('Tutora', TUTORAS.map((t) => [t.ID, t.NOMBRE]), tutoraId(), (v) => elegirTutora(v))),
      selectorPeldano(),
      selector('Corrección', PREGUNTAS.find((q) => q.id === 'correccion').opciones.map((o) => [o.v, o.t]), p.correccion, (v) => {
        p.correccion = v;
        guardarPerfil(p);
      }),
      h(
        'label',
        { class: 'interruptor' },
        h('input', {
          type: 'checkbox',
          switch: true, // fase 3B: interruptor nativo de iOS (vibra al tocarlo en iOS 18+)
          id: 'traduccion',
          checked: d.ajustes.traduccion !== false,
          onchange: (e) => {
            d.ajustes.traduccion = e.target.checked;
            guardar();
          },
        }),
        h('span', { class: 'inter-texto' }, 'Mostrar siempre la traducción', h('small', {}, 'Encendido, cada respuesta cuenta como un «Traducir» para subir de peldaño.'))
      ),
      h(
        'label',
        { class: 'interruptor' },
        h('input', {
          type: 'checkbox',
          switch: true, // fase 3B: interruptor nativo de iOS (vibra al tocarlo en iOS 18+)
          id: 'entrada-voz',
          checked: d.ajustes.entradaVoz !== 'audio',
          onchange: (e) => {
            d.ajustes.entradaVoz = e.target.checked ? 'telefono' : 'audio';
            guardar();
          },
        }),
        h('span', { class: 'inter-texto' }, 'Respuesta rápida', h('small', {}, 'El teléfono escribe lo que dices. Si lo apagas, la tutora escucha el audio: tarda más.'))
      ),
      h(
        'label',
        { class: 'interruptor' },
        h('input', {
          type: 'checkbox',
          switch: true,
          id: 'contestar-pronto',
          checked: d.ajustes.contestarPronto !== false,
          onchange: (e) => {
            d.ajustes.contestarPronto = e.target.checked;
            guardar();
          },
        }),
        h('span', { class: 'inter-texto' }, 'Contestar en cuanto termino', h('small', {}, 'Le basta una pausa corta si tu frase está completa. Si te corta mientras piensas, apágalo.'))
      ),
      selSilencio,
      // Fase 1.7: nota por sonido de Azure (opcional). Sin la clave en el Worker no hace nada y se usa el teléfono.
      h(
        'label',
        { class: 'interruptor' },
        h('input', {
          type: 'checkbox',
          switch: true, // fase 3B: interruptor nativo de iOS (vibra al tocarlo en iOS 18+)
          id: 'nota-azure',
          checked: !!d.ajustes.notaAzure,
          onchange: (e) => {
            d.ajustes.notaAzure = e.target.checked;
            guardar();
          },
        }),
        h('span', { class: 'inter-texto' }, 'Nota por sonido (Azure)', h('small', {}, 'Microsoft puntúa cada palabra y sonido al repetir. Necesita una clave en el servidor; sin ella se usa lo que entendió el teléfono.'))
      ),
      selMotor,
      selEdge,
      selGoogle,
      selVoz,
      h('label', { class: 'etiqueta-campo' }, 'Velocidad de la voz ', velTxt),
      vel,
      vozActual,
      h('button', { class: 'btn btn-secundario', id: 'probar-voz', onclick: probarVoz }, 'Probar voz'),
      h('p', { class: 'suave pequeno' }, 'Elige una voz de la lista: tu tutora dice una frase con ella para que la compares con el oído. La voz del teléfono solo se usa si la elegida falla (y con el iPhone en silencio no se oye).'),
      h('div', { class: 'nota pequeno', id: 'voz-mejorada' }, h('strong', {}, 'Voz más natural gratis (iPhone): '), 'Ajustes › Accesibilidad › Contenido leído › Voces › Inglés › elige «Ava (Premium)» o «Ava (Mejorada)» y descárgala. hi la usa sola si la encuentra; si no, elígela aquí en «Voz de la tutora».')
    ),

    // Al guardar una clave de Google que funciona, aparece «Voz de Google» en el selector (el flujo de Google sigue igual).
    tarjetaClaveTts(() => {
      const sm = selMotor.querySelector('select');
      if (!sm.querySelector('option[value="google"]')) sm.querySelector('option[value="sistema"]').before(h('option', { value: 'google' }, 'Voz de Google (con tu clave)'));
      sm.value = d.ajustes.motorVoz || 'edge';
      mostrarSelectores();
      probarVoz();
    }),

    h(
      'div',
      { class: 'tarjeta', id: 'clave' },
      h('h3', {}, 'Clave de Gemini'),
      h('p', { class: 'suave pequeno' }, clave ? 'Hay una clave guardada en este dispositivo.' : 'No hay clave: la app funciona en modo demo.', modoDemo() && clave ? ' (Modo demo activado)' : ''),
      bloqueClave({ alGuardar: () => aviso('Clave guardada.') }),
      h(
        'label',
        { class: 'interruptor' },
        h('input', {
          type: 'checkbox',
          switch: true, // fase 3B: interruptor nativo de iOS (vibra al tocarlo en iOS 18+)
          checked: !!d.ajustes.demo,
          onchange: (e) => {
            d.ajustes.demo = e.target.checked;
            guardar();
          },
        }),
        h('span', { class: 'inter-texto' }, 'Modo demo', h('small', {}, 'Respuestas de ejemplo, sin gastar tu límite.'))
      ),
      clave &&
        h('button', {
          class: 'btn btn-texto',
          onclick: () => {
            if (!confirm('¿Borrar la clave de este dispositivo?')) return;
            borrarClave();
            ir('#/perfil');
          },
        }, 'Borrar la clave'),
      h('p', { class: 'nota pequeno' }, 'En el nivel gratuito, Google puede usar tus audios y textos para mejorar sus productos.')
    ),

    tarjetaLoQueSabe(),

    tarjetaDiagnostico(),

    h(
      'div',
      { class: 'tarjeta', id: 'respaldo' },
      h('h3', {}, 'Respaldo'),
      h('p', { class: 'suave pequeno' }, 'Tus datos viven solo en este dispositivo. Exporta un respaldo para pasarlos a otro (no incluye tus claves).'),
      h('div', { class: 'fila' }, h('button', { class: 'btn btn-secundario', id: 'exportar', onclick: descargar }, 'Exportar'), h('button', { class: 'btn btn-secundario', id: 'importar', onclick: () => archivo.click() }, 'Importar')),
      archivo
    ),

    h(
      'div',
      { class: 'tarjeta peligro' },
      h('h3', {}, 'Borrar todo'),
      h('p', { class: 'suave pequeno' }, 'Elimina respuestas, progreso, errores, palabras y las claves de este dispositivo.'),
      h('button', {
        class: 'btn btn-peligro',
        id: 'borrar-todo',
        onclick: () => {
          if (!confirm('¿Borrar todos tus datos de este dispositivo? No se puede deshacer. Exporta un respaldo antes si lo quieres conservar.')) return;
          borrarTodo();
          ir('#/bienvenida');
        },
      }, 'Borrar todo')
    ),
    h('p', { class: 'suave pequeno centrado' }, 'hi · versión 3.4')
  );
  if (sub === 'ajustes') setTimeout(() => document.getElementById('clave')?.scrollIntoView(), 50);
  return vista;
}

/** Clave de Google Cloud Text-to-Speech (voz de Eva). Se guarda solo en este dispositivo. */
function tarjetaClaveTts(probarVoz) {
  const hay = !!google.leerClaveTts();
  const entrada = h('input', { type: 'password', class: 'campo', id: 'entrada-clave-tts', placeholder: 'Pega aquí la clave de la voz', autocomplete: 'off', spellcheck: 'false', value: google.leerClaveTts() });
  const estado = h('p', { class: 'estado-clave suave', id: 'estado-clave-tts', 'aria-live': 'polite' }, hay ? 'Hay una clave guardada en este dispositivo.' : 'Sin clave: la tutora usa la voz del teléfono.');
  const probar = h('button', { class: 'btn btn-secundario', id: 'probar-clave-tts' }, 'Guardar y probar');
  probar.addEventListener('click', async () => {
    if (!entrada.value.trim()) return (estado.textContent = 'Primero pega la clave.');
    desbloquear(false);
    google.guardarClaveTts(entrada.value);
    probar.disabled = true;
    estado.textContent = 'Probando…';
    const t0 = performance.now();
    try {
      await google.sintetizar("Hi! I'm Eva. Let's practice English together. How was your day?", { forzar: true });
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
    'details',
    { class: 'tarjeta seccion-perfil', id: 'clave-tts' },
    h('summary', {}, h('h3', {}, 'Clave de la voz de Google')),
    h('p', { class: 'suave pequeno' }, 'Es otra clave, distinta de la de Gemini: la de Google Cloud con la API «Cloud Text-to-Speech» activada. Se guarda solo en este dispositivo y no entra en el respaldo.'),
    h('div', { class: 'bloque-clave' }, entrada, h('div', { class: 'fila' }, probar), estado),
    hay &&
      h('button', {
        class: 'btn btn-texto',
        onclick: () => {
          if (!confirm('¿Borrar la clave de la voz de este dispositivo?')) return;
          google.borrarClaveTts();
          ir('#/perfil');
        },
      }, 'Borrar la clave de la voz'),
    h('p', { class: 'nota pequeno' }, 'Gratis hasta 1 millón de caracteres al mes; una práctica diaria usa unos 240 000. Pon una alerta de presupuesto en Google Cloud por si acaso.')
  );
}

/** Fase 2B: fijar a mano cuánto español usa la tutora (subir o bajar). La cuenta de charlas buenas vuelve a 0. */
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
    }
  );
  sel.querySelector('select').id = 'peldano';
  return h('div', { id: 'elegir-peldano' }, sel, nota);
}

/** Automático sigue al teléfono. Se guarda en este aparato y cambia al momento (js/tema.js). */
function selectorAspecto() {
  const botones = [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) =>
    h('button', { type: 'button', 'data-aspecto': v, onclick: () => (window.hiTema.poner(v), marcar()) }, t)
  );
  const marcar = () => botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.aspecto === window.hiTema.leer())));
  marcar();
  return h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Aspecto de la app' }, botones);
}

function selector(titulo, opciones, valor, alCambiar) {
  const sel = h('select', { class: 'campo' }, opciones.map(([v, t]) => h('option', { value: v, selected: String(v) === String(valor) }, t)));
  sel.addEventListener('change', () => alCambiar(sel.value));
  return h('label', { class: 'etiqueta-campo' }, titulo, sel);
}

function descargar() {
  const blob = new Blob([exportar()], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `hi-respaldo-${hoyLocal()}.json` });
  document.body.append(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}

/** Campo oculto para importar un respaldo (se usa en Perfil y en la bienvenida). */
export function entradaImportar() {
  const archivo = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, class: 'archivo-importar' });
  archivo.addEventListener('change', async () => {
    const f = archivo.files[0];
    if (!f) return;
    try {
      const datos = validarRespaldo(await f.text());
      const n = `${datos.sesiones.length} sesiones, ${datos.errores.length} errores y ${datos.vocabulario.length} palabras`;
      if (!confirm(`¿Reemplazar todo lo de este dispositivo por el respaldo (${n})? Esto no se puede deshacer.`)) return;
      importar(datos);
      aviso('Respaldo importado.');
      ir(db().perfil && db().perfil.listo ? '#/inicio' : '#/bienvenida');
    } catch (e) {
      aviso(e.message, 5000);
    } finally {
      archivo.value = '';
    }
  });
  return archivo;
}

/** «Lo que Eva sabe de ti»: el perfil de aprendizaje en español; cada punto se puede borrar. */
function tarjetaLoQueSabe() {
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
        : [h('li', { class: 'suave' }, 'Todavía nada: tu tutora aprende cómo aprendes al terminar cada sesión.')])
    );
  };
  pintar();
  return h(
    'details',
    { class: 'tarjeta seccion-perfil', id: 'sabe' },
    h('summary', {}, h('h3', {}, 'Lo que tu tutora sabe de ti')),
    h('p', { class: 'suave pequeno' }, 'Tu tutora usa esto para elegir qué practicar contigo, cómo explicarte y qué tan largo responder. Se actualiza al terminar cada sesión.'),
    lista
  );
}

function tarjetaDiagnostico() {
  const caja = h('pre', { class: 'diag-lista', id: 'diag-lista' }, diag.leer().slice().reverse().map((e) => `${e.hora} · ${e.paso}${e.error_name ? ` · ${e.error_name}: ${e.error_message}` : ''}${e.detalle ? ` · ${e.detalle}` : ''}`).join('\n') || 'Sin registros todavía.');
  const copiar = h('button', { class: 'btn btn-secundario', id: 'diag-copiar' }, 'Copiar');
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
  return h(
    'details',
    { class: 'tarjeta seccion-perfil', id: 'diagnostico' },
    h('summary', {}, h('h3', {}, 'Diagnóstico')),
    h('p', { class: 'suave pequeno' }, 'Lo que pasó con la voz, el micrófono y Gemini (últimas 30 entradas). No incluye tu clave. Si algo falla, toca «Copiar» y pégalo en el chat.'),
    caja,
    h('div', { class: 'fila' }, copiar, h('button', { class: 'btn btn-texto', onclick: () => (diag.borrar(), (caja.textContent = 'Sin registros todavía.')) }, 'Vaciar'))
  );
}
