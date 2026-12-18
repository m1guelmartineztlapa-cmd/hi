// Eva: avatar 2D propio, dibujado en SVG (arte original de «hi»).
// data-estado: reposo · pensando · hablando · escuchando
// data-emocion: neutral · feliz · risa · sorprendida · duda · animo · celebrando
// data-gesto (fase 1.3, gestos de un momento): saludar · asentir · pensar · reir · sorpresa · pulgar ·
//   celebrar · duda · atento · despedirse
// data-boca: la forma de la boca. Con voz de audio se mueve con el volumen real (labios sincronizados);
//   con la voz del sistema, animación genérica de habla.
// Reposo con vida: respira, parpadea, inclina la cabeza y a veces mira a un lado.

const PALMA = (x, y, giro = 0) => `
  <g transform="translate(${x} ${y}) rotate(${giro})">
    <rect x="-9" y="-21" width="4.6" height="13" rx="2.3" class="eva-piel"/>
    <rect x="-4" y="-24" width="4.6" height="15" rx="2.3" class="eva-piel"/>
    <rect x="1" y="-23" width="4.6" height="14" rx="2.3" class="eva-piel"/>
    <rect x="6" y="-19" width="4.2" height="11" rx="2.1" class="eva-piel"/>
    <rect x="-13" y="-8" width="5" height="11" rx="2.5" transform="rotate(-35 -10 -3)" class="eva-piel"/>
    <rect x="-10" y="-11" width="20" height="17" rx="8" class="eva-piel"/>
  </g>`;
const PUNO_PULGAR = (x, y) => `
  <g transform="translate(${x} ${y})">
    <rect x="-3" y="-26" width="7" height="16" rx="3.5" class="eva-piel"/>
    <rect x="-10" y="-12" width="22" height="19" rx="7" class="eva-piel"/>
    <path d="M-7 -4 H9 M-7 1 H9" class="eva-dedos"/>
  </g>`;
const PUNO_BARBILLA = (x, y) => `
  <g transform="translate(${x} ${y})">
    <rect x="-3" y="-17" width="6" height="13" rx="3" class="eva-piel"/>
    <rect x="-10" y="-6" width="20" height="17" rx="7" class="eva-piel"/>
    <path d="M-7 1 H8 M-7 5.5 H8" class="eva-dedos"/>
  </g>`;
const BRAZO = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" class="eva-brazo"/><path d="M${x1} ${y1} L${x1 + (x2 - x1) * 0.45} ${y1 + (y2 - y1) * 0.45}" class="eva-manga"/>`;

import { Avatar3D } from './avatar3d.js';

const SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><clipPath id="eva-corte"><rect x="-40" y="-40" width="280" height="238"/></clipPath></defs>
  <circle cx="100" cy="100" r="96" class="eva-fondo"/>
  <g class="eva-chispas">
    <path d="M30 52 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z" class="eva-chispa"/>
    <path d="M168 86 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa"/>
    <path d="M150 28 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
    <path d="M44 150 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
  </g>
  <g class="eva-cuerpo">
    <g class="eva-hombros">
      <path d="M48 200 C52 162 76 150 100 150 C124 150 148 162 152 200 Z" class="eva-ropa"/>
      <path d="M84 152 L100 170 L116 152" class="eva-cuello-ropa"/>
    </g>
    <g class="eva-cabeza">
      <rect x="89" y="128" width="22" height="26" rx="10" class="eva-piel"/>
      <path d="M44 100 C40 50 70 30 100 30 C130 30 160 50 156 100 C158 122 152 140 140 146 C142 128 140 116 136 108 L64 108 C60 116 58 128 60 146 C48 140 42 122 44 100 Z" class="eva-pelo"/>
      <ellipse cx="100" cy="96" rx="41" ry="45" class="eva-piel"/>
      <path d="M58 86 C60 56 84 44 108 48 C124 50 138 60 142 80 C128 70 112 64 96 66 C80 68 68 76 58 86 Z" class="eva-pelo"/>
      <rect x="120" y="54" width="18" height="7" rx="3.5" transform="rotate(-24 129 57)" class="eva-pinza"/>
      <circle cx="59" cy="100" r="7" class="eva-piel"/>
      <circle cx="141" cy="100" r="7" class="eva-piel"/>
      <circle cx="59" cy="108" r="2.6" class="eva-arete"/>
      <circle cx="141" cy="108" r="2.6" class="eva-arete"/>
      <g class="eva-cejas">
        <path d="M69 82 Q79 77 89 81" class="eva-ceja eva-ceja-i"/>
        <path d="M111 81 Q121 77 131 82" class="eva-ceja eva-ceja-d"/>
      </g>
      <g class="eva-ojos">
        <g data-ojos="abiertos">
          <g class="eva-ojo"><ellipse cx="80" cy="96" rx="5.5" ry="7" class="eva-tinta"/><circle cx="82" cy="93" r="1.8" class="eva-brillo"/></g>
          <g class="eva-ojo eva-ojo-d"><ellipse cx="120" cy="96" rx="5.5" ry="7" class="eva-tinta"/><circle cx="122" cy="93" r="1.8" class="eva-brillo"/></g>
        </g>
        <g data-ojos="cerrados">
          <path d="M73 98 Q80 89 87 98" class="eva-linea"/>
          <path d="M113 98 Q120 89 127 98" class="eva-linea"/>
        </g>
        <g data-ojos="guino">
          <g class="eva-ojo"><ellipse cx="80" cy="96" rx="5.5" ry="7" class="eva-tinta"/><circle cx="82" cy="93" r="1.8" class="eva-brillo"/></g>
          <path d="M113 97 Q120 101 127 97" class="eva-linea"/>
        </g>
      </g>
      <circle cx="69" cy="113" r="6.5" class="eva-mejilla"/>
      <circle cx="131" cy="113" r="6.5" class="eva-mejilla"/>
      <g class="eva-boca">
        <path data-forma="sonrisa" d="M89 119 Q100 127 111 119" class="eva-linea"/>
        <path data-forma="sonrisa-grande" d="M86 117 Q100 131 114 117" class="eva-linea"/>
        <path data-forma="risa" d="M85 116 Q100 116 115 116 Q112 134 100 134 Q88 134 85 116 Z" class="eva-tinta"/>
        <ellipse data-forma="o" cx="100" cy="124" rx="6" ry="7.5" class="eva-tinta"/>
        <path data-forma="torcida" d="M90 124 Q100 121 112 118" class="eva-linea"/>
        <path data-forma="pensando" d="M92 124 Q100 121 108 123" class="eva-linea"/>
        <path data-forma="cerrada" d="M91 121 Q100 124 109 121" class="eva-linea"/>
        <ellipse data-forma="media" cx="100" cy="122" rx="8" ry="4.5" class="eva-tinta"/>
        <g data-forma="abierta"><ellipse cx="100" cy="123" rx="9" ry="8" class="eva-tinta"/><ellipse cx="100" cy="127" rx="5.5" ry="3" class="eva-lengua"/></g>
      </g>
    </g>
    <!-- Manos: cada gesto tiene su brazo y su mano; aparecen deslizándose desde abajo (recortadas al borde). -->
    <g clip-path="url(#eva-corte)">
    <g class="eva-mano" data-mano="ola">${BRAZO(176, 214, 162, 128)}<g class="eva-palma-ola">${PALMA(162, 122, 12)}</g></g>
    <g class="eva-mano" data-mano="barbilla">${BRAZO(138, 214, 114, 152)}${PUNO_BARBILLA(112, 148)}</g>
    <g class="eva-mano" data-mano="pulgar">${BRAZO(170, 214, 156, 160)}${PUNO_PULGAR(156, 156)}</g>
    <g class="eva-mano" data-mano="arriba">${BRAZO(58, 214, 38, 92)}${PALMA(38, 86, -14)}${BRAZO(142, 214, 162, 92)}${PALMA(162, 86, 14)}</g>
    <g class="eva-mano" data-mano="mejillas">${BRAZO(54, 214, 64, 142)}${PALMA(64, 136, -8)}${BRAZO(146, 214, 136, 142)}${PALMA(136, 136, 8)}</g>
    <g class="eva-mano" data-mano="palmas">${BRAZO(52, 214, 40, 176)}${PALMA(38, 170, -60)}${BRAZO(148, 214, 160, 176)}${PALMA(162, 170, 60)}</g>
    <g class="eva-mano" data-mano="oreja">${BRAZO(170, 214, 150, 118)}${PALMA(148, 108, -18)}</g>
    </g>
  </g>
  <g class="eva-burbuja">
    <circle cx="160" cy="44" r="16" class="eva-nube"/>
    <circle cx="153" cy="44" r="2.6" class="eva-punto"/><circle cx="160" cy="44" r="2.6" class="eva-punto"/><circle cx="167" cy="44" r="2.6" class="eva-punto"/>
  </g>
</svg>`;

/** Personajes: el dibujo y el nombre para lectores de pantalla. */
export const PERSONAJES = {
  eva: { svg: SVG, etiqueta: 'Eva, tu tutora' },
};

/** Boca en reposo y ojos de cada emoción. */
const CARA = {
  neutral: { boca: 'sonrisa', ojos: 'abiertos' },
  feliz: { boca: 'sonrisa-grande', ojos: 'abiertos' },
  risa: { boca: 'risa', ojos: 'cerrados' },
  sorprendida: { boca: 'o', ojos: 'abiertos' },
  duda: { boca: 'torcida', ojos: 'abiertos' },
  animo: { boca: 'sonrisa-grande', ojos: 'guino' },
  celebrando: { boca: 'risa', ojos: 'cerrados' },
};

/**
 * Gestos de un momento: qué mano muestran, cuánto duran y qué cara ponen mientras tanto.
 * (Los movimientos de cabeza y cuerpo están en el CSS: .eva[data-gesto='…'].)
 */
export const GESTOS = {
  saludar: { mano: 'ola', ms: 1900, emocion: 'feliz' },
  asentir: { mano: null, ms: 1100 },
  pensar: { mano: 'barbilla', ms: 1800 },
  reir: { mano: null, ms: 1500, emocion: 'risa' },
  sorpresa: { mano: 'mejillas', ms: 1400, emocion: 'sorprendida' },
  pulgar: { mano: 'pulgar', ms: 1500, emocion: 'feliz' },
  celebrar: { mano: 'arriba', ms: 2200, emocion: 'celebrando' },
  duda: { mano: 'palmas', ms: 1500, emocion: 'duda' },
  atento: { mano: 'oreja', ms: 1600 },
  despedirse: { mano: 'ola', ms: 2000, emocion: 'feliz', ojos: 'cerrados' },
  // Fase 1.5: ceja levantada para la ironía (la usa Zuri; en 2D queda por compatibilidad).
  ceja: { mano: null, ms: 1700, emocion: 'duda' },
};

export const ESTADOS = ['reposo', 'pensando', 'hablando', 'escuchando'];

export class Avatar {
  /** Eva en 2D. Para elegir tutora usa crearAvatar (Zuri es 3D, ver avatar3d.js). */
  constructor(tamano = 'grande', personaje = 'eva') {
    const p = PERSONAJES[personaje] ? personaje : 'eva';
    this.personaje = p;
    this.el = document.createElement('div');
    this.el.className = `eva eva-${tamano}${p === 'eva' ? '' : ` ${p}`}`;
    this.el.innerHTML = PERSONAJES[p].svg;
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', PERSONAJES[p].etiqueta);
    this.el.dataset.antifaz = 'no';
    this.boca = 'sonrisa';
    this._emocion = 'neutral';
    this.el.dataset.emocion = 'neutral';
    this.el.dataset.ojos = 'abiertos';
    this.el.dataset.mira = 'tu';
    this.estado('reposo');
    this._vivo = true;
    this._programarParpadeo();
    this._programarInclinacion();
  }

  /**
   * reposo · pensando · hablando · escuchando
   * opciones.sincronizada (hablando): la boca la mueve el volumen real de la voz (nivelVoz).
   */
  estado(e, opciones = {}) {
    this.el.dataset.estado = e;
    clearInterval(this._bocaTimer);
    this._sincronizada = false;
    if (e !== 'escuchando') this.nivel(0);
    this.el.dataset.mira = e === 'pensando' ? 'arriba' : 'tu'; // mientras habla o escucha, te mira
    if (e === 'hablando') {
      if (opciones && opciones.sincronizada) {
        this._sincronizada = true;
        this._ponerBoca('cerrada');
      } else {
        const formas = ['media', 'abierta', CARA[this._emocion].boca === 'risa' ? 'risa' : 'sonrisa'];
        this._bocaTimer = setInterval(() => {
          const otras = formas.filter((f) => f !== this.boca);
          this._ponerBoca(otras[Math.floor(Math.random() * otras.length)]);
        }, 130);
        this._ponerBoca('media');
      }
    } else if (e === 'pensando') {
      this._ponerBoca('pensando');
    } else {
      this._ponerBoca(CARA[this._emocion].boca);
    }
  }

  /** Volumen de la voz (0..1) mientras habla con audio: abre más o menos la boca. */
  nivelVoz(n) {
    if (!this._sincronizada || this.el.dataset.estado !== 'hablando') return;
    const forma = n < 0.08 ? 'cerrada' : n < 0.3 ? 'media' : n < 0.65 ? (this.boca === 'o' ? 'abierta' : Math.random() < 0.15 ? 'o' : 'abierta') : 'abierta';
    if (forma !== this.boca) this._ponerBoca(forma);
  }

  /** Cambia la emoción (cara). Si no se reconoce, queda neutral. */
  emocion(nombre) {
    const e = CARA[nombre] ? nombre : 'neutral';
    this._emocion = e;
    this.el.dataset.emocion = e;
    if (!this.el.dataset.gesto) this.el.dataset.ojos = CARA[e].ojos;
    if (this.el.dataset.estado === 'reposo' || this.el.dataset.estado === 'escuchando') this._ponerBoca(CARA[e].boca);
  }

  get emocionActual() {
    return this._emocion;
  }

  /** Gesto de un momento (saludar, asentir, celebrar…). Vuelve sola a su estado al terminar. */
  gesto(nombre) {
    const g = GESTOS[nombre];
    if (!g) return;
    clearTimeout(this._gestoTimer);
    const antes = this._emocion;
    this.el.dataset.gesto = nombre;
    if (g.mano) this.el.dataset.mano = g.mano;
    else delete this.el.dataset.mano;
    if (g.emocion) this.emocion(g.emocion);
    if (g.ojos) this.el.dataset.ojos = g.ojos;
    this._gestoTimer = setTimeout(() => {
      delete this.el.dataset.gesto;
      delete this.el.dataset.mano;
      if (g.emocion && this._emocion === g.emocion) this.emocion(g.emocion === 'celebrando' ? 'feliz' : antes);
      else this.el.dataset.ojos = CARA[this._emocion].ojos;
    }, g.ms);
  }

  /** Fase 1.5: era el antifaz de Sabrina; desde la 2C no hace nada (se deja para no romper llamadas). */
  antifaz(si) {
    this.el.dataset.antifaz = si ? 'si' : 'no';
  }

  /** Nivel del micrófono (0..1): Eva asiente mientras escucha. */
  nivel(n) {
    this.el.style.setProperty('--nivel', Number(n || 0).toFixed(2));
  }

  _ponerBoca(f) {
    this.boca = f;
    this.el.dataset.boca = f;
  }

  _programarParpadeo() {
    const espera = 2800 + Math.random() * 2600;
    this._parpTimer = setTimeout(() => {
      if (!this._vivo) return;
      if (this._montado && !this.el.isConnected) return this.destruir(); // ya no está en pantalla
      if (this.el.isConnected) this._montado = true;
      if (this.el.dataset.ojos === 'abiertos') {
        this.el.classList.add('parpadea');
        setTimeout(() => this.el.classList.remove('parpadea'), 150);
      }
      this._programarParpadeo();
    }, espera);
  }

  /** Reposo con vida: a ratos inclina la cabeza o mira a un lado y vuelve a mirarte. */
  _programarInclinacion() {
    const espera = 5000 + Math.random() * 5000;
    this._incTimer = setTimeout(() => {
      if (!this._vivo) return;
      if (this.el.dataset.estado === 'reposo' && !this.el.dataset.gesto) {
        const r = Math.random();
        if (r < 0.5) {
          const lado = r < 0.25 ? 'inclina-i' : 'inclina-d';
          this.el.classList.add(lado);
          setTimeout(() => this.el.classList.remove(lado), 1600);
        } else {
          this.el.dataset.mira = r < 0.75 ? 'izq' : 'der';
          setTimeout(() => this.el.dataset.estado === 'reposo' && (this.el.dataset.mira = 'tu'), 1300);
        }
      }
      this._programarInclinacion();
    }, espera);
  }

  destruir() {
    this._vivo = false;
    clearTimeout(this._parpTimer);
    clearTimeout(this._incTimer);
    clearTimeout(this._gestoTimer);
    clearInterval(this._bocaTimer);
  }
}

/** Fase 2C: crea el avatar de la tutora: Zuri en 3D (avatar3d.js) o Eva en 2D. Misma interfaz para las dos. */
export function crearAvatar(tamano = 'grande', personaje = 'eva') {
  return personaje === 'zuri' ? new Avatar3D(tamano) : new Avatar(tamano, personaje);
}
