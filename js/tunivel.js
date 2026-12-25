// Fase 2B: «Tu nivel» en Progreso. Todo sale de lo guardado en el teléfono (0 peticiones a Gemini).
// Fórmulas de las 4 barras (decididas por Claude; 0-100, con las últimas 5 charlas):
// - Gramática   = 100 × (1 − correcciones ÷ turnos tuyos).
// - Vocabulario = 50 × min(1, palabras por turno ÷ 8) + 50 × (palabras guardadas que ya usas bien ÷ palabras guardadas).
//                 Sin palabras guardadas, solo cuenta lo primero (× 100).
// - Fluidez     = palabras por minuto al hablar (mediana, tope 100) − 10 por cada charla con pausas de 3 s o más.
// - Comprensión = 100 × (1 − usos de «Traducir» ÷ respuestas de la tutora); «Más español» cuenta como 2 usos.
//                 Solo con charlas de la 2B en adelante (antes no se contaba «Traducir»).
import { db, NIVELES } from './store.js';
import { h } from './util.js';
import * as peldano from './peldano.js';
import { segmentos, fechaLarga } from './componentes.js';
import { macizo } from './iconos.js';
import { nivelActual, textoNivel, comprobado, pruebas, estadoExamen, otraDePalabras, porConfirmar, de50, mil } from './nivel.js';

export const CHARLAS_MIN = 3;
const recorte = (x) => Math.max(0, Math.min(100, Math.round(x)));
const esCharla = (s) => (s.tipo === 'libre' || s.tipo === 'roleplay') && (s.turnos || 0) > 0;

export function calcular(d = db()) {
  const charlas = (d.sesiones || []).filter(esCharla);
  const ult = charlas.slice(-5);
  const p = d.perfil || {};
  const pel = peldano.estado();
  const base = { charlas: charlas.length, nivel: p.nivel || 'A1', peldano: pel.actual, buenas: pel.buenas || 0 };
  if (charlas.length < CHARLAS_MIN) return { ...base, pocos: true };

  // Gramática
  const turnos = ult.reduce((n, s) => n + (s.turnos || 0), 0);
  const correcciones = ult.reduce((n, s) => n + Object.values(s.categorias || {}).reduce((a, b) => a + b, 0), 0);
  const gramatica = recorte(100 * (1 - correcciones / Math.max(1, turnos)));
  // Vocabulario
  const ppt = ult.reduce((n, s) => n + (s.palabrasPromedio || 0), 0) / ult.length;
  const a = d.aprendizaje || {};
  const bien = ((a.vocab && a.vocab.bien) || []).length;
  const guardadas = bien + ((a.vocab && a.vocab.pendiente) || []).length;
  const largo = Math.min(1, ppt / 8);
  const vocabulario = recorte(guardadas ? 50 * largo + (50 * bien) / guardadas : 100 * largo);
  // Fluidez
  const flus = ult.filter((s) => s.fluidez && s.fluidez.ppm != null).map((s) => s.fluidez);
  let fluidez = null;
  let ppm = null;
  let pausas = 0;
  if (flus.length) {
    const orden = flus.map((f) => f.ppm).sort((x, y) => x - y);
    ppm = orden[Math.floor((orden.length - 1) / 2)];
    pausas = flus.filter((f) => f.pausaMax >= 3).length;
    fluidez = recorte(Math.min(100, ppm) - 10 * pausas);
  }
  // Comprensión
  const con2b = ult.filter((s) => s.peldano && s.peldano.respuestasTutora);
  let comprension = null;
  let usos = 0;
  let respuestas = 0;
  if (con2b.length) {
    usos = con2b.reduce((n, s) => n + (s.peldano.traducir || 0) + 2 * (s.peldano.masEspanol || 0), 0);
    respuestas = con2b.reduce((n, s) => n + s.peldano.respuestasTutora, 0);
    comprension = recorte(100 * (1 - usos / Math.max(1, respuestas)));
  }

  // Nivel estimado y su porqué: el nivel guardado + la mediana de las últimas 3 charlas con nivel.
  const niveles = charlas.filter((s) => NIVELES.includes(s.nivel_sesion)).slice(-3).map((s) => NIVELES.indexOf(s.nivel_sesion)).sort((x, y) => x - y);
  const mediana = niveles.length ? NIVELES[niveles[Math.floor((niveles.length - 1) / 2)]] : null;
  const ultimaCon = [...charlas].reverse().find((s) => s.resumen && s.resumen.motivo);
  const barras = [
    { id: 'gramatica', nombre: 'Gramática', valor: gramatica, porque: `${correcciones} correcciones en ${turnos} turnos tuyos` },
    { id: 'vocabulario', nombre: 'Vocabulario', valor: vocabulario, porque: `${ppt.toFixed(1)} palabras por turno${guardadas ? ` · usas bien ${bien} de ${guardadas} palabras guardadas` : ''}` },
    { id: 'fluidez', nombre: 'Fluidez', valor: fluidez, porque: ppm == null ? 'Aún sin medida: habla con el micrófono' : `${ppm} palabras/min${pausas ? ` · pausas largas en ${pausas} de ${flus.length} charlas` : ''}` },
    { id: 'comprension', nombre: 'Comprensión', valor: comprension, porque: comprension == null ? 'Se mide en tu próxima charla' : `${usos} ${usos === 1 ? 'ayuda' : 'ayudas'} («Traducir» / «Más español») en ${respuestas} respuestas de la tutora` },
  ];
  return { ...base, pocos: false, barras, mediana, motivo: ultimaCon ? ultimaCon.resumen.motivo : '', falta: queFalta(pel, barras) };
}

/** 1-3 cosas concretas que faltan para el siguiente peldaño (cuánto español usa la tutora). El nivel sube aparte, con el examen. */
export function queFalta(pel, barras = []) {
  const l = [];
  if (pel.actual < peldano.TOTAL) l.push(`${peldano.BUENAS_PARA_SUBIR - (pel.buenas || 0)} ${peldano.BUENAS_PARA_SUBIR - (pel.buenas || 0) === 1 ? 'charla buena más' : 'charlas buenas seguidas más'} para el peldaño ${pel.actual + 1} (llevas ${pel.buenas || 0} de ${peldano.BUENAS_PARA_SUBIR}).`);
  else l.push('Ya estás en el último peldaño: la tutora te habla todo en inglés.');
  const ultima = pel.ultima;
  if (ultima && ultima.faltas) for (const f of ultima.faltas) if (l.length < 3) l.push(f.texto);
  if (l.length < 3) {
    const debil = barras.filter((b) => b.valor != null).sort((x, y) => x.valor - y.valor)[0];
    const CONSEJO = {
      gramatica: 'Repite bien las correcciones en el momento: cada una que se queda baja tus errores.',
      vocabulario: 'Contesta con frases un poco más largas (8 palabras o más) y usa las palabras que guardaste.',
      fluidez: 'Contesta sin pararte mucho: mejor una frase sencilla ya que una perfecta tarde.',
      comprension: 'Antes de tocar «Traducir», escucha otra vez con el botón de sonido.',
    };
    if (debil) l.push(`Tu barra más baja es ${debil.nombre.toLowerCase()} (${debil.valor}): ${CONSEJO[debil.id]}`);
  }
  return l.slice(0, 3);
}

/** Las cuatro cosas que abren el examen, cada una con su barra. También en la portada del examen. */
export function cuentas(e, id = 'tn') {
  const NOMBRE = { dominadas: `estructuras de ${e.nivel} dominadas`, usadas: 'usadas bien al hablar', estables: 'recordadas semanas después', palabras: 'palabras que reconoces' };
  return h('ul', { class: 'pr-falta', id: `${id}-examen` }, Object.keys(NOMBRE).map((k) => {
    // Puedes tener más de las que pide el examen: «20 de 16» no se entiende, así que se queda en «16 de 16».
    const [van, hacen] = [e.van[k], e.hacen[k]];
    const n = Math.min(k === 'palabras' ? de50(van || 0) : van, hacen);
    return h('li', { id: `${id}-${k}`, dataset: { van: van ?? '', hacen } }, h('span', {}, van === null ? 'Sin medir: ' : [h('strong', {}, `${mil(n)} de ${mil(hacen)}`), ' '], NOMBRE[k], k === 'palabras' && e.confirmar && ', por confirmar'), segmentos(n / hacen, 10));
  }));
}

/** Una sola frase con lo que más falta, comparado con lo que pide el examen. */
export function loQueMasFalta({ van, hacen, faltan, confirmar }) {
  const k = faltan.filter((x) => van[x] !== null).sort((a, b) => van[a] / hacen[a] - van[b] / hacen[b])[0];
  if (!k) return 'Solo falta medir tus palabras. Son 3 minutos.';
  if (k === 'palabras' && confirmar) return 'Solo falta confirmar tus palabras con otra prueba. Son 3 minutos.';
  const n = hacen[k] - (k === 'palabras' ? de50(van[k]) : van[k]);
  return `Lo que más te falta: ${{ dominadas: `dominar ${n} ${n === 1 ? 'estructura' : 'estructuras'} más`, usadas: `usar bien ${n} más al hablar`, estables: `recordar ${n} ${n === 1 ? 'estructura semanas después de dominarla' : 'estructuras semanas después de dominarlas'}`, palabras: `unas ${mil(n)} palabras` }[k]}.`;
}

/** Lo que falta para el examen y su botón, o la prueba de ubicación si aún no la haces. */
function tarjetaExamen() {
  const e = estadoExamen();
  const TEXTO = {
    cerrado: loQueMasFalta(e),
    abierto: `El examen de ${e.nivel} ${e.cumple || e.ultimo ? 'está abierto' : 'ya estaba abierto y sigue así'}. Son unos 15 minutos.`,
    amedias: `Tienes el examen de ${e.nivel} a medias.`,
    hablado: `Te falta ${e.falta} en el examen de ${e.nivel}. Tienes hasta el ${fechaLarga(e.vence || '')}.`,
    espera: `El examen de ${e.nivel} se abre otra vez el ${fechaLarga(e.desde || '')}.`,
    aprobado: 'Según las pruebas de la app, estás en B2. Para confirmarlo, un examen externo.',
  };
  const BOTON = { abierto: `Hacer el examen de ${e.nivel}`, amedias: 'Seguir el examen', hablado: 'Terminar el examen' };
  const sinUbicar = !pruebas().ubicacion && !comprobado();
  const u = porConfirmar();
  return h(
    'div',
    { class: 'tarjeta tn-examen', id: 'tarjeta-examen', dataset: { estado: e.estado } },
    e.estado !== 'aprobado' && cuentas(e),
    h('p', { class: 'suave', id: 'tn-examen-texto' }, TEXTO[e.estado]),
    BOTON[e.estado] && h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'ir-examen', onclick: () => (location.hash = '#/examen') }, BOTON[e.estado]),
    sinUbicar && h('button', { type: 'button', class: `btn ${BOTON[e.estado] ? 'btn-secundario' : 'btn-principal'} btn-ancho`, id: 'ir-ubicacion', onclick: () => (location.hash = '#/ubicacion') }, u ? `Confirmar ${u.nivel} (4 min)` : pruebas().aMedias ? 'Seguir la prueba de ubicación' : 'Comprobar mi nivel (15 min)'),
    e.estado !== 'aprobado' && e.faltan.includes('palabras') && !otraDePalabras() && h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'ir-palabras', onclick: () => (location.hash = '#/palabras/prueba') }, `${e.confirmar ? 'Confirmar' : 'Medir'} mis palabras (3 min)`),
    h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'ir-calculo', onclick: () => (location.hash = '#/calculo') }, 'Cómo se calcula')
  );
}

/** Progreso: tu nivel (comprobado o no), lo que falta para el examen, las cuatro medidas de tus charlas y tu peldaño. */
export function tarjetaTuNivel(d = db()) {
  const t = calcular(d);
  const p = peldano.PELDANOS[t.peldano];
  const escalera = h('div', { class: 'peldanos-escalera', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((n) => h('span', { class: n <= t.peldano ? 'hecho' : '' })));
  const pel = h('div', { class: 'tn-peldano' }, escalera, h('p', { id: 'tn-peldano' }, h('strong', {}, `Peldaño ${t.peldano} de ${peldano.TOTAL}: ${p.nombre}. `), h('span', { class: 'suave' }, p.detalle)));
  const cabeza = h('div', { class: 'tn-cabeza' }, h('h2', {}, 'Tu nivel'), h('span', { class: 'tn-nivel', id: 'tn-nivel' }, nivelActual()), h('p', { class: 'suave', id: 'tn-comprobado', dataset: { comprobado: (comprobado() || {}).nivel || '' } }, comprobado() || porConfirmar() ? textoNivel() : 'Sin comprobar'));
  if (t.pocos) {
    return h('div', { class: 'tu-nivel', id: 'tu-nivel' }, cabeza, tarjetaExamen(), h('div', { class: 'tarjeta' }, h('p', { class: 'suave', id: 'tn-pocos' }, `Después de ${CHARLAS_MIN} charlas verás aquí tus medidas (llevas ${t.charlas}).`), pel));
  }
  return h(
    'div',
    { class: 'tu-nivel', id: 'tu-nivel' },
    cabeza,
    tarjetaExamen(),
    h('h3', { class: 'tn-sub' }, 'Tus últimas charlas'),
    h('p', { class: 'suave', id: 'tn-porque' }, `${t.mediana ? `Suenan a ${t.mediana}` : 'Aún no hay nivel de tus charlas'}${t.motivo ? `. ${t.motivo}` : '.'}`),
    h(
      'ul',
      { class: 'barras-nivel' },
      t.barras.map((b) =>
        h(
          'li',
          { class: 'ficha barra-nivel', id: `barra-${b.id}`, dataset: { valor: b.valor == null ? '' : String(b.valor) } },
          h('span', { class: 'ficha-arriba' }, macizo(b.id), h('span', { class: 'bn-num' }, b.valor == null ? '—' : String(b.valor))),
          h('strong', {}, b.nombre),
          h('span', { class: 'bn-pista', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': b.valor == null ? '0' : String(b.valor), 'aria-label': b.nombre }, segmentos((b.valor || 0) / 100, 5)),
          h('small', {}, b.porque)
        )
      )
    ),
    h('div', { class: 'tarjeta tn-falta' }, h('h3', {}, 'Para oír menos español'), h('ul', { class: 'lista-falta', id: 'tn-falta' }, t.falta.map((x) => h('li', {}, x))), pel)
  );
}
