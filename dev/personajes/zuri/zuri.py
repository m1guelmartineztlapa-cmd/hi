# Zuri: cabeza completa con cara que se mueve. Une la malla calcada, la piel de las imágenes de Miguel y piezas propias:
# ojos, párpados, pestañas, boca con dientes y lengua, orejas, crin y pelo corto.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings; warnings.filterwarnings('ignore')
from base import *
from cabeza import *
from alinear import toma
from mathutils.bvhtree import BVHTree
RNG = np.random.default_rng(5); TR = os.path.join(RAIZ, 'trabajo')
IE = ESQ * SUB                                                             # fila de la comisura
C0 = np.array([.150, -.260, .770]); RO = .119                              # centro y radio del ojo izquierdo (el derecho es su espejo)
REPOSO = dict(mand=0, sube=0, com=(0, 0, 0), comD=None, redondo=0, labI=0, pom=0, parp=(0, 0), bajo=(0, 0), feliz=(0, 0), ceja=(0, 0), mira=(0, 0), oreja=(0, 0), asim=0, vira=(0, 0))
PELOC = '#e6e1db'
CARNE = '#aba4a1'                                                          # párpado: gris suave
BVEC = lambda v: Vector([float(x) for x in v])
def dirs(az, el): a, e = np.radians(az), np.radians(el); return np.stack([np.cos(e) * np.sin(a), -np.cos(e) * np.cos(a), np.sin(e)], -1)
def nz(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def gau(P, c, s): return np.exp(-(((P - np.asarray(c)) / s) ** 2).sum(-1))
# ---------- materiales ----------
def nodo(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
def material_piel():
    m = mat('Piel', '#ffffff', .72, .22); n, l, b = nodo(m); t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TR, 'piel.png')); t.interpolation = 'Cubic'
    a = n.new('ShaderNodeAttribute'); a.attribute_name = 'tinta'; x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(a.outputs['Fac'], x.inputs[0]); a2 = n.new('ShaderNodeAttribute'); a2.attribute_name = 'carne'; x2 = n.new('ShaderNodeMix'); x2.data_type = 'RGBA'; l.new(a2.outputs['Fac'], x2.inputs[0]); l.new(t.outputs[0], x2.inputs[6]); x2.inputs[7].default_value = lin(CARNE); a4 = n.new('ShaderNodeAttribute'); a4.attribute_name = 'claro'; x4 = n.new('ShaderNodeMix'); x4.data_type = 'RGBA'; l.new(a4.outputs['Fac'], x4.inputs[0]); l.new(x2.outputs[2], x4.inputs[6]); x4.inputs[7].default_value = lin(PELOC); l.new(x4.outputs[2], x.inputs[6]); x.inputs[7].default_value = lin('#17110f'); x3 = n.new('ShaderNodeMix'); x3.data_type = 'RGBA'; x3.blend_type = 'MULTIPLY'; x3.inputs[0].default_value = 1; l.new(x.outputs[2], x3.inputs[6]); x3.inputs[7].default_value = (.86, .85, .84, 1); l.new(x3.outputs[2], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value = .06; b.inputs['Subsurface Radius'].default_value = (.02, .012, .008); return m
def material_color(nombre, rug, esp=.3, capa_=0.0):
    m = mat(nombre, '#ffffff', rug, esp); n, l, b = nodo(m); a = n.new('ShaderNodeAttribute'); a.attribute_name = 'col'; l.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Coat Weight'].default_value = capa_; return m
def material_ojo():
    """Globo blanco con iris café de fibras, aro oscuro, pupila y córnea brillante. El eje -Y local mira al frente."""
    m = mat('Ojo', '#ffffff', .30, .5); n, l, b = nodo(m); tc = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], s.inputs[0])
    def op(o, a, c=None):
        k = n.new('ShaderNodeMath'); k.operation = o
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): k.inputs[i].default_value = v
            else: l.new(v, k.inputs[i])
        return k.outputs[0]
    r = op('SQRT', op('ADD', op('MULTIPLY', s.outputs[0], s.outputs[0]), op('MULTIPLY', s.outputs[2], s.outputs[2]))); r = op('DIVIDE', r, RO * .418); r = op('ADD', r, op('MULTIPLY', op('GREATER_THAN', s.outputs[1], 0.0), 9))
    cr = n.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; pts = ((0, '#030303'), (.655, '#040404'), (.715, '#201713'), (.80, '#33251d'), (.875, '#433128'), (.935, '#211813'), (.978, '#120d0b'), (1.0, '#e4dfda')); k = op('DIVIDE', r, 1.03)
    while len(e) < len(pts): e.new(.5)
    for q, (p, c) in zip(e, pts): q.position = p; q.color = lin(c)
    l.new(k, cr.inputs[0]); an = op('ARCTAN2', s.outputs[0], s.outputs[2]); cv = n.new('ShaderNodeCombineXYZ'); l.new(op('MULTIPLY', an, 9), cv.inputs[0]); l.new(op('MULTIPLY', r, 1.5), cv.inputs[1]); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.2; l.new(cv.outputs[0], ns.inputs['Vector'])
    lum = op('MULTIPLY', op('ADD', op('MULTIPLY', ns.outputs[0], .9), op('MULTIPLY', s.outputs[2], -5.0)), op('MULTIPLY', op('GREATER_THAN', r, .70), op('LESS_THAN', r, .95))); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'ADD'; l.new(op('MULTIPLY', lum, .20), x.inputs[0]); l.new(cr.outputs[0], x.inputs[6]); x.inputs[7].default_value = lin('#9a7f6e'); l.new(x.outputs[2], b.inputs['Base Color'])
    b.inputs['Coat Weight'].default_value = .03; b.inputs['Coat Roughness'].default_value = .04; b.inputs['Specular IOR Level'].default_value = .05; b.inputs['Subsurface Weight'].default_value = .05; b.inputs['Subsurface Radius'].default_value = (.02, .01, .01); return m
# ---------- cara que se mueve ----------
class Cara:
    def __init__(s):
        s.G, s.q, s.jm = rejilla_cabeza(); s.G = alisa(s.G); s.R = entera(s.G); s.nf, s.nc = s.R.shape[:2]; s.M = s.nc // 2
        jj = np.arange(s.nc); s.h = np.where(jj <= s.M, jj, s.nc - jj); s.lado = np.where(jj <= s.M, 1, -1); s.qi = np.arange(s.nf)[:, None] / SUB * np.ones((1, s.nc)); s.hh = s.h[None] * np.ones((s.nf, 1))
        F = []; nf, nc = s.nf, s.nc
        for i in range(1, nf - 1):
            for j in range(nc): k = (j + 1) % nc; F.append((i * nc + j, i * nc + k, (i + 1) * nc + k, (i + 1) * nc + j))
        s.R = s.cuenca(s.R)
        s.bvh = BVHTree.FromPolygons([tuple(v) for v in s.R.reshape(-1, 3).tolist()], F); s._sup(); s._parp0()
    def _sup(s):
        """Topología: la malla se corta por la línea de la boca hasta la comisura."""
        nf, nc, M, jm = s.nf, s.nc, s.M, s.jm; sup = (np.arange(nc) < jm) | (np.arange(nc) >= nc - jm); U = np.arange(nf * nc).reshape(nf, nc).copy(); U[0, :] = 0; Lw = U.copy(); n = nf * nc
        for i in range(0, IE):
            for j in ((jm, nc - jm) if i else (0,)):
                if i == 0: Lw[0, :] = n
                else: Lw[i, j] = n
                n += 1
        s.U, s.Lw, s.nv = U, Lw, n; F, uv = [], []
        for i in range(nf - 1):
            for j in range(nc):
                k = (j + 1) % nc; Q = U if sup[j] else Lw; f = [Q[i, j], Q[i, k], Q[i + 1, k], Q[i + 1, j]]; m1 = j < M; a, b = (j, j + 1) if m1 else (nc - j, nc - j - 1); u0 = 0 if m1 else .5; a, b = u0 + a / M * .5, u0 + b / M * .5; v0, v1 = 1 - i / (nf - 1), 1 - (i + 1) / (nf - 1); t = [(a, v0), (b, v0), (b, v1), (a, v1)]
                if i == 0: f, t = f[1:] if f[0] == f[1] else f, t[1:]
                F.append(f); uv.append(t)
        s.F, s.uv = F, uv
        s.labio = [('i', i) for i in range(IE, 0, -1)] + [('c', 0)] + [('d', i) for i in range(1, IE + 1)]
        idx = lambda Q: np.array([Q[i, jm] if t == 'i' else (Q[0, 0] if t == 'c' else Q[i, nc - jm]) for t, i in s.labio]); s.eU, s.eL = idx(U), idx(Lw)
    def pesos(s):
        """Cuánto sigue cada punto a la mandíbula (copia de arriba y copia de abajo)."""
        q, d = s.qi, s.hh - s.jm; f = 1 - suave((q - 8) / 7.5); lab = np.where(q <= 8, 1 - .5 * suave((q - 4.5) / 3.5), .5); up = np.where(q <= 8, .5 * suave((q - 4.5) / 3.5), .5)
        wL = f * (lab + (1 - lab) * suave(d / 14)); wU = f * up * (1 - suave(-d / 26)); return np.where(d > 0, wL, wU), f * lab
    def deforma(s, P, w, sup, po):
        """Aplica la expresión a puntos P con peso de mandíbula w; sup = 1 en el labio de arriba."""
        P = P.copy(); O = P.copy(); lad = np.sign(P[..., 0]); a = math.radians(po['mand']); hy, hz = P2((770, 1075)); y, z = P[..., 1] - hy, P[..., 2] - hz; lad_ = 1 - po.get('asim', 0) * suave((.07 - O[..., 0]) / .20); an = a * w * lad_
        P[..., 1] = hy + y * np.cos(an) - z * np.sin(an); P[..., 2] = hz + y * np.sin(an) + z * np.cos(an); P[..., 2] = np.where(True, P[..., 2], 0)
        front = suave((P2((470, 0))[0] - O[..., 1]) / .16); cb = np.array([0, *P2((230, 1246))]); cerca = np.exp(-((O[..., 2] - cb[2] - .02) / .11) ** 2)
        P[..., 2] += po['sube'] * lad_ * sup * front * cerca * (1 - .55 * np.clip(abs(O[..., 0]) / .17, 0, 1) ** 2); P[..., 1] += po['sube'] * lad_ * .35 * sup * front * cerca
        P[..., 2] -= po['labI'] * (1 - sup) * front * cerca
        ce = s.G[IE, s.jm]
        for sg, c in ((1, po['com']), (-1, po['comD'] or po['com'])):
            g = gau(O, ce * [sg, 1, 1], .092) * (np.sign(O[..., 0]) == sg); P[..., 0] += sg * c[0] * g; P[..., 2] += c[1] * g; P[..., 1] += c[2] * g
        if po['redondo']:
            g = front * np.exp(-((O[..., 2] - cb[2]) / .10) ** 2); P[..., 0] *= 1 - .42 * po['redondo'] * g; P[..., 1] -= .035 * po['redondo'] * g
        for sg, k in ((1, po['pom']), (-1, po['pom'])):
            g = gau(O, [sg * .245, P2((560, 0))[0], P2((0, 945))[1]], np.array([.09, .11, .065])); P[..., 0] += sg * .020 * k * g; P[..., 2] += .022 * k * g; P[..., 1] -= .012 * k * g
        for sg, k in ((1, po['ceja'][0]), (-1, po['ceja'][1])):
            g = gau(O, [sg * .20, P2((590, 0))[0], P2((0, 600))[1]], np.array([.11, .13, .075])); P[..., 2] += .045 * k * g; P[..., 1] -= .012 * abs(k) * g; P[..., 0] -= sg * .012 * min(k, 0) * -1 * g
        return P
    # ---------- párpados: anillos alrededor del ojo, del borde a la cara ----------
    K, J = 144, 30
    # contorno del ojo abierto medido en tus dos vistas (ángulo alrededor del ojo → altura en grados)
    CP = [0, 14, 32, 50, 64, 71, 83, 95, 110, 124, 138, 150, 162, 173, 180, 186, 196, 213, 233, 250, 268, 284, 300, 318, 333, 346, 360]
    CE = [0, 5, 11, 18, 22.5, 25, 28.5, 29.8, 29.7, 27.3, 22.8, 15.5, 6.7, -4, -11, -17.5, -24.5, -28.5, -31, -32, -30.5, -27, -22.5, -17.5, -12, -6, 0]
    def contorno(s, g):
        g = np.degrees(g) % 360; x = np.arange(-360, 720.1, 3.); y = np.interp(x % 360, s.CP, s.CE); k = np.array([1, 3, 4, 3, 1]) / 12; y[2:-2] = np.convolve(y, k, 'valid'); return np.interp(g, x, y)
    def rho(s, az, el):
        """1 en el borde del ojo abierto; crece hacia fuera."""
        ps = np.linspace(0, 2 * np.pi, 361); bx, by = 44.5 + 58 * np.cos(ps), s.contorno(ps); an, ra = np.arctan2(by + 1, bx - 44.5), np.hypot(bx - 44.5, by + 1); o = np.argsort(an); an, ra = an[o], ra[o]; q = np.arctan2(el + 1, az - 44.5); return np.hypot(az - 44.5, el + 1) / np.interp(q, np.concatenate([an - 2 * np.pi, an, an + 2 * np.pi]), np.tile(ra, 3))
    def cuenca(s, R):
        d = np.where(R[..., :1] >= 0, R - C0, R * [-1, 1, 1] - C0); r = np.linalg.norm(d, axis=-1); az, el = np.degrees(np.arctan2(d[..., 0], -d[..., 1])), np.degrees(np.arcsin(np.clip(d[..., 2] / r, -1, 1))); h = s.rho(az, el); mx = np.interp(h, [0, 1.0, 1.15, 1.4, 1.8, 2.3, 3], [.126, .129, .137, .158, .205, .30, .6]); w = 1 - suave((r - .150) / .075); q = np.where((r > mx) & (d[..., 1] < .12), r * (1 - w) + (mx + (r - mx) * .15) * w, r); o = d * (q / r)[..., None] + C0; k = np.where(R[..., :1] >= 0, 1, -1); o[..., 0] *= k[..., 0]; o[..., 0] = np.where(np.abs(R[..., 0]) < .012, R[..., 0], o[..., 0]); return o
    def borde(s, p_up, p_lo, feliz=0):
        ps = np.linspace(0, 2 * np.pi, s.K, endpoint=False) + 1e-6; a = np.cos(ps); az = 44.5 + 58 * a; ec = -5.5 + 5.5 * a; fo = np.clip(1 - np.abs(a) ** 2.3, 0, 1) ** .8
        e0 = s.contorno(ps); ci = ec + 5.5 * feliz * a + (-11 + 24 * feliz) * fo * (1 + .22 * feliz * a); e = np.where(np.sin(ps) >= 0, e0 + (ci - e0) * p_up, e0 + (ci - e0) * p_lo); return ps, a, az, e, fo
    def _parp0(s):
        ps, a, az, e, fo = s.borde(0, 0); az1 = 44.5 + np.where(a < 0, 58 * 1.36, 58 * 1.42) * a; e1 = -3 + 6 * a + np.where(np.sin(ps) >= 0, 66, 58) * np.sin(ps); t = np.linspace(0, 1, s.J) ** 1.15; s.t = t
        s.azel = np.stack([az[None] + (az1 - az)[None] * t[:, None], e[None] + (e1 - e)[None] * t[:, None]], -1); s.fin = np.stack([az1, e1], -1); rayo = lambda d: (lambda h: h[3] if h[0] else 9.)(s.bvh.ray_cast(BVEC(C0), BVEC(d))); tope = np.zeros(s.K)
        for j in range(s.K):                                                 # hasta dónde llega el párpado: se para antes de que la cara se aleje del ojo (puente de la nariz)
            for u in np.linspace(.12, 1, 23):
                if rayo(dirs(az[j] + (az1[j] - az[j]) * u, e[j] + (e1[j] - e[j]) * u)) > .172: break
                tope[j] = u
        for _ in range(3): tope = np.minimum(tope, np.minimum(np.roll(tope, 1), np.roll(tope, -1)) + .03)
        for _ in range(12): tope = (np.roll(tope, 1) + np.roll(tope, -1) + 2 * tope) / 4
        az1, e1 = az + (az1 - az) * tope, e + (e1 - e) * tope; s.tope = tope; s.azel = np.stack([az[None] + (az1 - az)[None] * t[:, None], e[None] + (e1 - e)[None] * t[:, None]], -1); s.fin = np.stack([az1, e1], -1); D = dirs(s.azel[..., 0], s.azel[..., 1]); s.RF = np.array([[rayo(D[i, j]) for j in range(s.K)] for i in range(s.J)]); s.P0 = C0 + D * s.RF[..., None]
        s.uvp = {1: s.uv_cerca(s.P0, 1), -1: s.uv_cerca(s.P0 * [-1, 1, 1], -1)}
    def uv_cerca(s, P, lado):
        """Punto de la piel (textura) que corresponde a cada punto en reposo."""
        out = np.zeros(P.shape[:2] + (2,)); nc = s.nc; V = s.R.reshape(-1, 3)
        for i in range(P.shape[0]):
            for j in range(P.shape[1]):
                loc, _, f, _ = s.bvh.find_nearest(BVEC(P[i, j])); r, c = f // nc + 1, f % nc; a, b, d = V[r * nc + c], V[r * nc + (c + 1) % nc], V[(r + 1) * nc + c]; p = np.array(loc) - a; e1, e2 = b - a, d - a; m = np.array([[e1 @ e1, e1 @ e2], [e1 @ e2, e2 @ e2]]); u, v = np.linalg.solve(m + np.eye(2) * 1e-14, [p @ e1, p @ e2]); u, v = np.clip([u, v], 0, 1); cc = c + u; h = cc if cc <= s.M else nc - cc
                out[i, j] = (0 if lado > 0 else .5) + h / s.M * .5, 1 - (r + v) / (s.nf - 1)
        return out
    def parpado(s, lado, po, m):
        k = 0 if lado > 0 else 1; p, b, fz = po['parp'][k], po['bajo'][k], po['feliz'][k]; ps, a, az, e, fo = s.borde(p, max(b, p), fz); t = s.t[:, None]; e0 = s.borde(0, 0)[3]; az_, e_ = az + (s.fin[:, 0] - az) * t, e0 + (s.fin[:, 1] - e0) * t + (e - e0) * np.clip(1 - t / .84, 0, 1) ** 1.35; D = dirs(az_, e_); arriba = np.sin(ps) >= 0
        sn = np.clip(np.abs(np.sin(ps)), 0, 1); th = np.where(arriba, .0095 + .0075 * np.sin(np.clip(t / .50, 0, 1) * np.pi), .0058 + .0008 * np.sin(np.clip(t / .42, 0, 1) * np.pi)); plieg = np.where(arriba, -.0085 * (1 - .45 * p) * np.exp(-((t - .56) / .055) ** 2), 0 * t) * np.clip(fo, 0, 1)
        w = np.where(arriba, suave((t - .42) / .58), suave((t - .06) / .80)); R_ = (RO + th) * (1 - w) + s.RF * w + plieg; R_ = np.maximum(R_, (RO + .006) * (1 - suave((t - .8) / .2)) + R_ * suave((t - .8) / .2)); R_ = R_ + .0010 * (s.t[:, None] > .5) - .0045 * suave((s.t[:, None] - .94) / .06); P = C0 + D * R_[..., None]
        dentro = [C0 + dirs(az, e) * r for r in (RO + .0015, RO + .0065)]; P = np.concatenate([np.array(dentro), P], 0); P[2:] = s.deforma(P[2:], np.zeros(P[2:].shape[:2]), 0, dict(po, mand=0)) if lado > 0 else (s.deforma(P[2:] * [-1, 1, 1], np.zeros(P[2:].shape[:2]), 0, dict(po, mand=0)) * [-1, 1, 1])
        an_ = np.interp(np.degrees(ps), [0, 10, 40, 80, 115, 150, 175, 190, 220, 300, 345, 360], [.050, .078, .128, .160, .150, .095, .045, .032, .012, .012, .030, .050]); T_ = np.zeros(P.shape[:2]); an_ = an_ * (1 - .42 * p); T_[2:] = suave((an_ - s.t[:, None]) / .035 + .5); T_[:2] = np.where(arriba, 1, .72); T_[2] = np.maximum(T_[2], np.where(arriba, 1, .62)); s.carne = np.concatenate([np.ones((2, s.K)), (1 - suave((s.t[:, None] - np.where(arriba, .50, .03)) / np.where(arriba, .22, .16))) * np.ones((1, s.K))]).ravel() * .85; uv = np.concatenate([s.uvp[lado][:1]] * 2 + [s.uvp[lado]], 0); P = P * [lado, 1, 1]
        F = rejilla(len(P), s.K, True); F = F if lado > 0 else [f[::-1] for f in F]; o = malla('Parpado', P.reshape(-1, 3), F, m); cla = np.concatenate([np.zeros((2, s.K)), np.where(arriba, 0, suave((s.t[:, None] - .02) / .12) * (1 - suave((s.t[:, None] - .42) / .22)) * .92 * max(b, p))], 0); s.pon(o, uv.reshape(-1, 2), T_.ravel(), s.carne, cla.ravel()); s.parp = getattr(s, 'parp', []) + [(P[2:], uv[2:], s.carne.reshape(len(P), s.K)[2:], s.t, arriba, lado, cla[2:])]; s.pestanas(P, a, arriba, p, lado); return o
    def pon(s, o, uv, tinta, carne=None, claro=None):
        me = o.data; li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li); u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', uv[li].astype(np.float32).ravel()); t = me.attributes.new('tinta', 'FLOAT', 'POINT'); t.data.foreach_set('value', tinta.astype(np.float32))
        if carne is not None: c = me.attributes.new('carne', 'FLOAT', 'POINT'); c.data.foreach_set('value', carne.astype(np.float32))
        if claro is not None: c = me.attributes.new('claro', 'FLOAT', 'POINT'); c.data.foreach_set('value', claro.astype(np.float32))
    def pestanas(s, P, a, arriba, p, lado):
        cs = []; n = 120; gr = RNG.normal(0, 1, (80, 3))
        for k in range(n):
            g = 118 * (1 - (k + RNG.uniform(-.4, .4)) / n) ** 1.05 + 2; q = g / 360 * s.K; i = int(q); m_ = gr[k // 3]; b = P[3 + (k % 3), i] * (1 - q % 1) + P[3 + (k % 3), (i + 1) % s.K] * (q % 1); rad = nz(b - C0 * [lado, 1, 1]); f = suave((118 - g) / 70) * (1 - .45 * suave((16 - g) / 16)); L = (.010 + .016 * f) * (1 + .10 * m_[0] + RNG.uniform(-.12, .08))
            d = nz(rad * 1.0 + np.array([0, 0, 1]) * (.42 - .15 * f - .62 * p) + np.array([lado, .15, 0]) * (.50 * f) + m_ * .05 + RNG.normal(0, .03, 3)); up = np.array([0, 0, 1]) * (.34 - .10 * p)
            cs.append([(b + d * L * t_ + up * L * t_ ** 2, .0010 * (1 - t_) ** .7 + .0002) for t_ in np.linspace(0, 1, 7)])
        pelos('Pestanas', cs, s.mat_pest)
def pelos(nombre, cs, m, col=None):
    """Mechones o pelos como curvas de Cycles. cs: lista de curvas [(punto, radio)…] o tupla de matrices (N, k, 3) y (N, k)."""
    if isinstance(cs, tuple): P, R_ = cs
    else: P, R_ = np.array([[c[0] for c in q] for q in cs]), np.array([[c[1] for c in q] for q in cs])
    N, k = R_.shape; cu = bpy.data.hair_curves.new(nombre); cu.add_curves([k] * N); cu.attributes['position'].data.foreach_set('vector', P.astype(np.float32).ravel()); r = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', R_.astype(np.float32).ravel())
    if col is not None: c = cu.attributes.new('col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([col, np.ones(col.shape[:2] + (1,))], -1).astype(np.float32).ravel())
    cu.materials.append(m); o = bpy.data.objects.new(nombre, cu); bpy.context.scene.collection.objects.link(o); return o
def a_lineal(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
