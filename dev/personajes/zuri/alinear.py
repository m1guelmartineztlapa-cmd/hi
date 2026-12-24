# Lleva las imágenes grandes de Miguel al mismo encuadre que los recortes de la referencia (1536 px), con giro, escala y sitio calculados solos.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, OpenImageIO as oiio
RAIZ = os.environ.get('HI_ZURI') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def lee(r): return oiio.ImageBuf(r).get_pixels(oiio.FLOAT)[..., :3]
def buf(a):
    a = np.ascontiguousarray(a.astype(np.float32)); b = oiio.ImageBuf(oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], oiio.FLOAT)); b.set_pixels(b.roi, a); return b
def borra(a, s):
    """Desenfoque tipo gaussiano de ancho s: tres medias móviles seguidas (igual de suave y casi instantáneo)."""
    r = max(1, int(round(s / 4))); a = a.astype(np.float32)
    for eje in (0, 1):
        for _ in range(3):
            b = np.moveaxis(a, eje, 0); c = np.cumsum(np.concatenate([np.repeat(b[:1], r + 1, 0), b, np.repeat(b[-1:], r, 0)], 0), 0, dtype=np.float64); a = np.moveaxis(((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)).astype(np.float32), 0, eje)
    return a
def toma(f, x, y):
    x = np.clip(x, 0, f.shape[1] - 1.001); y = np.clip(y, 0, f.shape[0] - 1.001); i, j = y.astype(int), x.astype(int); u, v = (y - i)[..., None], (x - j)[..., None]
    return f[i, j] * (1 - u) * (1 - v) + f[i + 1, j] * u * (1 - v) + f[i, j + 1] * (1 - u) * v + f[i + 1, j + 1] * u * v
def alinea(ref, img, p, zona, fino=(24, 12, 6), afin=True):
    """Busca p = (a,b,tx, c,d,ty) tal que img(p·xy) ≈ ref(xy) dentro de la zona. Gauss-Newton con ganancia de luz."""
    x0, y0, x1, y1 = zona; e = None
    for s in fino:
        R, I = borra(ref.mean(-1, keepdims=True), s * 2 + 1), borra(img.mean(-1, keepdims=True), s * 1.2 + 1); paso = max(2, s // 3)
        yy, xx = np.mgrid[y0:y1:paso, x0:x1:paso].astype(np.float32); r = R[y0:y1:paso, x0:x1:paso, 0]; gy, gx = np.gradient(I[..., 0])
        for _ in range(40):
            u = p[0] * xx + p[1] * yy + p[2]; v = p[3] * xx + p[4] * yy + p[5]; m = toma(I, u, v)[..., 0]; g = np.polyfit(m.ravel(), r.ravel(), 1); d = r - (g[0] * m + g[1])
            ax, ay = toma(gx[..., None], u, v)[..., 0] * g[0], toma(gy[..., None], u, v)[..., 0] * g[0]
            J = np.stack([ax * xx, ax * yy, ax, ay * xx, ay * yy, ay], -1).reshape(-1, 6)
            if not afin: J = np.stack([J[:, 0] + J[:, 4], J[:, 2], J[:, 5]], -1)
            w = 1 / (1 + (d.ravel() / .15) ** 2); q = np.linalg.lstsq((J * w[:, None]).T @ J + np.eye(J.shape[1]) * 1e-6, (J * w[:, None]).T @ d.ravel(), rcond=None)[0]
            p = p + (q if afin else np.array([q[0], 0, q[1], 0, q[0], q[2]]))
            if abs(q).max() < 1e-4: break
        e = float(np.corrcoef(m.ravel(), r.ravel())[0, 1])
    return p, e
PAR = {'cara-frente': (.59010, 0, -8.7837, -.0004, .58860, 4.2689), 'cara-perfil': (.56070, .0077, 68.9678, -.0099, .55310, -2.7929), 'cara-atras': (.57570, -.0001, 73.8693, 0, .57250, 25.3927), 'boca-abierta': (.62100, .0001, -31.9277, -.0003, .59880, 18.1818), 'sonrisa-picara': (.56760, .0024, 5.9504, .0017, .55430, 19.0125)}   # resultado de la búsqueda de abajo
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'alto':   # mismas vistas, más altas (1536 x 1840): incluyen el cuello y la chamarra
    yy, xx = np.mgrid[0:1840, 0:1536].astype(np.float32)
    for n, p in PAR.items(): buf(np.clip(toma(lee(os.path.join(RAIZ, n + '.png')), p[0] * xx + p[1] * yy + p[2], p[3] * xx + p[4] * yy + p[5]), 0, 1)).write(os.path.join(RAIZ, 'trabajo', 'alta-%s.png' % n), oiio.UINT8)
    sys.exit()
if __name__ == '__main__':
    rec = lambda n: lee(os.path.join(RAIZ, 'para-hunyuan', n + '.png')); sal = os.path.join(RAIZ, 'trabajo'); yy, xx = np.mgrid[0:1536, 0:1536].astype(np.float32); al = {}
    def ini(k, X, Y, u, v): return np.array([k, 0, u - k * X, 0, k, v - k * Y])
    F = rec('cabeza-1-frente')
    for n, ref, p, zona in (('cara-frente', F, ini(.594, 749, 772, 431.5, 458), (320, 160, 1180, 1420)), ('cara-perfil', rec('cabeza-2-lado'), ini(.565, 567, 770, 393, 415), (170, 160, 1330, 1300)), ('cara-atras', rec('cabeza-3-atras'), ini(.574, 760, 150, 514, 112), (340, 170, 1190, 1420))):
        p, e = alinea(ref, lee(os.path.join(RAIZ, n + '.png')), p, zona); al[n] = toma(lee(os.path.join(RAIZ, n + '.png')), p[0] * xx + p[1] * yy + p[2], p[3] * xx + p[4] * yy + p[5]); print(n, np.round(p, 4), 'coincidencia', round(e, 4), flush=True)
    for n, k, v in (('boca-abierta', .62, 480), ('sonrisa-picara', .58, 448)):   # se alinean por la parte de arriba de la cara, que no cambia
        p, e = alinea(al['cara-frente'], lee(os.path.join(RAIZ, n + '.png')), ini(k, 749, 772, 432, v), (440, 440, 1060, 1000)); al[n] = toma(lee(os.path.join(RAIZ, n + '.png')), p[0] * xx + p[1] * yy + p[2], p[3] * xx + p[4] * yy + p[5]); print(n, np.round(p, 4), 'coincidencia', round(e, 4), flush=True)
    for n in al: buf(np.clip(al[n], 0, 1)).write(os.path.join(sal, 'alta-%s.png' % n), oiio.UINT8)
    q = lambda a: a[::3, ::3]
    buf(np.concatenate([np.concatenate([q(rec(r)) * .5 + q(al[n]) * .5 for r, n in (('cabeza-1-frente', 'cara-frente'), ('cabeza-2-lado', 'cara-perfil'), ('cabeza-3-atras', 'cara-atras'))], 1), np.concatenate([q(al[n]) for n in ('cara-frente', 'boca-abierta', 'sonrisa-picara')], 1)], 0)).write(os.path.join(sal, 'alineadas.png'), oiio.UINT8)
