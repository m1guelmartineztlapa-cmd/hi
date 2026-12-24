# Arma la cabeza completa de Zuri con una expresión y la fotografía. Uso: b.sh armar.py -- <expresión> <vistas separadas por coma>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zuri import *
CALMA = dict(com=(.004, .010, 0), ceja=(.12, 0), oreja=(0, 0))
EXP = {
 'reposo': dict(),
 'media': dict(com=(.004, .010, 0), comD=(.008, .020, .002), ceja=(0, .15), parp=(.06, .10)),
 'picara': dict(com=(-.002, .002, 0), comD=(.018, .046, .012), pom=.35, ceja=(-.15, .85), parp=(.12, .02), bajo=(.10, .05)),
 'poco': dict(mand=4.5, sube=.010), 'abierta': dict(mand=11, sube=.030, com=(.004, .010, 0)), 'o': dict(mand=7, sube=.012, redondo=1.0, com=(-.03, -.004, -.01)),
 'e': dict(mand=5.5, sube=.022, com=(.018, .014, .010)), 'sonrisa': dict(mand=2.6, sube=.022, com=(.020, .046, .016), pom=.6, bajo=(.18, .18)),
 'risa': dict(mand=13, sube=.040, com=(.022, .050, .018), pom=1, bajo=(.28, .28), feliz=(.6, .6)), 'duda': dict(com=(-.012, -.016, 0), comD=(.004, .004, 0), ceja=(.7, -.4), parp=(.02, .22)),
 'guino': dict(mand=5.2, sube=.010, asim=.80, vira=(4, 34), com=(.026, .056, .020), comD=(.004, .012, .003), pom=1.0, parp=(1, .04), bajo=(1, .06), feliz=(.85, 0), ceja=(-.20, .35)), 'cerrados': dict(parp=(1, 1), bajo=(1, 1)),
}
def cabeza_malla(s, po, M):
    nf, nc = s.nf, s.nc; wA, f_lab = s.pesos(); wB = np.where(s.hh == s.jm, f_lab * np.where(s.qi <= 8, 1 - .5 * suave((s.qi - 4.5) / 3.5), .5), wA); wUp = np.where(s.hh == s.jm, f_lab * np.where(s.qi <= 8, .5 * suave((s.qi - 4.5) / 3.5), .5), wA)
    sup = (s.hh <= s.jm).astype(float); R = s.R.copy(); N = s.normales(); kp = suave((np.arange(nf) - 2) / 8)[:, None, None]; N = nz(N * kp + np.array([0, -1., 0]) * (1 - kp)); ro = np.exp(-((s.hh - s.jm) / 1.6) ** 2) * (s.qi < 8.6); R = R - N * (.0075 * ro)[..., None]              # el labio se redondea hacia dentro
    tin = np.zeros(s.R.shape[:2])
    for sg in (1, -1):                                                       # orificios de la nariz: hundidos y con borde
        c = s.nariz * [sg, 1, 1]; d = (R - c); u_ = (sg * d[..., 0] - d[..., 2] * .42 - .004) / (.029 + .10 * np.clip(d[..., 2] + .01, 0, .05)); g = np.exp(-(u_ ** 2 + (d[..., 2] / .049) ** 2 + (d[..., 1] / .06) ** 2)); R = R - N * (.034 * g)[..., None]; tin = np.maximum(tin, suave((g - .24) / .28) * .97)
    su, sl = sup.copy(), sup.copy(); sl[s.hh == s.jm] = 0; A_ = s.deforma(R, wUp, su, po); B_ = s.deforma(R, wB, sl, po); V = np.zeros((s.nv, 3)); V[s.U.ravel()] = A_.reshape(-1, 3); V[s.Lw.ravel()] = np.where((s.hh > s.jm).ravel()[:, None] | (s.Lw != s.U).ravel()[:, None], B_.reshape(-1, 3), A_.reshape(-1, 3))
    V[s.U[0, 0]] = s.deforma(R[:1, :1], np.array([[0.]]), np.array([[1.]]), po)[0, 0]; V[s.Lw[0, 0]] = s.deforma(R[:1, :1], np.array([[1.]]), np.array([[0.]]), po)[0, 0]
    cen = np.array([V[f].mean(0) if False else s.R.reshape(-1, 3)[0] for f in ()]); F, uv = [], []                                                                                                        # caras fuera del hueco de los ojos
    Rf = s.R; d = np.where(Rf[..., :1] >= 0, Rf - C0, Rf * [-1, 1, 1] - C0); az = np.degrees(np.arctan2(d[..., 0], -d[..., 1])); el = np.degrees(np.arctan2(d[..., 2], np.hypot(d[..., 0], d[..., 1]))); az0, e0 = 44.5, -1.; an = np.arctan2(el - e0, az - az0); ra = np.hypot(az - az0, el - e0); fa, fr = np.arctan2(s.fin[:, 1] - e0, s.fin[:, 0] - az0), np.hypot(s.fin[:, 0] - az0, s.fin[:, 1] - e0); od = np.argsort(fa); lim = np.interp(an, np.concatenate([fa[od] - 2 * np.pi, fa[od], fa[od] + 2 * np.pi]), np.tile(fr[od], 3)); lejos = (np.linalg.norm(d, axis=-1) > .19) * 9.
    s.hueco = ra / lim + lejos; hueco = s.hueco < .90
    hu = np.where((s.hueco < 1.0), 1 - suave((s.hueco - .86) / .12), 0.) * (np.linalg.norm(d, axis=-1) < .19); sg_ = np.where(Rf[..., :1] >= 0, 1, -1); cen_ = C0 * np.concatenate([sg_, np.ones_like(sg_), np.ones_like(sg_)], -1)
    for Q_ in (s.U, s.Lw): v_ = V[Q_]; dd = v_ - cen_; n_ = np.linalg.norm(dd, axis=-1, keepdims=True); V[Q_.ravel()] = np.where(hu[..., None] > 0, cen_ + dd / n_ * (n_ * (1 - hu[..., None]) + np.minimum(n_, .108) * hu[..., None]), v_).reshape(-1, 3)
    for k, f in enumerate(s.F):
        i, j = divmod(k, nc); q = (j + 1) % nc
        if hueco[i, j] and hueco[i, q] and hueco[i + 1, j] and hueco[i + 1, q]: continue
        F.append(f); uv.append(s.uv[k])
    o = malla('Cabeza', V, F, M['piel']); u = o.data.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.array([c for t in uv for c in t], np.float32).ravel()); t = o.data.attributes.new('tinta', 'FLOAT', 'POINT'); tv = np.zeros(s.nv, np.float32); tv[s.U.ravel()] = tin.ravel(); tv[s.Lw.ravel()] = tin.ravel(); t.data.foreach_set('value', tv); s.V = V
    # labios hacia dentro y paladar
    n = len(s.eU); k = np.abs(np.linspace(-1, 1, n)); sg = np.linspace(1, -1, n); be = np.radians(82 * k ** .8); din = np.stack([-np.sign(sg) * np.sin(be), np.cos(be), 0 * k], -1); ap = 1 - .8 * k ** 5
    for nom, ix, ver in (('LabioA', s.eU, 1), ('LabioB', s.eL, -1)):
        E = V[ix]; an = [E]
        for dd, dz in ((.007, .0015), (.018, .006), (.034, .016), (.060, .030)): an.append(E + din * (dd * ap)[:, None] + np.array([0, 0, ver]) * (dz * ap)[:, None])
        f = np.array([0, P2((520, 0))[0], P2((0, 1150))[1]]); f = s.deforma(f[None, None], np.array([[.5]]), np.array([[0.]]), dict(po))[0, 0]; an += [an[-1] * .5 + f * .5 + [0, 0, ver * .012], np.repeat(f[None], n, 0)]
        W = np.concatenate(an, 0); col = np.concatenate([np.repeat(np.array([a_lineal(srgb_(c))]), n, 0) for c in ('#4a3a35', '#4c3632', '#5c3b38', '#6b3f3e', '#5a2c2e', '#2c1214', '#120607')], 0); o2 = malla(nom, W, rejilla(len(an), n), M['dentro']); c = o2.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype(np.float32).ravel())
    if po['mand'] > 1: dientes(s, po, M, din, k)
    return o
def srgb_(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def bloque(c, tx, ty, tz, ej, m, nom='Diente'):
    """Diente: caja redondeada orientada por la arcada."""
    a = np.linspace(-1, 1, 9); u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 20, endpoint=False), np.linspace(-np.pi / 2, np.pi / 2, 12)); f = lambda x: np.sign(x) * np.abs(x) ** .38
    X = f(np.cos(v)) * f(np.cos(u)) * tx; Y = f(np.cos(v)) * f(np.sin(u)) * ty; Z = f(np.sin(v)) * tz; P = c + X[..., None] * ej[0] + Y[..., None] * ej[1] + Z[..., None] * ej[2]; return malla(nom, P.reshape(-1, 3), rejilla(12, 20, True), m)
def estrecha(P, po):
    """En la «o» los labios se juntan: lo de dentro se junta un poco más, para que no asome por fuera."""
    if not po['redondo']: return P
    P = P.copy(); P[..., 0] *= 1 - .50 * po['redondo']; P[..., 1] += .012 * po['redondo']; return P
def dientes(s, po, M, din, k):
    """Dos hileras continuas con surcos suaves entre diente y diente, más encía; la de abajo y la lengua se mueven con la mandíbula."""
    base = s.R[:, s.jm]; der = s.R[:, s.nc - s.jm]; L = np.concatenate([base[IE:0:-1], base[:1], der[1:IE + 1]], 0); D = din; mj = dict(REPOSO, mand=po['mand'], asim=po['asim']); sg_ = 1 - po['asim'] * suave((.07 - L[:, 0]) / .20)
    for ver, n, alto, hun, w in ((1, 12, .041, .045, 0.), (-1, 14, .034, .054, 1.)):
        A_ = L + D * hun; A_[:, 2] = L[len(L) // 2, 2] * .45 + A_[:, 2] * .55 + (.0155 if ver > 0 else -.001); g = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A_, axis=0), axis=1))]); x = np.linspace(.09 if ver > 0 else .165, .91 if ver > 0 else .835, n * 14 + 1) * g[-1]; ej = lambda x: np.stack([np.interp(x, g, A_[:, i]) for i in range(3)], -1); c = ej(x); tg = nz((ej(x + .004) - ej(x - .004)) * [1, 1, 0]); no = nz(np.cross([0, 0, 1.], tg)); no = no * np.where((no * [0, -1, 0]).sum(-1, keepdims=True).mean() > 0, 1, -1)
        fase = np.linspace(0, n, len(x)); surco = np.exp(-(np.minimum(fase % 1, 1 - fase % 1) / .085) ** 2); punta = np.abs(np.linspace(-1, 1, len(x))); al = alto * (1 - (.30 if ver > 0 else .52) * punta ** (2 if ver > 0 else 2.6)); seccion = [(-.004, .50), (.001, .42), (.0035, .22), (.0045, 0), (.0040, -.22), (.0022, -.40), (-.0010, -.485), (-.0045, -.50), (-.0085, -.44), (-.0100, -.10), (-.0100, .45)]
        V, C = [], []; blanco, gris = a_lineal(srgb_('#dcd4c7')), a_lineal(srgb_('#8f7f73'))
        for ou, zr in seccion:
            borde = suave((-zr - .25) / .25); V.append(c + no * (ou - .0024 * surco * (ou > -.006))[:, None] + np.array([0, 0, ver * 1.0]) * (al * zr + .0042 * surco * borde)[:, None]); som = np.clip(.34 * surco + .72 * suave((zr + .05) / .45) + (ou < -.006) * .6, 0, .95)[:, None]; C.append(blanco * (1 - som) + gris * som)
        V = np.array(V); en = c + no * -.002 + np.array([0, 0, ver * 1.0]) * (al * .5 + .002)[:, None]; sube = np.array([0, 0, 1.0]) * (po['sube'] * .30 * np.interp(x, g, sg_))[:, None]
        if w: V = s.deforma(V, np.ones(V.shape[:2]), np.zeros(V.shape[:2]), mj); en = s.deforma(en[None], np.ones((1, len(en))), np.zeros((1, len(en))), mj)[0]
        else: V, en = V + sube[None], en + sube
        V, en = estrecha(V, po), estrecha(en, po)
        o = malla('Dientes', V.reshape(-1, 3), rejilla(len(seccion), len(x)), M['diente']); q = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); C = np.array(C).reshape(-1, 3); q.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel()); tubito(en[2:-2], .012 if ver > 0 else .009, M['encia'])
    u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 48, endpoint=False), np.linspace(-np.pi / 2, np.pi / 2, 24)); c0 = np.array([0, *P2((330, 1262))]); X = np.cos(v) * np.cos(u); Y = np.cos(v) * np.sin(u); Z = np.sin(v); T_ = np.stack([X * .072 * (1 - .15 * Y), Y * .115, Z * .020 - .010 * np.exp(-(X / .16) ** 2) * (Z > 0)], -1) + c0 + [0, .02, .018]; T_ = s.deforma(T_, np.ones(T_.shape[:2]), np.zeros(T_.shape[:2]), dict(mj, mand=po['mand'] * .93)); T_ = estrecha(T_, po); malla('Lengua', T_.reshape(-1, 3), rejilla(24, 48, True), M['lengua'])
def tubito(P, r, m):
    t = nz(np.gradient(P, axis=0)); a = nz(np.cross(t, [0, 0, 1.])); b = np.cross(a, t); u = np.linspace(0, 2 * np.pi, 12, endpoint=False); V = P[:, None] + (a[:, None] * np.cos(u)[None, :, None] + b[:, None] * np.sin(u)[None, :, None] * .8) * r; return malla('Encia', V.reshape(-1, 3), rejilla(len(P), 12, True), m)
def ojo(s, lado, po, M):
    u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 64, endpoint=False), np.linspace(0, np.pi, 40)); P = np.stack([np.sin(v) * np.cos(u), -np.cos(v), np.sin(v) * np.sin(u)], -1) * RO; o = malla('Globo', P.reshape(-1, 3), [f[::-1] for f in rejilla(40, 64, True)], M['ojo']); o.location = BVEC(C0 * [lado, 1, 1]); m = po['mira']; o.rotation_euler = (math.radians(m[1] - 1.5), 0, math.radians(lado * 10 + m[0])); return o
# ---------- orejas ----------
def difumina(a, ri, rj):
    """Promedio suave de una rejilla de colores (quita manchas sin perder el degradado)."""
    for eje, r_ in ((0, ri), (1, rj)):
        k = np.hanning(2 * r_ + 3)[1:-1]; k /= k.sum(); p = [(0, 0)] * 3; p[eje] = (r_, r_); b = np.pad(a, p, 'edge'); a = np.apply_along_axis(lambda c: np.convolve(c, k, 'valid'), eje, b)
    return a
def oreja(s, lado, po, M, F, Lz, B):
    """Oreja en copa, calcada de tus vistas de frente y de perfil: anillos de abajo arriba, cerrados en la base y abiertos desde la mitad.
    Cada anillo: centro, medio ancho de la abertura, fondo de la copa, bulto de delante y apertura en grados."""
    AN = [((.180, .000, .950), (.045, .050, 0), (-.090, .000, -.050), (.020, .000, -.015), 180), ((.224, -.003, 1.006), (.034, .054, 0), (-.110, .004, -.055), (.024, -.004, -.006), 180), ((.246, -.004, 1.038), (.032, .060, 0), (-.130, .004, -.052), (.026, -.006, -.006), 180),
          ((.262, -.002, 1.057), (.036, .063, 0), (-.140, .004, -.048), (.012, -.004, -.002), 122), ((.286, .002, 1.080), (.052, .077, 0), (-.150, .006, -.042), (.004, -.002, 0), 98),
          ((.330, .008, 1.150), (.0815, .0995, 0), (-.138, .030, -.020), (.004, -.004, 0), 92),
          ((.346, .0175, 1.260), (.094, .101, 0), (-.066, .046, 0), (.006, -.006, 0), 91), ((.366, .022, 1.335), (.066, .081, 0), (-.054, .036, 0), (.010, -.010, 0), 90),
          ((.375, .027, 1.372), (.042, .058, 0), (-.040, .028, 0), (.006, -.006, 0), 90), ((.383, .033, 1.391), (.022, .033, 0), (-.022, .017, 0), (.004, -.004, 0), 90), ((.388, .038, 1.399), (.002, .003, 0), (-.002, .002, 0), (0, 0, 0), 90)]
    nt, nv = 200, 121; esc = nt / 110; k = np.linspace(0, 1, nt); k = (1 - (1 - k) ** 1.5) * (len(AN) - 1); idx = np.arange(len(AN), dtype=float); col_ = lambda c: spl(idx, np.array([a[c] for a in AN], float), k); ce, hw, bk, fr = (col_(c) for c in range(4)); ab = np.interp(k, idx, [a[4] for a in AN]); ab = np.convolve(np.pad(ab, 3, 'edge'), np.ones(7) / 7, 'valid')
    v = np.linspace(-1, 1, nv)[None]; an = np.radians(v * ab[:, None]); sn, cs = np.sin(an), np.cos(an); P = ce[:, None] + sn[..., None] * hw[:, None] + np.where(cs[..., None] > 0, cs[..., None] * bk[:, None], -cs[..., None] * fr[:, None])
    Nn = nz(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); Nn *= np.sign((Nn[nt // 2, nv // 2] * -bk[nt // 2]).sum()); gr = .011 * np.sin(np.clip(1.0 - np.abs(v), 0, 1) * np.pi / 2) ** .5 * (1 - .45 * k / k[-1])[:, None]; Q = P + Nn * gr[..., None]     # P = cara de fuera, Q = cara de dentro
    mz = lambda a, b, w: a * (1 - w[..., None]) + b * w[..., None]; uno = np.ones((nt, nv, 3)); L1 = lambda r, w: suave((np.abs(v) - w) / r) * np.ones((nt, 1)); Z = P[..., 2]; ladoext = (v > 0)
    # dentro: el color se lee en tu imagen de frente, en el mismo punto de la abertura
    xs = np.clip(Q[..., 0], (ce[:, 0] - np.maximum(hw[:, 0] - .030, .001))[:, None], (ce[:, 0] + np.maximum(hw[:, 0] - .014, .002))[:, None]); zs = np.clip(Q[..., 2], 1.064, 1.372); ci = toma(F, (CX + lado * xs * 1000).astype(np.float32), (1536 - zs * 1000).astype(np.float32)); cl = toma(Lz, (CY + np.clip(Q[..., 1], (ce[:, 1] - .80 * hw[:, 1])[:, None], (ce[:, 1] + .82 * hw[:, 1])[:, None]) * 1000).astype(np.float32), (1536 - zs * 1000).astype(np.float32))
    hond = suave(((ce[:, 0] - .72 * hw[:, 0])[:, None] - Q[..., 0]) / (.28 * hw[:, 0] + .004)[:, None]); ci = mz(ci, cl, hond); ci = np.clip((ci * .62 + ci.mean(-1, keepdims=True) * .38) * 1.20, 0, 1); ci = difumina(ci, 13, 9); ci = mz(ci, srgb_('#5a4840') * uno, .7 * suave((1.052 - Q[..., 2]) / .03))
    # fuera: blanco con la punta oscura, como en tu imagen de espalda
    co = mz(srgb_('#dcd6cf') * uno, srgb_('#2a2422'), suave((Z - 1.250 - .030 * v + .006 * np.sin(v * 23)) / .022))
    filo_in = suave((Z - 1.232) / .012) * (1 - ladoext) * L1(.05, .90); filo_ex = suave((Z - 1.112) / .02) * ladoext * L1(.03, .945); crema = suave((Z - 1.366) / .012) * suave((P[..., 0] - .368) / .012)
    ci = mz(ci, srgb_('#2a2422') * uno, np.clip(filo_in + filo_ex, 0, 1) * .95); co = mz(co, srgb_('#2a2422') * uno, filo_ex * .95); ci, co = (mz(c, srgb_('#d9d1c8') * uno, crema * .92) for c in (ci, co))
    W = np.concatenate([Q, P[:, ::-1]], 1); C = np.concatenate([ci, co[:, ::-1]], 1); Nw = np.concatenate([Nn, -Nn[:, ::-1]], 1) * [lado, 1, 1]
    giro = po['oreja'][0 if lado > 0 else 1]                                 # la oreja gira sobre su base
    if giro: c0 = ce[0]; a = math.radians(giro); w_ = suave((k / k[-1] - .10) / .25)[:, None, None]; d = W - c0; W = W * (1 - w_) + w_ * (c0 + np.stack([d[..., 0] * math.cos(a) + d[..., 2] * math.sin(a), d[..., 1], -d[..., 0] * math.sin(a) + d[..., 2] * math.cos(a)], -1))
    vira = po['vira'][0 if lado > 0 else 1]                                  # y puede girarse hacia quien la mira
    if vira: c0 = ce[1]; a = math.radians(-vira); w_ = suave((k / k[-1] - .06) / .30)[:, None, None]; d = W - c0; W = W * (1 - w_) + w_ * (c0 + np.stack([d[..., 0] * math.cos(a) - d[..., 1] * math.sin(a), d[..., 0] * math.sin(a) + d[..., 1] * math.cos(a), d[..., 2]], -1))
    W = W * [lado, 1, 1]; fb = P[:84, ::6] * [lado, 1, 1]; dist = np.array([[s.bvh.find_nearest(BVEC(p))[3] for p in fila] for fila in fb]); s.base_oreja = getattr(s, 'base_oreja', {}); to = fb[(dist < .010) & (fb[..., 1] < .05)]; s.media_oreja = getattr(s, 'media_oreja', {}); s.media_oreja[lado] = fb[dist < .010].mean(0); s.base_oreja[lado] = (to[to[:, 0].argmin()] + to[to[:, 0].argmax()]) / 2   # punto medio de la unión que se ve de frente, igual que se marcó en tu imagen
    f = rejilla(nt, 2 * nv, True); f = f if lado > 0 else [q[::-1] for q in f]; o = malla('Oreja', W.reshape(-1, 3), f, M['oreja']); c = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([a_lineal(np.clip(C, 0, 1)), np.ones(C.shape[:2] + (1,))], -1).astype(np.float32).ravel())
    # pelo corto por fuera y por dentro, y penachos claros que nacen del borde de dentro y caen hacia el hueco
    def pelo(n, i, j, L, dirige, rad, luz_, ruido=.10):
        G_ = lambda A_: toma(A_.astype(np.float32), j.astype(np.float32), i.astype(np.float32)); p = G_(W); up = nz(toma(W.astype(np.float32), j.astype(np.float32), np.minimum(i + 1.5, nt - 1).astype(np.float32)) - p); no = nz(G_(Nw)); d = nz(dirige(up, no) + RNG.normal(0, ruido, (n, 3))); tt = np.linspace(0, 1, 5); Pp = p[:, None] + d[:, None] * (L[:, None] * tt)[..., None] + up[:, None] * (L[:, None] * .35 * tt ** 2)[..., None]
        cc = a_lineal(np.clip(luz_(G_(C)) * RNG.uniform(.93, 1.09, (n, 1)), 0, 1)); pelos('PelusaOreja', (Pp, rad * (1 - tt * .85)[None] * np.ones((n, 1))), M['pelo'], np.repeat(cc[:, None], 5, 1))
    n = 9000; pelo(n, RNG.uniform(4 * esc, nt - 3, n), RNG.uniform(nv, 2 * nv - 1.01, n), .011 * RNG.uniform(.6, 1.2, n), lambda u, q: u + q * .28, .0008, lambda c: c)
    n = 15000; pelo(n, RNG.uniform(18 * esc, nt - 6, n), RNG.uniform(1, nv - 1.01, n), .015 * RNG.uniform(.6, 1.3, n), lambda u, q: u * .8 + q * .40, .0007, lambda c: c * RNG.uniform(.84, 1.24, (len(c), 1)))
    hacia = nz(hw[nt // 2]) * [lado, 1, 1]; n = 2000; i = RNG.triangular(24, 46, 84, n) * esc; pelo(n, i, RNG.uniform(.03, .15, n) * nv, .046 * RNG.uniform(.4, 1.15, n), lambda u, q: hacia * .85 + u * .55 + q * .10, .0008, lambda c: srgb_('#d6d0ca') * np.ones_like(c), .16)
    n = 1200; i = RNG.triangular(22, 40, 84, n) * esc; pelo(n, i, RNG.uniform(.80, .93, n) * nv, .026 * RNG.uniform(.5, 1.1, n), lambda u, q: -hacia * .55 + u * .75 + q * .15, .0008, lambda c: srgb_('#c6bfb9') * np.ones_like(c) * .97, .14); return o
# ---------- crin ----------
def crin(s, po, M, Lz, cuantos=26000):
    """Cresta desde la frente hasta la nuca, por mechones que terminan en punta y dejan aire entre ellos.
    x: 0 en la frente, 1 en la nuca. h: -1 a 1, de un costado al otro. De frente se ven tres capas (copete negro, franja blanca más ancha, franja negra aún más ancha);
    por detrás el centro es negro y el blanco solo asoma a los costados, como en tus vistas."""
    T_ = np.array([P2(a[0]) for a in A]); q = np.linspace(13.35, 25.4, 60); b = spl(np.arange(len(A)), T_, q); pun = np.array([(372, 306), (398, 258), (446, 206), (508, 160), (590, 130), (690, 116), (800, 114), (920, 128), (1040, 178), (1130, 262), (1215, 352), (1288, 470), (1338, 596), (1362, 730), (1366, 850), (1352, 960), (1330, 1070), (1300, 1180), (1268, 1290)]); ti = spl(np.linspace(13.35, 25.4, len(pun)), np.array([P2(p) for p in pun]), q)
    G01 = np.linspace(0, 1, 60); f = lambda A_, x: np.stack([np.interp(x, G01, A_[:, i]) for i in range(2)], -1); rm = np.random.default_rng(9)
    # ancho en la raíz y en la punta, y cuánto baja el costado
    px = [0, .04, .10, .150, .19, .25, .30, .36, .50, .70, 1]; an = lambda x: np.interp(x, px, [.008, .028, .050, .054, .082, .094, .114, .104, .072, .050, .032]); punt = lambda x: np.interp(x, px, [.040, .068, .104, .104, .138, .148, .186, .166, .116, .086, .060])
    corto = lambda x, h: 1 - np.interp(x, [0, .10, .16, .20, .27, .32, .40, .55, 1], [.02, .00, .04, .36, .42, .52, .24, .12, .10]) * np.abs(h) ** 2.0 - np.interp(x, [0, .05, .09, .15, .19, .27, .32, .38], [.04, .24, .40, .46, .16, .14, .05, 0]) * np.exp(-(h / .46) ** 2)
    # el cuero cabelludo baja hacia los costados: se busca la raíz sobre la piel
    xg, hg = np.linspace(0, 1, 44), np.linspace(-1, 1, 13); baja = np.zeros((44, 13))
    for a, x_ in enumerate(xg):
        r0 = f(b, x_); d = f(ti, x_) - r0; d = d / np.linalg.norm(d)
        for c, h_ in enumerate(hg):
            k_ = s.bvh.ray_cast(BVEC([h_ * float(an(x_)), *(r0 + d * .12)]), BVEC([0, *(-d)]), .30); baja[a, c] = max(0, k_[3] - .12) if k_[0] is not None else (baja[a, c - 1] if c else 0)
    baja = np.minimum(np.maximum(baja, baja[:, ::-1]), .07); lee_b = lambda x, h: (lambda u, v: (lambda i_, j_: (baja[i_, j_] * (1 - u + i_) + baja[i_ + 1, j_] * (u - i_)) * (1 - v + j_) + (baja[i_, j_ + 1] * (1 - u + i_) + baja[i_ + 1, j_ + 1] * (u - i_)) * (v - j_))(np.minimum(u.astype(int), 42), np.minimum(v.astype(int), 11)))(np.clip(x, 0, 1) * 43, (np.clip(h, -1, 1) + 1) * 6)
    # mechones
    nm = 620; mx = np.clip((np.arange(nm) + rm.uniform(-.5, .5, nm)) / nm, 0, 1) ** .92; mh = rm.uniform(-1, 1, nm); ex_ = np.interp(mx, [.18, .20, .33, .36], [.82, .42, .42, .82]); mh = np.sign(mh) * np.abs(mh) ** ex_; ml = (.985 + rm.normal(0, .075, nm)).clip(.80, 1.08); mw = rm.normal(0, 1, (nm, 5)).clip(-1.8, 1.8); peso = rm.uniform(.55, 1.45, nm) * np.interp(mx, [.17, .20, .32, .36], [1, 1.5, 1.5, 1])
    n = cuantos; q_ = rm.choice(nm, n, p=peso / peso.sum()); rx_, rh_ = RNG.normal(0, 1, (2, n)); x = np.clip(mx[q_] + rx_ * .008, 0, 1); h = np.clip(mh[q_] + rh_ * .15, -1.06, 1.06); fuera = np.clip((rx_ ** 2 + rh_ ** 2) / 4, 0, 1); suelto = RNG.uniform(0, 1, n) < .13; k = 12; t = np.linspace(0, 1, k); e = t ** 1.2
    # color: bandas de tu perfil; la oreja tapa un tramo y ahí sigue el ritmo de las bandas
    gx = np.linspace(0, 1, 400); gb, gp = f(b, gx), f(ti, gx); m = np.stack([toma(Lz, (CY + (gb[:, 0] + (gp - gb)[:, 0] * u) * 1000).astype(np.float32), (1536 - (gb[:, 1] + (gp - gb)[:, 1] * u) * 1000).astype(np.float32)).mean(-1) for u in (.25, .4, .55, .7)], 1); m = np.median(m, 1); xo, yo = CY + (gb[:, 0] + (gp - gb)[:, 0] * .5) * 1000, 1536 - (gb[:, 1] + (gp - gb)[:, 1] * .5) * 1000; ta = np.hypot((xo - 935) / 112, (yo - 330) / 215) < 1; m = np.where(ta, .5 + .3 * np.sin(np.cumsum(ta) / max(ta.sum(), 1) * 2 * np.pi * 1.0 + 3.3), m); ban = suave((m - .42) / .12) * (gx > .19)
    claro = np.interp(np.where(suelto, x, mx[q_] + (x - mx[q_]) * .25), gx, ban) > .5; bl_l = (x > .112) & (x < .150) & (np.abs(h) > .62)                      # mechón claro corto del costado, el que se ve de perfil
    cen = np.abs(h) + RNG.normal(0, .05, n) < np.interp(x, [0, .19, .27, .31, .40, .70, 1], [0, 0, .10, .62, .60, .56, .50]); hondo = cen & claro
    # forma
    b_ = f(b, x); L = f(ti, x) - b_; Ln = np.linalg.norm(L, axis=-1, keepdims=True); mb, mL = f(b, mx), f(ti, mx) - f(b, mx)
    lar = (1.03 - .20 * fuera - .22 * RNG.uniform(0, 1, n) ** 2.0) * np.where(suelto, RNG.uniform(.75, 1.05, n), 1); junta = np.where(suelto, .30, .74)[:, None]
    tip = (mb + mL * (ml * corto(mx, mh))[:, None])[q_] + mw[q_, 1:3] * .012; propio = b_ + L * corto(x, h)[:, None]; tip = tip * junta + propio * (1 - junta); b0 = b_ - L / Ln * (lee_b(x, h)[:, None] + .010); D = (tip - b0) * lar[:, None]
    tix = ((punt(mx) * mh + mw[:, 0] * .010)[q_] * junta[:, 0] + punt(x) * h * (1 - junta[:, 0])); rx = h * an(x); tix = rx + (tix - rx) * lar; perp = np.stack([-D[:, 1], D[:, 0]], -1); P = np.zeros((n, k, 3)); onda = np.sin(t * np.pi * .95)[None]
    P[..., 0] = rx[:, None] * (1 - e) + tix[:, None] * e + (mw[q_, 3] * .008 - np.sign(h) * np.abs(h) * np.interp(x, [0, .15, .3, .5], [.012, .016, .022, .006]) + RNG.normal(0, np.where(suelto, .009, .0025), n))[:, None] * onda
    cu = (np.interp(x, [0, .10, .3, 1], [-.14, -.06, .02, .05]) + mw[q_, 4] * np.interp(x, [0, .15, .3], [.070, .055, .040]) + RNG.normal(0, np.where(suelto, .055, .015), n))[:, None] * onda; P[..., 1:] = b0[:, None] + D[:, None] * t[None, :, None] + perp[:, None] * cu[..., None]
    R_ = .00070 * (1 - .90 * t ** 1.5)[None] * RNG.uniform(.6, 1.15, (n, 1)); neg, bl = a_lineal(srgb_('#24211f')), a_lineal(srgb_('#f3eee7')); br = RNG.uniform(.70, 1.35, (n, 1))
    w = np.where(claro & ~cen, 1.0, 0.0)[:, None] * np.ones((1, k)); w = np.where(bl_l[:, None], 1 - suave((t[None] - .40) / .22), w); w = w[..., None]
    col = np.clip((neg * (1 - w) + bl * w) * br[:, None] * (1 + .22 * (1 - w) * t[None, :, None]), 0, .90); pelos('Crin', (P, R_), M['pelo'], col)
    # mechón suelto que cae sobre la frente
    n2 = 70; t2 = np.linspace(0, 1, 12); via = spl([0, .3, .65, 1], np.array([P2((588, 494)), P2((512, 428)), P2((424, 408)), P2((352, 452))]), t2); of = RNG.normal(0, 1, (n2, 3)) * [.007, .007, .007]; ll = RNG.uniform(.60, 1.02, n2); cs = np.zeros((n2, 12, 3)); u = t2[None] * ll[:, None]; cs[..., 1:] = np.stack([np.interp(u, t2, via[:, i]) for i in range(2)], -1) + of[:, None, 1:] * (1 - t2[None, :, None] * .35); cs[..., 0] = -.006 + of[:, None, 0] * (1 + .5 * t2) - .030 * t2 ** 2; pelos('Mechon', (cs, np.repeat((.0010 * (1 - .85 * t2))[None], n2, 0)), M['pelo'], np.repeat(np.repeat(neg[None, None] * .55, n2, 0), 12, 1))
# ---------- pelo corto ----------
def pelusa(s, M, piel, cuantos=90000):
    nf, nc = s.nf, s.nc; V = s.V; Pu, Pl = V[s.U], V[s.Lw]; P = np.where((s.hh < s.jm)[..., None] | (s.qi > 8.2)[..., None], Pu, Pl); P = np.concatenate([P, P[:, :1]], 1); Pr = np.concatenate([s.R, s.R[:, :1]], 1); area = np.linalg.norm(np.cross(Pr[1:, :-1] - Pr[:-1, :-1], Pr[:-1, 1:] - Pr[:-1, :-1]), axis=-1); q = s.qi[:-1]; morro = suave((limite(1536 - s.R[:-1, :, 2] * 1000) - (CY + s.R[:-1, :, 1] * 1000) + 20) / 60); malo = (s.hueco[:-1] < 1.02) | ((np.abs(s.hh[:-1] - s.jm) < 2) & (q < 8.4)) | (q < .6) | (np.linalg.norm(Pr[1:, :-1] - Pr[:-1, :-1], axis=-1) < .0004); area = area * (1 - .35 * morro) * ~malo; p = (area / area.sum()).ravel(); k = RNG.choice(len(p), cuantos, p=p); i, j = np.divmod(k, nc); u, v = RNG.uniform(0, 1, (2, cuantos)); u_, v_ = u[:, None], v[:, None]
    p0 = P[i, j] * (1 - u_) * (1 - v_) + P[i + 1, j] * u_ * (1 - v_) + P[i, j + 1] * (1 - u_) * v_ + P[i + 1, j + 1] * u_ * v_; tg = nz(P[i + 1, j] - P[i, j]); no = nz(np.cross(P[i, j + 1] - P[i, j], P[i + 1, j] - P[i, j])); no *= np.sign((no * (p0 - [0, np.nan, 0])).sum(-1, keepdims=True)) if False else 1; no = no if (no[:, 0] * p0[:, 0]).sum() > 0 else -no; mo = morro.ravel()[k]; L = (.0082 * (1 - mo) + .0030 * mo) * RNG.uniform(.6, 1.25, cuantos); d = nz(tg * .95 + no * (.30 + .2 * mo)[:, None] + RNG.normal(0, .10, (cuantos, 3))); t = np.linspace(0, 1, 3); Q = p0[:, None] + d[:, None] * (L[:, None] * t)[..., None] + tg[:, None] * (L[:, None] * .22 * t ** 2)[..., None]
    jj = j + v; m1 = jj <= s.M; h = np.where(m1, jj, nc - jj); uu = np.where(m1, 0, .5) + h / s.M * .5; vv = (i + u) / (nf - 1); c = toma(piel, (uu * (piel.shape[1] - 1)).astype(np.float32), (vv * (piel.shape[0] - 1)).astype(np.float32)); c = a_lineal(np.clip(c * RNG.uniform(.97, 1.07, (cuantos, 1)), 0, 1)) * [.86, .85, .84]; pelos('Pelusa', (Q, .00062 * (1 - .8 * t)[None] * np.ones((cuantos, 1))), M['pelo'], np.repeat(c[:, None], 3, 1))
def pelusa_parpado(p, M, piel, n, p0r=None):
    """El mismo pelo corto de la cara sobre los párpados, para que no se note dónde empieza la pieza."""
    P, uv, carne, t, arriba, lado, cla = p; J, K = P.shape[:2]; Pc, uc, cc = (np.concatenate([a, a[:, :1]], 1) for a in (P, uv, np.stack([carne, cla], -1))); Pr = p0r if p0r is not None else P; Prc = np.concatenate([Pr, Pr[:, :1]], 1); area = np.linalg.norm(np.cross(Pr[1:] - Pr[:-1], Prc[:-1, 1:] - Pr[:-1]), axis=-1); ok = np.where(arriba[None], t[:-1, None] > .30, t[:-1, None] > .16) & (t[:-1, None] < .97); w = (area * ok).ravel(); k = RNG.choice(len(w), n, p=w / w.sum()); i, j = np.divmod(k, K); u, v = RNG.uniform(0, 1, (2, n, 1)); b = lambda A_: A_[i, j] * (1 - u) * (1 - v) + A_[i + 1, j] * u * (1 - v) + A_[i, j + 1] * (1 - u) * v + A_[i + 1, j + 1] * u * v
    p0, q = b(Pc), b(uc); tg = nz(Pc[i + 1, j] - Pc[i, j]); no = nz(p0 - C0 * [lado, 1, 1]); d = nz(np.array([lado * .55, .35, .45]) + tg * .35 + no * .10 + RNG.normal(0, .10, (n, 3))); d = nz(d - no * (d * no).sum(-1, keepdims=True) * .75); L = .0082 * RNG.uniform(.6, 1.25, n); tt = np.linspace(0, 1, 3); Q = p0[:, None] + d[:, None] * (L[:, None] * tt)[..., None]
    c = toma(piel, (q[:, 0] * (piel.shape[1] - 1)).astype(np.float32), ((1 - q[:, 1]) * (piel.shape[0] - 1)).astype(np.float32)); f = b(cc); c = c * (1 - f[:, :1]) + srgb_(CARNE) * f[:, :1]; c = c * (1 - f[:, 1:]) + srgb_(PELOC) * f[:, 1:]; c = a_lineal(np.clip(c * RNG.uniform(.97, 1.07, (n, 1)), 0, 1)) * [.86, .85, .84]; pelos('Pelusa', (Q, .00062 * (1 - .8 * tt)[None] * np.ones((n, 1))), M['pelo'], np.repeat(c[:, None], 3, 1))
def limite(Y): return np.interp(Y, [900, 935, 1000, 1050, 1100, 1150, 1200, 1255, 1320, 1400], [296, 318, 366, 402, 436, 470, 486, 482, 446, 380])
def _nor(s):
    R = s.R; n = np.cross(np.roll(R, -1, 1) - np.roll(R, 1, 1), np.gradient(R, axis=0)); n = nz(n); return n if (n[s.nf // 2, :, 0] * R[s.nf // 2, :, 0]).sum() > 0 else -n
Cara.normales = _nor
def material_brillo():
    """Reflejo suave de la mirada: blanco en el centro y se desvanece hacia el borde."""
    m = bpy.data.materials.new('Brillo'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o, x, t, e, a = (n.new('ShaderNode' + k) for k in ('OutputMaterial', 'MixShader', 'BsdfTransparent', 'Emission', 'Attribute')); a.attribute_name = 'luz'; e.inputs['Strength'].default_value = .88; l.new(a.outputs['Fac'], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); return m
def gira_ojos(grados):
    """Mueve la mirada hacia fuera (para la foto de perfil): globos y reflejos giran sobre el centro de cada ojo."""
    from mathutils import Matrix
    for o in bpy.data.objects:
        if o.name.startswith('Globo'): l = 1 if o.location.x > 0 else -1; o.rotation_euler.z += math.radians(l * grados)
        if o.name.startswith('Brillo'): l = 1 if o.data.vertices[0].co.x > 0 else -1; c = BVEC(C0 * [l, 1, 1]); o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(l * grados), 4, 'Z') @ Matrix.Translation(-c)); o.data.update()
def materiales():
    M = {'piel': material_piel(), 'ojo': material_ojo(), 'dentro': material_color('BocaDentro', .7, .12), 'diente': material_color('Diente', .34, .35), 'encia': mat('Encia', '#a5595a', .3, .5), 'lengua': mat('Lengua', '#c4646a', .38, .5), 'pelo': material_color('Pelo', .55, .25), 'oreja': material_color('OrejaM', .8, .1), 'pest': mat('Pest', '#0e0a09', .4, .4), 'brillo': material_brillo()}
    for k, f in (('diente', .15), ('lengua', .25)): b = nodo(M[k])[2]; b.inputs['Subsurface Weight'].default_value = f; b.inputs['Subsurface Radius'].default_value = (.03, .015, .01)
    b = nodo(M['lengua'])[2]; b.inputs['Coat Weight'].default_value = .4; return M
def brillos(s, po, M):
    for l in (1, -1):                                                        # brillo de la mirada
        g = np.array([math.sin(math.radians(l * 10 + po['mira'][0])), -math.cos(math.radians(l * 10 + po['mira'][0])), 0]) ; d = nz(g + np.array([.19 if l > 0 else .19 - .15 * min(1, abs(po['mira'][0]) / 13), 0, .20])); c = C0 * [l, 1, 1]; u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 32, endpoint=False), np.linspace(0, 1, 12)); a1 = nz(np.cross(d, [0, 0, 1.])); b1_ = np.cross(a1, d); Q = c + nz(d * RO + (a1 * (np.cos(u) * v)[..., None] + b1_ * (np.sin(u) * v * 1.12)[..., None]) * .0145) * (RO + .0012); o = malla('Brillo', Q.reshape(-1, 3), rejilla(12, 32, True), M['brillo']); q = o.data.attributes.new('luz', 'FLOAT', 'POINT'); q.data.foreach_set('value', (.95 * (1 - suave((v - .35) / .65))).astype(np.float32).ravel())
def cabeza_completa(po, pelo=1.0):
    po = {**REPOSO, **po}; s = Cara(); M = materiales(); s.mat_pest = M['pest']; h = s.bvh.find_nearest(BVEC([.1165, *P2((236, 1088))])); s.nariz = np.array(h[0]); F, Lz, B = (lee(os.path.join(TR, 'alta-%s.png' % n))[..., :3] for n in ('cara-frente', 'cara-perfil', 'cara-atras')); T('base')
    cabeza_malla(s, po, M); T('malla')
    for l in (1, -1): s.parpado(l, po, M['piel']); ojo(s, l, po, M); oreja(s, l, po, M, F, Lz, B)
    T('ojos y orejas'); crin(s, po, M, Lz, int(96000 * max(pelo, .3))); T('crin')
    s.po = po
    if pelo: pi = lee(os.path.join(TR, 'piel.png'))[..., :3]; pelusa(s, M, pi, int(110000 * pelo)); [pelusa_parpado(p, M, pi, int(3600 * pelo)) for p in s.parp]; T('pelusa')
    brillos(s, po, M)
    return s
def estudio():
    luz((-2.2, -4.5, 3.2), (0, -.2, .8), 2.6, 118); luz((2.6, -3.6, 2.4), (0, 0, .8), 3, 74); luz((1.6, 3.2, 2.8), (0, 0, .8), 1.6, 90); luz((-1.8, 3.0, 2.4), (0, 0, .8), 1.6, 70); mundo('#ffffff', .56)
if __name__ == '__main__':
    ar = sys.argv[sys.argv.index('--') + 1:]; ex = ar[0]; vs = ar[1].split(','); limpia(); cabeza_completa(EXP[ex], float(os.environ.get('PELO', 1))); estudio(); ajustes(int(os.environ.get('PX', 700)), int(os.environ.get('MU', 24)), transparente=True); ref = {'frente': 'alta-cara-frente', 'lado': 'alta-cara-perfil', 'atras': 'alta-cara-atras'}; p = []
    for v in vs: camara_orto(v if v in VISTAS else float(v)); f = os.path.join(TR, 'z-%s-%s.png' % (ex, v)); foto(f)
    T('fin')
