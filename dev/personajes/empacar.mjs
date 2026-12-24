// Convierte las capas renderizadas (PNG de capas.py y cafe.py) en lo que carga la app: modelos/zuri/*.webp, modelos/zuri.webp y js/zuri-capas.js.
// Uso: node dev/personajes/empacar.mjs <carpeta con los PNG> [carpeta de la app]      (CHROMIUM = ruta del módulo de Playwright, NAVEGADOR = ejecutable)
import fs from 'fs';
import path from 'path';
import http from 'http';
import { pathToFileURL } from 'url';
const { chromium } = await import(process.env.CHROMIUM ? pathToFileURL(process.env.CHROMIUM).href : 'playwright');
const dir = process.argv[2], app = process.argv[3] || '.', sal = path.join(app, 'modelos/zuri');
fs.mkdirSync(sal, { recursive: true }); fs.mkdirSync(path.join(app, 'js'), { recursive: true });
const J = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + '.json')));
const cajas = J('cajas'), puntos = J('puntos'), angulos = J('brazo');
const hay = (re) => fs.readdirSync(dir).filter((f) => re.test(f)).map((f) => f.slice(0, -4));
const bocas = ['media', 'poco', 'abierta', 'o', 'e', 'sonrisa', 'risa', 'duda', 'picara', 'guino'], ojos = hay(/^ojos_.*png$/).map((n) => n.slice(5));
// los PNG se sirven por HTTP local: son demasiado grandes para pasarlos como texto
const srv = http.createServer((q, r) => { const f = path.join(dir, path.basename(q.url)); r.setHeader('access-control-allow-origin', '*'); /\.png$/.test(f) && fs.existsSync(f) ? r.end(fs.readFileSync(f)) : (r.writeHead(200, { 'content-type': 'text/html' }), r.end('')); }).listen(0);
const puerto = await new Promise((ok) => srv.on('listening', () => ok(srv.address().port)));
const nav = await chromium.launch({ executablePath: process.env.NAVEGADOR || undefined }), p = await nav.newPage();
p.on('console', (m) => console.log('·', m.text())); await p.goto(`http://localhost:${puerto}/`);
const res = await p.evaluate(async ({ cajas, puntos, angulos, bocas, ojos, Q }) => {
  const W = puntos.ancho, H = puntos.alto, out = {}, at = { boca: {}, ojoI: {}, ojoD: {} }, pieza = {};
  const lienzo = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d', { willReadFrequently: true })]; };
  const img = async (n) => { const i = new Image(); i.src = `/${n}.png`; await i.decode(); return i; };
  const pix = async (n) => { const i = await img(n), [k, x] = lienzo(i.width, i.height); x.drawImage(i, 0, 0); return [k, x, x.getImageData(0, 0, i.width, i.height)]; };
  const web = (k, q) => k.toDataURL('image/webp', q).split(',')[1];
  const s01 = (v) => (v = Math.max(0, Math.min(1, v))) * v * (3 - 2 * v);
  // «quita»: cuánto de cada punto se queda con el cuerpo (cuello bajo). El pelo que sobresale toma el valor del punto más cercano de su fila.
  const mascara = async (n) => {
    const [, , d] = await pix(n), w = d.width, h = d.height, m = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let ult = -1; const f = y * w;
      for (let x = 0; x < w; x++) if (d.data[(f + x) * 4 + 3] > 200) { const v = d.data[(f + x) * 4] / 255; if (ult < 0) for (let k = 0; k < x; k++) m[f + k] = v; else if (x - ult > 1) for (let k = ult + 1; k < x; k++) m[f + k] = k - ult < x - k ? m[f + ult] : v; m[f + x] = v; ult = x; }
      if (ult < 0) { if (y) for (let x = 0; x < w; x++) m[f + x] = m[f - w + x]; } else for (let k = ult + 1; k < w; k++) m[f + k] = m[f + ult];
    }
    return m;
  };
  const recorta = async (n, q) => { const [k, x, d] = await pix(n), m = await mascara(q); for (let i = 0; i < m.length; i++) d.data[i * 4 + 3] = Math.round(d.data[i * 4 + 3] * (1 - s01(m[i]))); x.putImageData(d, 0, 0); return k; };
  const limites = (k) => { const d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; let a = [k.width, k.height, 0, 0]; for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) if (d[(y * k.width + x) * 4 + 3] > 5) { if (x < a[0]) a[0] = x; if (y < a[1]) a[1] = y; if (x > a[2]) a[2] = x; if (y > a[3]) a[3] = y; } return [Math.max(0, a[0] - 1), Math.max(0, a[1] - 1), Math.min(k.width, a[2] + 2), Math.min(k.height, a[3] + 2)]; };
  const corta = (k, r) => { const [c, x] = lienzo(r[2] - r[0], r[3] - r[1]); x.drawImage(k, -r[0], -r[1]); return c; };
  const limpia = (k, r) => { const x = k.getContext('2d'); for (const c of r) x.clearRect(c[0], c[1], c[2] - c[0], c[3] - c[1]); return k; };
  // ---------- cabeza, y cuerpo con el cuello bajo pegado ----------
  const ruido = [[850, 700, W, H]];                                  // pelitos sueltos que asoman por detrás del cuello de la chamarra
  const cab = limpia(await recorta('cabeza_full', 'cabeza_quita'), ruido);
  const [cu, cx] = await pix('cuerpo_sin'), [ck, ckx, cd] = await pix('cabeza_full'), qm = await mascara('cabeza_quita');
  for (let i = 0; i < qm.length; i++) cd.data[i * 4 + 3] = Math.round(cd.data[i * 4 + 3] * s01(qm[i] / 0.10));
  ckx.putImageData(cd, 0, 0); limpia(ck, ruido); cx.drawImage(ck, 0, 0);
  for (const [n, k] of [['cuerpo', cu], ['cabeza', cab]]) { const r = limites(k); pieza[n] = { x: r[0], y: r[1] }; out[n] = web(corta(k, r), Q.cuerpo); }
  // ---------- fondo: ya va desenfocado, a 800 de ancho no pierde nada ----------
  const fo = await img('fondo'), [fk, fx] = lienzo(800, 1000); fx.imageSmoothingQuality = 'high'; fx.drawImage(fo, 0, 0, 800, 1000); out.fondo = web(fk, Q.fondo);
  // ---------- orejas y antebrazo: recortes en una sola imagen ----------
  const trozos = [];
  for (const o of ['orejaI', 'orejaD']) for (const v of ['_entera', '']) { const [k] = await pix(o + v), r = limites(k); trozos.push([o + v, corta(k, r), r]); }
  const brazos = [];
  for (const f of Object.keys(angulos).sort((a, b) => a - b)) { const [k] = await pix('brazo_' + f), r = limites(k); trozos.push(['brazo' + f, corta(k, r), r]); brazos.push({ f: f / 100, a: angulos[f], n: 'brazo' + f }); }
  const estante = (lista, ancho) => { let x = 0, y = 0, al = 0; const o = [...lista].sort((a, b) => b[1].height - a[1].height), q = []; for (const t of o) { if (x + t[1].width > ancho) (x = 0), (y += al + 2), (al = 0); q.push([t, x, y]); x += t[1].width + 2; al = Math.max(al, t[1].height); } const [k, c] = lienzo(ancho, y + al); for (const [t, a, b] of q) c.drawImage(t[1], a, b); return [k, q]; };
  { const [k, q] = estante(trozos, 1400); for (const [t, a, b] of q) pieza[t[0]] = { x: t[2][0], y: t[2][1], a, b, w: t[1].width, h: t[1].height }; out.piezas = web(k, Q.cuerpo); console.log('piezas', k.width, k.height); }
  // ---------- cara: bocas y ojos ----------
  const B = cajas.boca, E = cajas.ojos, cara = [], K = {};
  for (const b of bocas) { const k = await recorta('boca_' + b, 'quita_' + b); K['boca' + b] = k; cara.push([['boca', b], k]); }
  for (const o of ojos) { const [k] = await pix('ojos_' + o); K['ojos' + o] = k; for (const l of ['ojoI', 'ojoD']) { const r = cajas[l]; cara.push([[l, o], corta(k, [r[0] - E[0], r[1] - E[1], r[2] - E[0], r[3] - E[1]])]); } }
  { const [k, q] = estante(cara, 4 * (B[2] - B[0] + 2)); for (const [t, a, b] of q) at[t[0][0]][t[0][1]] = [a, b]; out.cara = web(k, Q.cara); console.log('cara', k.width, k.height); }
  // ---------- imágenes fijas ----------
  const hueco = (x, r, k) => { const w = r[2] - r[0], h = r[3] - r[1]; x.clearRect(r[0] + 12, r[1] + 12, w - 24, h - 24); x.save(); x.beginPath(); x.rect(r[0] + 12, r[1] + 12, w - 24, h - 24); x.clip(); x.drawImage(k, r[0], r[1]); x.restore(); };
  const entera = async (boca, ojo, brazo) => {
    const [k, x] = lienzo(W, H), [c2, x2] = lienzo(W, H); x2.drawImage(cab, 0, 0); if (boca) hueco(x2, B, K['boca' + boca]); if (ojo) hueco(x2, E, K['ojos' + ojo]);
    x.drawImage(cu, 0, 0); x.drawImage(await img('brazo_' + brazo), 0, 0); for (const o of ['orejaI_entera', 'orejaD_entera']) x.drawImage(await img(o), 0, 0); x.drawImage(c2, 0, 0); for (const o of ['orejaI', 'orejaD']) x.drawImage(await img(o), 0, 0); return k;
  };
  const reposo = await entera(null, null, '0');
  { const [k, x] = lienzo(1000, 1250); x.imageSmoothingQuality = 'high'; x.drawImage(fo, 0, 0, 1000, 1250); x.drawImage(reposo, 0, 0, 1000, 1250); out.escena = web(k, Q.escena); }
  const V = { x: 250, y: 20, l: 760 }, busto = (k) => { const [c, x] = lienzo(480, 480); x.imageSmoothingQuality = 'high'; x.drawImage(k, V.x, V.y, V.l, V.l, 0, 0, 480, 480); return web(c, 0.86); };
  out.busto = busto(reposo); out.feliz = busto(await entera('guino', 'guino', '0'));
  return { out, at, pieza, brazos, busto: V };
}, { cajas, puntos, angulos, bocas, ojos, Q: { cuerpo: +process.env.QC || 0.84, cara: +process.env.QA || 0.8, fondo: 0.82, escena: 0.82 } });
await nav.close(); srv.close();
for (const n in res.out) fs.writeFileSync(n === 'busto' ? path.join(app, 'modelos/zuri.webp') : path.join(sal, n + '.webp'), Buffer.from(res.out[n], 'base64'));
const red = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));
const { ancho, alto, ...pts } = puntos, { ojos: _, ...cj } = cajas;
fs.writeFileSync(path.join(app, 'js/zuri-capas.js'), `// Generado por dev/personajes/empacar.mjs: medidas de las capas de Zuri y dónde está cada boca, ojo, oreja y brazo dentro de sus imágenes.\nexport const CAPAS = ${JSON.stringify(red({ ancho, alto, ...pts, cajas: cj, pieza: res.pieza, brazos: res.brazos, busto: res.busto, atlas: res.at }))};\n`);
let tot = 0; for (const f of fs.readdirSync(sal)) { const k = fs.statSync(path.join(sal, f)).size; tot += k; console.log(f, Math.round(k / 1024), 'KB'); }
console.log('TOTAL', Math.round((tot + fs.statSync(path.join(app, 'modelos/zuri.webp')).size) / 1024), 'KB (con el busto)');
