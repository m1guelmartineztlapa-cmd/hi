# La piel a 4K: lee las tres imágenes grandes ya alineadas, les quita la luz, las encaja entre sí (flujo) y las une sobre la malla.
# Sale trabajo/piel.png: arriba→abajo = de la boca al cuello; mitad izquierda = lado izquierdo del personaje; mitad derecha = el otro.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
from cabeza import *
from alinear import borra, toma
YY, XX = np.mgrid[0:1840, 0:1536].astype(np.float32)
def elip(X, Y, cx, cy, rx, ry, g=0):
    a = math.radians(g); x, y = X - cx, Y - cy; return np.hypot((x * math.cos(a) + y * math.sin(a)) / rx, (-x * math.sin(a) + y * math.cos(a)) / ry)
def srgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def limite_morro(Y): return np.interp(Y, [900, 935, 1000, 1050, 1100, 1150, 1200, 1255, 1320, 1400], [296, 318, 366, 402, 436, 470, 486, 482, 446, 380])
def b1(a, s, r=4):
    """Desenfoque ancho hecho a menor tamaño: igual de suave y mucho más rápido."""
    q = a[:a.shape[0] // r * r, :a.shape[1] // r * r].reshape(a.shape[0] // r, r, a.shape[1] // r, r, -1).mean((1, 3)); q = borra(q, max(3, s / r) * 2.2)
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32); return toma(q, (x + .5) / r - .5, (y + .5) / r - .5)
def normales(G):
    n = np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0)); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
    return n if n[len(n) // 2, n.shape[1] // 2, 0] > 0 else -n
def agranda(G, h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return toma(G.astype(np.float32), x * (G.shape[1] - 1) / (w - 1), y * (G.shape[0] - 1) / (h - 1))
def tapa(a, m, r=8):
    """Rellena lo tapado (m=1) con el color de alrededor, sin dejar mancha."""
    v = (1 - m)[..., None]; s = a * v; out = None
    for e in (10, 24, 60, 140):
        n = b1(np.concatenate([s, v], -1), e); c = n[..., :3] / np.maximum(n[..., 3:], 1e-4); k = np.clip(n[..., 3:] * 6, 0, 1); out = c if out is None else out * ko + c * (1 - ko) if False else (out * np.clip(ka, 0, 1) + c * (1 - np.clip(ka, 0, 1))); ka = k if e == 10 else np.maximum(ka, k)
    b = b1(m[..., None], 6)[..., 0:1]; b = np.clip(b * 1.6, 0, 1); return a * (1 - b) + out * b
def sin_luz(a, pelo_ok):
    """Divide por la luz que cae sobre el pelo blanco: queda el color propio."""
    L = a.mean(-1); m = ((L > .60) & (a.max(-1) - a.min(-1) < .14) & pelo_ok).astype(np.float32); n = b1(np.stack([L * m, m], -1), 70, 8); g = b1(np.stack([L * m, m], -1), 200, 8)
    S = (n[..., 0] + g[..., 0] * .15 + .80 * .004) / (n[..., 1] + g[..., 1] * .15 + .004); return a / np.clip(S, .55, 1)[..., None] * .90
def vistas():
    npz = os.path.join(RAIZ, 'trabajo', 'vistas.npz')
    if os.path.exists(npz) and os.path.getmtime(npz) > os.path.getmtime(__file__) and not os.environ.get('REHAZ'): z = np.load(npz); return {k: z[k] for k in 'FLB'}
    s = os.path.join(RAIZ, 'trabajo'); F, Lz, B = (lee(os.path.join(s, 'alta-%s.png' % n))[..., :3] for n in ('cara-frente', 'cara-perfil', 'cara-atras')); V = {}
    dentro = lambda x0, x1, y0, y1: (XX > x0) & (XX < x1) & (YY > y0) & (YY < y1)
    ojoF = np.minimum(elip(XX, YY, 554, 762, 106, 92, -4), elip(XX, YY, 944, 762, 106, 92, 4)); pesF = np.minimum(elip(XX, YY, 462, 720, 78, 66, 20), elip(XX, YY, 1036, 720, 78, 66, -20))
    V['F'] = tapa(sin_luz(F, dentro(400, 1100, 520, 1180) & (ojoF > 1.25)), suave((1.08 - np.minimum(ojoF, pesF)) / .06))
    ojoL = elip(XX, YY, 620, 758, 106, 90, 8)
    V['L'] = tapa(sin_luz(Lz, dentro(330, 1140, 520, 1420) & (Lz[..., 2] - Lz[..., 0] < .08) & (ojoL > 1.25) & (elip(XX, YY, 920, 380, 130, 240) > 1)), suave((1.08 - ojoL) / .06))
    V['B'] = sin_luz(B, dentro(430, 1100, 520, 1330) & (abs(XX - 762) > 90)); np.savez(npz, **V); return V
def flujo(a, b, w, vueltas=(48, 24, 12)):
    """Desplazamiento suave que lleva b sobre a (Lucas-Kanade por niveles, en el plano desenrollado)."""
    h, k = a.shape; y, x = np.mgrid[0:h, 0:k].astype(np.float32); u = np.zeros((h, k, 2), np.float32)
    for s in vueltas:
        A_, B_ = (borra(q[..., None], s / 3 + 1)[..., 0] for q in (a, b)); gy, gx = np.gradient(B_)
        for _ in range(8):
            m = toma(np.stack([B_, gx, gy], -1), x + u[..., 0], y + u[..., 1]); d = A_ - m[..., 0]; X_, Y_ = m[..., 1], m[..., 2]
            t = borra(np.stack([X_ * X_, X_ * Y_, Y_ * Y_, X_ * d, Y_ * d], -1) * w[..., None], s); r = 2e-5; det = (t[..., 0] + r) * (t[..., 2] + r) - t[..., 1] ** 2
            p = np.stack([((t[..., 2] + r) * t[..., 3] - t[..., 1] * t[..., 4]) / det, ((t[..., 0] + r) * t[..., 4] - t[..., 1] * t[..., 3]) / det], -1); u = np.clip(u + np.clip(p, -3, 3), -26, 26)
    return borra(u, 24)
def pinta(H, W):
    G, q, jm = rejilla_cabeza(); G = alisa(G); V = vistas(); T('vistas'); h, w = 768, 384; sal = []; det = []
    def lee_todo(P, s, du=None):
        X = P[..., 0] * 1000; Xs = CY + P[..., 1] * 1000; Yp = 1536 - P[..., 2] * 1000
        return X, Xs, Yp
    p, n = agranda(G, h, w), agranda(normales(G), h, w); P, N = agranda(G, H, W), agranda(normales(G), H, W); yf, xf = np.mgrid[0:H, 0:W].astype(np.float32)
    for s in (1, -1):
        X, Xs, Yp = lee_todo(p, s); a, b = toma(V['F'], CX + s * X, Yp).mean(-1), toma(V['L'], Xs, Yp).mean(-1)
        val = np.clip(-n[..., 1] - .05, 0, 1) * np.clip(n[..., 0] - .10, 0, 1) * 6 * (np.linspace(0, len(A) - 1, h)[:, None] < 17) * (Yp < 1225); qh = np.linspace(0, len(A) - 1, h)[:, None]; val = np.maximum(val, .8 * suave((n[..., 2] - .15) / .2) * suave((qh - 12.6) / .5) * (1 - suave((qh - 16.4) / .8)) * suave((X - 30) / 25) * (Yp < 700)); u = flujo(a, b, np.clip(val, 0, 1)); T('flujo')
        c = toma(V['B'], 762 - s * X, Yp).mean(-1); val2 = np.clip(n[..., 1], 0, 1) * np.clip(n[..., 0] - .10, 0, 1) * 6 * (np.linspace(0, len(A) - 1, h)[:, None] > 16); u2 = flujo(c, b, np.clip(val2, 0, 1))
        U, U2 = toma(u, xf * w / W, yf * h / H) * (W / w), toma(u2, xf * w / W, yf * h / H) * (W / w)
        q2 = np.linspace(0, len(A) - 1, H)[:, None] * np.ones((1, W)); X, Xs, Yp = lee_todo(P, s)
        oreja = suave((1.12 - elip(Xs, Yp, 922, 385, 112, 222)) / .10)
        wf = np.clip(-N[..., 1] + .80 * np.clip(N[..., 2], 0, 1), 0, 1.2) ** 5 * (1 + 7 * suave((Yp - 1060) / 60) * (1 - suave((Yp - 1240) / 40)) * (q2 > 8)) * (1 - suave((q2 - 16.5) / 2)) + suave((40 - X) / 30) * (q2 < 15); wf = wf * (1 - suave((q2 - 12.3) / .8) * suave((Yp - 1080) / 40)); ws = np.clip(N[..., 0], 0, 1) ** 5 * (1 - oreja) + 1e-4; wb = 4 * np.clip(N[..., 1] - .32 + .60 * np.clip(N[..., 2], 0, 1), 0, 1) ** 5 * suave((q2 - 16.5) / 2)
        baja = suave((Yp - 1240) / 60) * suave((900 - Xs) / 60) * (q2 > 16); wf = wf + baja * 2 * np.clip(-N[..., 1], 0, 1) ** 8 * suave((Yp - 1300) / 90)     # garganta: la enseña la de frente, por debajo del morro
        alto_ = suave((N[..., 2] - .18) / .22) * (Yp < 760); qt = 14.1 + 2.1 * (1 - suave((X - 95) / 95)); pasa = suave((q2 - qt) / .6); wf = wf * (1 - alto_ * pasa) + 2.5 * alto_ * (1 - pasa) * suave((-N[..., 1] - .10) / .12); ws = ws * (1 - alto_ * (1 - pasa) * suave((-N[..., 1] - .10) / .12)) + 2.5 * alto_ * pasa * (1 - suave((q2 - 19.5) / 1.2)) * (1 - oreja); wb = wb * (1 - alto_ * (1 - suave((q2 - 18.5) / 1.5)) * (1 - oreja))
        t = wf + ws + wb; wf, ws, wb = wf / t, ws / t, wb / t; k1 = wf / (wf + ws + 1e-6); k2 = wb / (wb + ws + 1e-6)
        def en(dx, dy): return toma(P, xf + dx, yf + dy)
        # cada vista se corre un poco hacia la otra: las rayas se encuentran a mitad de camino
        pl = en(U[..., 0] * k1 + U2[..., 0] * k2, U[..., 1] * k1 + U2[..., 1] * k2); pf = en(-U[..., 0] * (1 - k1), -U[..., 1] * (1 - k1)); pb = en(-U2[..., 0] * (1 - k2), -U2[..., 1] * (1 - k2))
        Xl, Yl = CY + pl[..., 1] * 1000, 1536 - pl[..., 2] * 1000
        # cerca del borde de la mandíbula y de la coronilla la foto de perfil se ve de canto: ahí la raya sigue recta desde donde aún se ve bien
        Yj = np.interp(Xl, [320, 355, 395, 432, 465, 505, 550, 600, 645, 680, 804, 889, 946], [1320, 1322, 1313, 1290, 1260, 1232, 1214, 1202, 1196, 1190, 1152, 1092, 1042]); Yc = np.interp(Xl, [466, 500, 549, 619, 702, 789, 877, 965, 1040], [661, 588, 522, 477, 447, 430, 434, 480, 570]); kn = 1 - suave((N[..., 0] - .45) / .20); ab_ = (Xl > 470) & (Yp > 1040); kc = suave((q2 - 15.2) / .7)
        Yh = np.where(ab_, Yl + kn * (np.minimum(Yl, Yj - 16) - Yl), np.where((q2 > 13) & (Xl < 1000), np.maximum(Yl, Yc + 34), Yl)); Yn = np.where(ab_ & (Xl > 660) & (Xl < 960), Yl + kn * (np.maximum(Yl, Yj + 12) - Yl), Yh); Xn = np.where(ab_, np.maximum(Xl, 722), Xl)
        cl = toma(V['L'], Xl.astype(np.float32), Yh.astype(np.float32)); cl2 = toma(V['L'], Xn.astype(np.float32), Yn.astype(np.float32)); kc = (kc * ab_)[..., None]; cl = cl * (1 - kc) + cl2 * kc; cf = toma(V['F'], CX + s * pf[..., 0] * 1000, 1536 - pf[..., 2] * 1000); cb = toma(V['B'], 762 - s * pb[..., 0] * 1000, 1536 - pb[..., 2] * 1000)
        c = cf * wf[..., None] + cl * ws[..., None] + cb * wb[..., None]
        # lo que ninguna vista enseña (debajo de la mandíbula, garganta tapada): pelo blanco
        nada = suave((np.clip(-N[..., 2], 0, 1) - .55) / .30) * suave((165 - X) / 95) * (q2 > 8) + (Yp > 1000) * suave((q2 - 13) / 1.5) * suave((150 - X) / 40) * suave((1470 - Yp) / 170) * suave((880 - Xs) / 60); c = c * (1 - np.clip(nada, 0, 1))[..., None] + srgb('#e2ddd7') * np.clip(nada, 0, 1)[..., None]
        sal.append(np.clip(c, 0, 1)); T('mitad')
    return np.concatenate(sal, 1)
def material_piel(img):
    m = bpy.data.materials.new('Piel'); m.use_nodes = True; n = m.node_tree.nodes; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); b = n['Principled BSDF']; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75; b.inputs['Specular IOR Level'].default_value = .2; return m
def pon_uv(o, uvv):
    uv = o.data.uv_layers.new(name='UV'); li = np.zeros(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', uvv[li].astype(np.float32).ravel())
if __name__ == '__main__':
    import warnings; warnings.filterwarnings('ignore')
    H = int(os.environ.get('TEX', 4096)); r = os.path.join(RAIZ, 'trabajo', 'piel.png'); escribe(r, pinta(H, H // 2)); T('pintada')
    limpia(); G, q, jm = rejilla_cabeza(); G = alisa(G); mt = material_piel(r); nf, nc = G.shape[:2]; ii, jj = np.mgrid[0:nf, 0:nc]
    for s, u0 in ((1, 0), (-1, .5)):
        o = malla('C', (G * [s, 1, 1]).reshape(-1, 3), rejilla(nf, nc), mt); pon_uv(o, np.stack([u0 + jj / (nc - 1) * .5, 1 - ii / (nf - 1)], -1).reshape(-1, 2))
        if s < 0: o.data.flip_normals()
    luz((-2, -5, 3.5), (0, 0, 0.8), 4, 160); luz((3, -3, 2.5), (0, 0, 0.8), 4, 130); luz((0, 4, 3), (0, 0, 0.8), 3, 160); mundo('#ffffff', 0.6); ajustes(640, 8, transparente=True)
    p = []; sl = os.path.join(RAIZ, 'trabajo')
    for v, r in (('frente', 'cara-frente'), ('lado', 'cara-perfil'), ('atras', 'cara-atras')): camara_orto(v); f = os.path.join(sl, 'piel-%s.png' % v); foto(f); p.append((os.path.join(sl, 'alta-%s.png' % r), f))
    camara_orto(35); f = os.path.join(sl, 'piel-34.png'); foto(f); p.append((os.path.join(RAIZ, 'para-hunyuan', 'guino.png'), f)); compara(p, os.path.join(sl, 'comparar-piel.png'), 640); T('fin')
