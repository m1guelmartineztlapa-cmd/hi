// Fase 7B: «Tu semana» (#/semana): qué hiciste, qué avanzó, qué te cuesta y para cuándo tu próximo nivel. Las cuentas: semana.js.
import { h, hoyLocal } from '../util.js';
import { guardar } from '../store.js';
import { cabezaSub, grupo, fila, tiraDias } from '../componentes.js';
import { Mayus, nombreDe } from '../alumno.js';
import { pruebas } from '../nivel.js';
import { resumenSemana } from '../semana.js';
import { textoDictado } from '../aprendizaje.js';
import { ir } from '../app.js';

const AVANCE = { camino: 'En camino', dominada: 'Dominada', usada: 'Ya la usas al hablar' };
const mes = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { month: 'long' });
const dia = (f) => Number(f.slice(8));
const horas = (n) => (n < 10 ? String(Math.round(n * 10) / 10).replace('.', ',') : String(Math.round(n)));

export function semana() {
  const s = resumenSemana();
  pruebas().semanaVista = hoyLocal();
  guardar();
  const cumplidos = s.dias.filter((d) => d.ok).length;
  const dif = s.minutos - s.antes;
  const comparar = !s.antes ? '' : dif === 0 ? ' Igual que la anterior.' : ` ${Math.abs(dif)} ${dif > 0 ? 'más' : 'menos'} que la anterior.`;
  return h(
    'section',
    { class: 'pantalla pantalla-semana' },
    cabezaSub('Tu semana', '#/progreso', 'Progreso', 'volver-semana'),
    h('p', { class: 'suave se-fechas', id: 'se-fechas' }, `Del ${dia(s.desde)}${mes(s.desde) === mes(s.hasta) ? '' : ` de ${mes(s.desde)}`} al ${dia(s.hasta)} de ${mes(s.hasta)}`),
    h('div', { class: 'ficha tarjeta-racha', id: 'se-minutos', dataset: { minutos: s.minutos } },
      h('span', { class: 'dato-num' }, String(s.minutos), h('small', {}, ' min')),
      tiraDias(s.hasta),
      h('p', { class: 'tr-pie' }, `Cumpliste tu meta ${cumplidos} de 7 días.${comparar}`)),
    s.avances.length
      ? grupo('Avanzaste', [...s.avances.slice(0, 6).map((a) => fila({ ico: 'hecho', tono: 'verde', titulo: Mayus(nombreDe(a.id)), detalle: AVANCE[a.a], flecha: false, datos: { id: a.id } })), s.avances.length > 6 && fila({ titulo: `Y ${s.avances.length - 6} más`, flecha: false })], { id: 'se-avances' })
      : h('div', { class: 'tarjeta', id: 'se-avances' }, h('p', { class: 'suave' }, 'Ninguna estructura cambió de estado esta semana. Con una lección o 5 minutos en silencio ya se mueve.')),
    s.oido ? h('div', { class: 'tarjeta', id: 'se-oido', dataset: { audios: s.oido.n, pct: s.oido.pct } }, h('h3', {}, `De oído entendiste el ${s.oido.pct} %`), h('p', { class: 'suave' }, `${s.oido.n === 1 ? 'Un audio' : `${s.oido.n} audios`}, a velocidad ${String(s.oido.v).replace('.', ',')}.`), s.oido.dictado && h('p', { class: 'suave', id: 'se-dictado' }, textoDictado(s.oido))) : '',
    s.cuesta.length ? grupo('Lo que te cuesta', s.cuesta.map((x) => fila({ ico: 'repaso', tono: 'rojo', titulo: Mayus(x.nombre), detalle: x.porque, alTocar: () => ir(`#/silencio/${x.id}`), datos: { id: x.id } })), { id: 'se-cuesta' }) : '',
    grupo('Sigue', [fila({ ico: 'objetivo', tono: 'azul', titulo: Mayus(s.foco.nombre), detalle: s.foco.porqueCorto, alTocar: () => ir(`#/silencio/${s.foco.id}`), datos: { id: s.foco.id } })], { id: 'se-foco' }),
    h('div', { class: 'tarjeta', id: 'se-forma' }, h('h3', {}, 'Cómo recuerdas más'), h('p', { class: 'suave' }, s.forma || 'Aún no lo sé: hace falta que un mismo ejercicio te vuelva otro día. Pasa solo, con el repaso y la práctica en silencio.')),
    tarjetaEstimacion(s.estimacion)
  );
}

export function tarjetaEstimacion(e) {
  const caja = (...x) => h('div', { class: 'tarjeta', id: 'se-estimacion', dataset: { meses: e.meses ? e.meses.join('-') : '' } }, ...x);
  if (e.hecho) return caja(h('h3', {}, `${e.nivel} ya está comprobado`), h('p', { class: 'suave' }, 'Te queda su examen, que también es hablado.'));
  if (e.pocos !== undefined) return caja(h('h3', {}, `¿Cuándo terminas ${e.nivel}?`), h('p', { class: 'suave' }, `Lo calcularé cuando lleves 7 días de práctica (llevas ${e.pocos}).`));
  if (!e.faltan) return caja(h('h3', {}, `Ya tienes las horas de ${e.nivel}`), h('p', { class: 'suave' }, 'Lo que falta es aprobar su examen.'));
  if (e.parado) return caja(h('h3', {}, `¿Cuándo terminas ${e.nivel}?`), h('p', { class: 'suave' }, 'Sin práctica en las últimas semanas no hay fecha que calcular.'));
  const [a, b] = e.meses;
  return caja(
    h('h3', {}, `${e.nivel} en ${a} a ${b} meses`),
    h('p', { class: 'suave' }, `Es una estimación, no una promesa. Entre ${mes(e.desde)} de ${e.desde.slice(0, 4)} y ${mes(e.hasta)} de ${e.hasta.slice(0, 4)}.`),
    h('p', { class: 'suave' }, `Sale de ${horas(e.faltan)} horas que faltan, según tablas orientativas, y de tus ${Math.round(e.ritmo)} min al día del último mes. El nivel lo da el examen, no las horas.`)
  );
}
