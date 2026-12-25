// Fase 9B: «Cómo se calcula» (#/calculo): qué abre el examen de cada nivel, de dónde sale cada cuenta y qué no es. No guarda nada.
import { h } from '../util.js';
import { cabezaSub } from '../componentes.js';
import { PALABRAS, DIAS_PALABRAS, DOMINADAS_PARA_ABRIR, USADAS_PARA_ABRIR, ESTABLES_PARA_ABRIR, mil } from '../nivel.js';
import { DIAS_ESTABLE } from '../alumno.js';
import { TODAS } from '../palabras-todas.js';
import { REALES, FALSAS } from '../prueba-palabras.js';
import { APRUEBA, MINIMO_PARTE } from '../pruebas.js';
export { estilos } from './prueba-palabras.js';

const pct = (x) => `${Math.round(x * 100)} %`;
const tarjeta = (id, titulo, ...hijos) => h('div', { class: 'tarjeta', id }, h('h2', {}, titulo), ...hijos);
const p = (...x) => h('p', { class: 'suave' }, ...x);

export function calculo() {
  const total = mil(TODAS.length);
  return h('section', { class: 'pantalla calculo' },
    cabezaSub('Cómo se calcula', '#/progreso', 'Progreso'),
    tarjeta('ca-examen', 'Qué abre el examen',
      p(`Hacen falta cuatro cosas a la vez: dominar el ${pct(DOMINADAS_PARA_ABRIR)} de las estructuras del nivel, usar bien al hablar el ${pct(USADAS_PARA_ABRIR)}, recordar semanas después el ${pct(ESTABLES_PARA_ABRIR)} y reconocer un mínimo de palabras.`),
      p(`El nivel lo da el examen: ${APRUEBA} de 100, con ${MINIMO_PARTE} o más en cada parte.`)),
    tarjeta('ca-estable', 'Recordar semanas después',
      p(`Una estructura cuenta cuando la aciertas a la primera, por escrito, ${DIAS_ESTABLE} días o más después de dominarla. Si la fallas no pierdes nada: vuelve a los 7 días.`)),
    tarjeta('ca-palabras', 'Tus palabras',
      p(`La prueba enseña ${REALES} palabras de las ${total} más usadas del inglés y ${FALSAS} inventadas. Lo que marcas de las inventadas se descuenta, porque también habrás marcado así alguna de verdad. Es una cuenta aproximada: por eso se enseña de 50 en 50. Se repite a los ${DIAS_PALABRAS} días.`),
      p('Para abrir el examen hacen falta dos pruebas seguidas que lleguen al mínimo, porque una sola puede salir alta por suerte. La segunda se puede hacer desde el día siguiente.'),
      h('table', { class: 'ca-tabla' }, h('tbody', {}, Object.entries(PALABRAS).map(([nivel, n]) => h('tr', {}, h('th', { scope: 'row' }, `Examen de ${nivel}`), h('td', {}, mil(n)))))),
      p('Los mínimos de A2, B1 y B2 adaptan a esta lista los de Milton y Alexiou, dos investigadores del vocabulario. El de A1 lo pusimos nosotros. No son una norma oficial.')),
    tarjeta('ca-oficial', 'Qué no es', p('hi no da títulos. Sus niveles dicen cómo te va en sus propias pruebas. Si necesitas un certificado, hace falta un examen externo.')));
}
