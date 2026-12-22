// Convierte las capas renderizadas (PNG) en lo que carga la app: modelos/zuri/*.webp y js/zuri-capas.js (medidas y recortes).
// Uso: node dev/personajes/empacar.mjs <carpeta con los PNG>      (CHROMIUM = ruta del módulo de Playwright)
import fs from 'fs';
import path from 'path';
const { chromium } = await import(process.env.CHROMIUM || 'playwright');
const dir = process.argv[2], sal = 'modelos/zuri';
fs.mkdirSync(sal, { recursive: true });
const c = JSON.parse(fs.readFileSync(path.join(dir, 'capas.json')));
const lee = (n) => 'data:image/png;base64,' + fs.readFileSync(path.join(dir, n + '.png')).toString('base64');
const bocas = ['media', 'poco', 'abierta', 'o', 'e', 'sonrisa', 'risa', 'duda'].filter((b) => fs.existsSync(path.join(dir, `boca_${b}.png`)));
const ojos = fs.readdirSync(dir).filter((f) => /^ojos_/.test(f)).map((f) => f.slice(5, -4));
const nav = await chromium.launch(), p = await nav.newPage();
const res = await p.evaluate(async ({ c, capas, bocas, ojos }) => {
  const img = (s) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = s; });
  const lienzo = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d')]; };
  const web = (k, q) => k.toDataURL('image/webp', q).split(',')[1];
  const out = {}, I = {};
  for (const n in capas) { I[n] = await img(capas[n]); const [k, x] = lienzo(I[n].width, I[n].height); x.drawImage(I[n], 0, 0); out[n] = web(k, n === 'fondo' ? 0.8 : 0.88); }
  // atlas de la cara: bocas arriba, ojos (cada ojo por separado) debajo
  const an = (r) => r[2] - r[0], al = (r) => r[3] - r[1], B = c.cajas.boca, E = c.cajas.ojos, col = 4, w = an(B) + 2, h = al(B) + 2, filas = Math.ceil(bocas.length / col);
  const lados = ['ojoI', 'ojoD'], ew = Math.max(...lados.map((l) => an(c.cajas[l]))) + 2, eh = Math.max(...lados.map((l) => al(c.cajas[l]))) + 2, porFila = Math.floor((w * col) / ew);
  const n = ojos.length * 2, [k, x] = lienzo(w * col, h * filas + eh * Math.ceil(n / porFila)), at = { boca: {}, ojoI: {}, ojoD: {} };
  for (const [i, b] of bocas.entries()) { const q = [(i % col) * w, Math.floor(i / col) * h]; x.drawImage(await img(b[1]), ...q); at.boca[b[0]] = q; }
  let i = 0;
  for (const [nom, src] of ojos) { const im = await img(src); for (const l of lados) { const r = c.cajas[l], q = [(i % porFila) * ew, h * filas + Math.floor(i / porFila) * eh]; x.drawImage(im, r[0] - E[0], r[1] - E[1], an(r), al(r), ...q, an(r), al(r)); at[l][nom] = q; i++; } }
  out.cara = web(k, 0.88);
  // imagen fija: busto cuadrado sin fondo, y la escena entera para «reducir movimiento»
  const junta = (x, capas) => capas.forEach((q) => x.drawImage(I[q], 0, 0));
  const [f, fx] = lienzo(480, 480), v = c.ancho * 0.66, z = 480 / v; fx.setTransform(z, 0, 0, z, -c.ancho * 0.19 * z, -c.ancho * 0.016 * z); junta(fx, ['cuerpo', 'cabeza']); out.busto = web(f, 0.9);
  // el mismo busto, contento: boca de sonrisa y ojos más abiertos
  const pega = async (nom, r, lista, o) => { const s = lista.find((q) => q[0] === nom); if (s) { fx.save(); fx.beginPath(); fx.rect(r[0] + 2, r[1] + 2, an(r) - 4, al(r) - 4); fx.clip(); fx.drawImage(await img(s[1]), o[0], o[1]); fx.restore(); } };
  await pega('sonrisa', B, bocas, B); await pega('c0', E, ojos, E); out.feliz = web(f, 0.9);
  const [e, ex] = lienzo(c.ancho, c.alto); junta(ex, ['fondo', 'brazo', 'cuerpo', 'cabeza', 'micro']); out.escena = web(e, 0.85);
  return { out, at };
}, { c, capas: Object.fromEntries(['fondo', 'cuerpo', 'brazo', 'cabeza', 'micro'].map((n) => [n, lee(n)])), bocas: bocas.map((b) => [b, lee('boca_' + b)]), ojos: ojos.map((o) => [o, lee('ojos_' + o)]) });
await nav.close();
for (const n in res.out) fs.writeFileSync(n === 'busto' ? 'modelos/zuri.webp' : `${sal}/${n}.webp`, Buffer.from(res.out[n], 'base64'));
const red = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)));
fs.writeFileSync('js/zuri-capas.js', `// Generado por dev/personajes/empacar.mjs: medidas de las capas de Zuri y dónde está cada boca y cada ojo dentro de cara.webp.\nexport const CAPAS = ${JSON.stringify({ ...red(c), atlas: res.at })};\n`);
console.log('OK', fs.readdirSync(sal).map((f) => `${f} ${Math.round(fs.statSync(`${sal}/${f}`).size / 1024)} KB`).join(' · '));
