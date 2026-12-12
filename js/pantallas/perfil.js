// Perfil y Ajustes: respuestas del cuestionario, clave, voz, corrección, traducción y respaldo.
import { h, aviso, hoyLocal } from '../util.js';
import { PREGUNTAS, etiqueta } from '../datos.js';
import { db, guardar, guardarPerfil, leerClave, borrarClave, exportar, validarRespaldo, importar, borrarTodo, rachaActual, modoDemo } from '../store.js';
import { vocesIngles, mejorVoz, hablar } from '../voz.js';
import { bloqueClave } from './onboarding.js';
import { ir } from '../app.js';
import * as diag from '../diag.js';

export function perfil(sub) {
  const d = db();
  const p = d.perfil;

  // --- Respuestas del cuestionario (editables) ---
  const campos = PREGUNTAS.filter((q) => q.id !== 'correccion').map((q) => {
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
  const selVoz = selector(
    'Voz de Mía',
    voces.length ? voces.map((v) => [v.name, `${v.name} · ${v.lang}${v.localService ? '' : ' · en línea'}`]) : [['', 'Voz del sistema (en-US)']],
    actual ? actual.name : '',
    (v) => {
      d.ajustes.voz = v;
      guardar();
    }
  );
  const vel = h('input', { type: 'range', min: '0.7', max: '1.2', step: '0.05', value: String(d.ajustes.velocidad), class: 'deslizador', id: 'velocidad' });
  const velTxt = h('span', {}, `${Number(d.ajustes.velocidad).toFixed(2)}×`);
  vel.addEventListener('input', () => {
    d.ajustes.velocidad = Number(vel.value);
    velTxt.textContent = `${Number(vel.value).toFixed(2)}×`;
    guardar();
  });

  const archivo = entradaImportar();

  const clave = leerClave();
  const vista = h(
    'section',
    { class: 'pantalla perfil' },
    h('header', { class: 'cabecera' }, h('h1', {}, 'Perfil')),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num' }, `🔥 ${rachaActual()}`), h('span', { class: 'suave' }, 'racha')),
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num' }, d.sesiones.length), h('span', { class: 'suave' }, 'sesiones')),
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num' }, d.vocabulario.length), h('span', { class: 'suave' }, 'palabras'))
    ),

    h('div', { class: 'tarjeta' }, h('h3', {}, 'Tus respuestas'), h('p', { class: 'suave pequeno' }, `Nivel ${p.nivel} · ${etiqueta('meta', p.meta)} · ${p.minutos} min al día`), campos),

    h(
      'div',
      { class: 'tarjeta', id: 'ajustes' },
      h('h3', {}, 'Conversación'),
      selector('Corrección', PREGUNTAS.find((q) => q.id === 'correccion').opciones.map((o) => [o.v, o.t]), p.correccion, (v) => {
        p.correccion = v;
        guardarPerfil(p);
      }),
      h(
        'label',
        { class: 'interruptor' },
        h('input', {
          type: 'checkbox',
          id: 'traduccion',
          checked: d.ajustes.traduccion !== false,
          onchange: (e) => {
            d.ajustes.traduccion = e.target.checked;
            guardar();
          },
        }),
        ' Mostrar la traducción al español por defecto'
      ),
      selVoz,
      h('label', { class: 'etiqueta-campo' }, 'Velocidad de la voz ', velTxt),
      vel,
      h('button', { class: 'btn btn-secundario', onclick: () => hablar('Hi! I am Mía. Let\'s practice English together.') }, '🔊 Probar voz'),
      h('div', { class: 'nota pequeno', id: 'voz-mejorada' }, h('strong', {}, 'Voz más natural gratis (iPhone): '), 'Ajustes › Accesibilidad › Contenido leído › Voces › Inglés › elige «Ava (Premium)» o «Ava (Mejorada)» y descárgala. hi la usa sola si la encuentra; si no, elígela aquí en «Voz de Mía».')
    ),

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
          checked: !!d.ajustes.demo,
          onchange: (e) => {
            d.ajustes.demo = e.target.checked;
            guardar();
          },
        }),
        ' Modo demo (respuestas de ejemplo, sin gastar tu límite)'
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

    tarjetaDiagnostico(),

    h(
      'div',
      { class: 'tarjeta', id: 'respaldo' },
      h('h3', {}, 'Respaldo'),
      h('p', { class: 'suave pequeno' }, 'Tus datos viven solo en este dispositivo. Exporta un respaldo para pasarlos a otro (no incluye la clave).'),
      h('div', { class: 'fila' }, h('button', { class: 'btn btn-secundario', id: 'exportar', onclick: descargar }, 'Exportar'), h('button', { class: 'btn btn-secundario', id: 'importar', onclick: () => archivo.click() }, 'Importar')),
      archivo
    ),

    h(
      'div',
      { class: 'tarjeta peligro' },
      h('h3', {}, 'Borrar todo'),
      h('p', { class: 'suave pequeno' }, 'Elimina respuestas, progreso, errores, palabras y la clave de este dispositivo.'),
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
    h('p', { class: 'suave pequeno centrado' }, 'hi · fase 1')
  );
  if (sub === 'ajustes') setTimeout(() => document.getElementById('clave')?.scrollIntoView(), 50);
  return vista;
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
    { class: 'tarjeta', id: 'diagnostico' },
    h('summary', {}, h('strong', {}, 'Diagnóstico')),
    h('p', { class: 'suave pequeno' }, 'Lo que pasó con la voz, el micrófono y Gemini (últimas 30 entradas). No incluye tu clave. Si algo falla, toca «Copiar» y pégalo en el chat.'),
    caja,
    h('div', { class: 'fila' }, copiar, h('button', { class: 'btn btn-texto', onclick: () => (diag.borrar(), (caja.textContent = 'Sin registros todavía.')) }, 'Vaciar'))
  );
}
