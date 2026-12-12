// Mía: avatar 2D propio, dibujado en SVG.
// Estados en data-estado: reposo (parpadea) · pensando (espera a Gemini) · hablando (boca animada).

const SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="100" cy="100" r="96" class="mia-fondo"/>
  <g class="mia-cabeza">
    <path d="M52 200 C56 160 78 148 100 148 C122 148 144 160 148 200 Z" class="mia-ropa"/>
    <rect x="88" y="128" width="24" height="26" rx="10" class="mia-piel"/>
    <path d="M48 92 C46 44 76 30 100 30 C124 30 154 44 152 92 C152 104 148 112 144 116 L56 116 C52 112 48 104 48 92 Z" class="mia-pelo"/>
    <ellipse cx="100" cy="96" rx="42" ry="46" class="mia-piel"/>
    <path d="M56 82 C62 52 86 46 104 50 C96 58 92 66 76 70 C68 72 62 76 56 82 Z" class="mia-pelo"/>
    <path d="M144 82 C140 60 124 48 104 50 C116 56 126 64 144 82 Z" class="mia-pelo"/>
    <circle cx="60" cy="100" r="7" class="mia-piel"/>
    <circle cx="140" cy="100" r="7" class="mia-piel"/>
    <g class="mia-ojos">
      <path d="M70 84 Q80 79 89 84" class="mia-ceja"/>
      <path d="M111 84 Q120 79 130 84" class="mia-ceja"/>
      <g class="mia-ojo"><ellipse cx="80" cy="97" rx="5.5" ry="7" class="mia-tinta"/><circle cx="82" cy="94" r="1.8" class="mia-brillo"/></g>
      <g class="mia-ojo"><ellipse cx="120" cy="97" rx="5.5" ry="7" class="mia-tinta"/><circle cx="122" cy="94" r="1.8" class="mia-brillo"/></g>
    </g>
    <circle cx="70" cy="114" r="6" class="mia-mejilla"/>
    <circle cx="130" cy="114" r="6" class="mia-mejilla"/>
    <g class="mia-boca">
      <path data-forma="cerrada" d="M88 120 Q100 129 112 120" class="mia-linea"/>
      <ellipse data-forma="media" cx="100" cy="123" rx="8" ry="4.5" class="mia-tinta"/>
      <g data-forma="abierta"><ellipse cx="100" cy="124" rx="9" ry="8" class="mia-tinta"/><ellipse cx="100" cy="128" rx="5.5" ry="3" class="mia-lengua"/></g>
      <path data-forma="pensando" d="M92 124 Q100 121 108 123" class="mia-linea"/>
    </g>
  </g>
  <g class="mia-burbuja">
    <circle cx="160" cy="44" r="16" class="mia-nube"/>
    <circle cx="153" cy="44" r="2.6" class="mia-punto"/><circle cx="160" cy="44" r="2.6" class="mia-punto"/><circle cx="167" cy="44" r="2.6" class="mia-punto"/>
  </g>
</svg>`;

export class Avatar {
  constructor(tamano = 'grande') {
    this.el = document.createElement('div');
    this.el.className = `mia mia-${tamano}`;
    this.el.innerHTML = SVG;
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', 'Mía, tu tutora');
    this.boca = 'cerrada';
    this.estado('reposo');
    this._programarParpadeo();
  }

  estado(e) {
    this.el.dataset.estado = e;
    clearInterval(this._bocaTimer);
    if (e === 'hablando') {
      this._bocaTimer = setInterval(() => {
        const formas = ['cerrada', 'media', 'abierta'].filter((f) => f !== this.boca);
        this._ponerBoca(formas[Math.floor(Math.random() * formas.length)]);
      }, 120);
      this._ponerBoca('media');
    } else {
      this._ponerBoca(e === 'pensando' ? 'pensando' : 'cerrada');
    }
  }

  _ponerBoca(f) {
    this.boca = f;
    this.el.dataset.boca = f;
  }

  _programarParpadeo() {
    const espera = 3000 + Math.random() * 2000; // cada 3–5 s al azar
    this._parpTimer = setTimeout(() => {
      if (!this.el.isConnected && this._yaMontado) return; // se quitó de la pantalla
      if (this.el.isConnected) this._yaMontado = true;
      this.el.classList.add('parpadea');
      setTimeout(() => this.el.classList.remove('parpadea'), 160);
      this._programarParpadeo();
    }, espera);
  }

  destruir() {
    clearTimeout(this._parpTimer);
    clearInterval(this._bocaTimer);
  }
}
