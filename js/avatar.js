// Eva: avatar 2D propio, dibujado en SVG.
// data-estado: reposo · pensando · hablando · escuchando
// data-emocion: neutral · feliz · risa · sorprendida · duda · animo · celebrando
// data-boca: la forma de la boca (se anima sola al hablar).
// Micro-movimientos en reposo: respira (CSS), parpadea e inclina la cabeza (al azar).

const SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="100" cy="100" r="96" class="eva-fondo"/>
  <g class="eva-chispas">
    <path d="M30 52 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z" class="eva-chispa"/>
    <path d="M168 86 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa"/>
    <path d="M150 28 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
  </g>
  <g class="eva-cuerpo">
    <path d="M48 200 C52 162 76 150 100 150 C124 150 148 162 152 200 Z" class="eva-ropa"/>
    <path d="M84 152 L100 170 L116 152" class="eva-cuello-ropa"/>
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
        <ellipse data-forma="media" cx="100" cy="122" rx="8" ry="4.5" class="eva-tinta"/>
        <g data-forma="abierta"><ellipse cx="100" cy="123" rx="9" ry="8" class="eva-tinta"/><ellipse cx="100" cy="127" rx="5.5" ry="3" class="eva-lengua"/></g>
      </g>
    </g>
  </g>
  <g class="eva-burbuja">
    <circle cx="160" cy="44" r="16" class="eva-nube"/>
    <circle cx="153" cy="44" r="2.6" class="eva-punto"/><circle cx="160" cy="44" r="2.6" class="eva-punto"/><circle cx="167" cy="44" r="2.6" class="eva-punto"/>
  </g>
</svg>`;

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

export class Avatar {
  constructor(tamano = 'grande') {
    this.el = document.createElement('div');
    this.el.className = `eva eva-${tamano}`;
    this.el.innerHTML = SVG;
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', 'Eva, tu tutora');
    this.boca = 'sonrisa';
    this._emocion = 'neutral';
    this.el.dataset.emocion = 'neutral';
    this.el.dataset.ojos = 'abiertos';
    this.estado('reposo');
    this._vivo = true;
    this._programarParpadeo();
    this._programarInclinacion();
  }

  /** reposo · pensando · hablando · escuchando */
  estado(e) {
    this.el.dataset.estado = e;
    clearInterval(this._bocaTimer);
    if (e !== 'escuchando') this.nivel(0);
    if (e === 'hablando') {
      const formas = ['media', 'abierta', CARA[this._emocion].boca === 'risa' ? 'risa' : 'sonrisa'];
      this._bocaTimer = setInterval(() => {
        const otras = formas.filter((f) => f !== this.boca);
        this._ponerBoca(otras[Math.floor(Math.random() * otras.length)]);
      }, 130);
      this._ponerBoca('media');
    } else if (e === 'pensando') {
      this._ponerBoca('pensando');
    } else {
      this._ponerBoca(CARA[this._emocion].boca);
    }
  }

  /** Cambia la emoción (cara). Si no se reconoce, queda neutral. */
  emocion(nombre) {
    const e = CARA[nombre] ? nombre : 'neutral';
    this._emocion = e;
    this.el.dataset.emocion = e;
    this.el.dataset.ojos = CARA[e].ojos;
    if (this.el.dataset.estado === 'reposo' || this.el.dataset.estado === 'escuchando') this._ponerBoca(CARA[e].boca);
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

  _programarInclinacion() {
    const espera = 6000 + Math.random() * 6000;
    this._incTimer = setTimeout(() => {
      if (!this._vivo) return;
      if (this.el.dataset.estado === 'reposo') {
        const lado = Math.random() < 0.5 ? 'inclina-i' : 'inclina-d';
        this.el.classList.add(lado);
        setTimeout(() => this.el.classList.remove(lado), 1600);
      }
      this._programarInclinacion();
    }, espera);
  }

  destruir() {
    this._vivo = false;
    clearTimeout(this._parpTimer);
    clearTimeout(this._incTimer);
    clearInterval(this._bocaTimer);
  }
}
