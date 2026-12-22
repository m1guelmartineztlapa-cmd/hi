// Aspecto de la app: automático (el del teléfono), claro u oscuro. No es un módulo y va en <head>, antes de los estilos,
// para que la primera imagen ya salga con el color correcto.
(() => {
  const CLAVE = 'hi.aspecto';
  const DE_NOCHE = ['charla', 'bienvenida']; // Zuri en su cabina: la barra del teléfono sigue negra
  const telefono = matchMedia('(prefers-color-scheme: light)');
  const leer = () => {
    try {
      return localStorage.getItem(CLAVE) || 'auto';
    } catch {
      return 'auto';
    }
  };
  const claro = () => (leer() === 'auto' ? telefono.matches : leer() === 'claro');
  const barra = () => {
    const app = document.getElementById('app');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = claro() && !DE_NOCHE.includes(app && app.dataset.ruta) ? '#f2f2f7' : '#000000';
  };
  const aplicar = () => {
    document.documentElement.dataset.tema = claro() ? 'claro' : 'oscuro';
    barra();
  };
  const poner = (v) => {
    try {
      localStorage.setItem(CLAVE, v);
    } catch {}
    aplicar();
  };
  telefono.addEventListener('change', aplicar);
  window.hiTema = { leer, poner, barra };
  aplicar();
})();
