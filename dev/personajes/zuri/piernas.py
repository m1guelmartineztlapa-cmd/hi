# Parte de abajo de Zuri: pantalón de mezclilla, tenis blancos y cola. Medidas tomadas de los tres cuerpos de la referencia.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cuerpo import *
ZP = [-1.04, -1.16, -1.325, -1.48, -1.60, -1.80, -1.984, -2.18, -2.36, -2.50, -2.58]
def seccion(z, w):
    """Contorno de una pierna (lado izquierdo) a la altura z. Arriba es media cadera; abajo, un tubo."""
    i = lambda v: np.interp(z, ZP[::-1], v[::-1])
    hw = i([.40, .412, .488, .487, .480, .450, .42, .40, .386, .38, .378])
    yf = i([-.33, -.345, -.385, -.362, -.33, -.28, -.22, -.165, -.13, -.10, -.095])
    yb = i([.24, .262, .318, .270, .235, .20, .182, .195, .21, .207, .205])
    fuera = np.cos(w) >= 0; f = np.where(fuera, w + np.pi / 2, 0); s, c = np.sin(f), np.cos(f); e = .84; ym, dy = (yf + yb) / 2, (yb - yf) / 2
    u = np.clip(np.where(w > 0, w - np.pi / 2, w + 1.5 * np.pi) / np.pi, 0, 1)
    xh = np.where(fuera, hw * np.abs(s) ** e, 0); yh = np.where(fuera, ym - dy * np.sign(c) * np.abs(c) ** e, yb + (yf - yb) * u)
    cx, r = i([.25, .25, .25, .25, .258, .262, .249, .245, .242, .240, .239]), i([.24, .24, .24, .236, .212, .186, .168, .154, .143, .137, .136])
    xl, yl = cx + r * np.cos(w), ym + dy * np.sin(w); t = suave((-1.36 - z) / .22)
    return np.stack([xh * (1 - t) + xl * t, yh * (1 - t) + yl * t, np.full_like(w, z)], -1)
def pantalon(m):
    n, k = 170, 112; zz = np.linspace(-1.04, -2.575, n); w = np.linspace(-np.pi, np.pi, k, endpoint=False); P = np.array([seccion(z, w) for z in zz]); Z = P[..., 2]
    for lado in (1, -1):
        Q = P * [lado, 1, 1]; c = np.stack([lado * .245 * np.ones_like(Z), np.zeros_like(Z), Z], -1); N = nz(Q - c)
        d = .009 * ruido3(Q * [.7, .7, 1.7], 9, 32 + lado) * (.35 + .9 * np.exp(-((Z + 1.95) / .13) ** 2) + np.exp(-((Z + 2.47) / .11) ** 2) + .6 * np.exp(-((Z + 1.50) / .10) ** 2)) + .004 * ruido3(Q, 14, 7)
        Q = Q + N * (d * suave(np.abs(Q[..., 0]) / .05))[..., None]
        f = rejilla(n, k, True); o = malla('Pantalon', Q.reshape(-1, 3), f if lado < 0 else [x[::-1] for x in f], m['mezc']); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = .012; s.offset = -1
        ext = int(np.argmin(np.abs(w))); pespunte(Q[14:, ext] + N[14:, ext] * .004 + [0, .010, 0], m['hiloj'], .012, .0085, .0011)
        i = n - 5; pespunte(np.concatenate([Q[i], Q[i, :1]]) + np.concatenate([N[i], N[i, :1]]) * .004, m['hiloj'], .012, .0085, .0011)
        t = np.linspace(0, 1, 30); bol = []
        for x, z in zip(lado * (.27 + .19 * t), -1.10 - .14 * t ** 2.2):
            r = int((-1.04 - z) / 1.535 * (n - 1)); j = int(np.argmin(np.abs(Q[r, :, 0] - x) + (Q[r, :, 1] > 0) * 9)); bol.append(Q[r, j] + N[r, j] * .004)
        pespunte(np.array(bol), m['hiloj'], .012, .0085, .0011)
def tenis(m):
    w = np.linspace(-np.pi, np.pi, 96, endpoint=False); s, c = np.sin(w), np.cos(w)                     # s: -1 = punta, +1 = talón
    def nivel(h):
        u = np.clip(h / .345, 0, 1); yf = np.interp(u, [0, .16, .34, .55, .78, 1], [-.418, -.415, -.385, -.255, -.115, -.030]); yb = np.interp(u, [0, .2, .6, 1], [.235, .235, .222, .215]); r = np.interp(u, [0, .16, .4, .7, 1], [.180, .180, .168, .138, .112]); ym, dy = (yf + yb) / 2, (yb - yf) / 2; e = .80
        return np.stack([np.sign(c) * np.abs(c) ** e * r * (1 - .10 * (s > 0) * np.abs(s) * (1 - u)), ym + dy * np.sign(s) * np.abs(s) ** e, np.full_like(w, h)], -1)
    for lado in (1, -1):
        a = math.radians(12 * lado); R_ = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); pon = lambda P: (np.asarray(P) @ R_.T) + [lado * .243, .01, -2.920]
        su = np.array([nivel(0) * [.93, .97, 1]] + [nivel(h) * [1.045, 1.02, 1] for h in (.008, .03, .052)] + [nivel(.060)]); malla('Suela', pon(su).reshape(-1, 3), rejilla(len(su), 96, True), m['suela'])
        up = np.array([nivel(h) for h in np.linspace(.05, .345, 40)] + [nivel(.335) * [.90, .92, 1] + [0, .008, 0], nivel(.28) * [.86, .88, 1] + [0, .010, 0]]); malla('Tenis', pon(up).reshape(-1, 3), rejilla(len(up), 96, True), m['tenis'])
        for h in np.linspace(.17, .315, 6):                                                              # agujetas
            q = nivel(h); j = [int(np.argmin(np.abs(w - math.radians(-90 + v)))) for v in np.linspace(-34, 34, 9)]; pelos('Agujeta', (pon(q[j] + [0, -.006, .006])[None], np.full((1, 9), .0085)), m['tenis'])
        v = np.linspace(0, 2 * np.pi, 40, endpoint=False); malla('Tobillo', pon(np.array([[[.085 * math.cos(b), .085 + .09 * math.sin(b), h] for b in v] for h in (.25, .38)])).reshape(-1, 3), rejilla(2, 40, True), m['calceta'])
def cola(m):
    via = np.array([[-.02, .300, -1.06], [-.020, .372, -1.16], [-.025, .405, -1.40], [-.10, .436, -1.62], [-.32, .50, -1.80], [-.60, .60, -2.02]]); u = np.linspace(0, 3, 90); C = spl(np.arange(6), via, u); t = nz(np.gradient(C, axis=0)); a = nz(np.cross(t, [1., 0, 0])); b = np.cross(t, a); w = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    P = C[:, None] + (a[:, None] * np.cos(w)[None, :, None] + b[:, None] * np.sin(w)[None, :, None]) * np.interp(u, [0, 1, 3], [.048, .040, .026])[:, None, None]
    negro, blanco = a_lineal(srgb('#2b2725')), a_lineal(srgb('#ddd6ce')); col = np.where(np.sin(u * 2 * np.pi * 2.35 + .6)[:, None, None] > .05, negro, blanco) * np.ones((90, 28, 3)); o = malla('Cola', P.reshape(-1, 3), rejilla(90, 28, True), material_color('ColaM', .8, .1)); colores(o, col)
    n = 5000; i, j = RNG.uniform(0, 88, n), RNG.uniform(0, 27, n); g = lambda A: toma(A.astype(np.float32), j.astype(np.float32), i.astype(np.float32)); p = g(P); no = nz(p - g(np.repeat(C[:, None], 28, 1))); d = nz(no * .4 + g(np.repeat(t[:, None], 28, 1)) + RNG.normal(0, .1, (n, 3))); q = np.linspace(0, 1, 4)
    pelos('PeloCola', (p[:, None] + d[:, None] * (RNG.uniform(.012, .024, n)[:, None] * q)[..., None], .0010 * (1 - .8 * q)[None] * np.ones((n, 1))), m['pelo'], np.repeat(g(col)[:, None], 4, 1))
    n = 3000; s = np.linspace(0, 1, 9); ini = RNG.uniform(0, .45, n) ** 1.2; lar = RNG.uniform(.55, 1.0, n); of = nz(RNG.normal(0, 1, (n, 3))) * RNG.uniform(0, 1, (n, 1)) ** .5; e = np.clip(ini[:, None] + (1 - ini[:, None]) * s[None] * lar[:, None], 0, 1); G_ = spl(np.arange(6), via, (3 + 2 * e).ravel()).reshape(n, 9, 3); an = np.interp(e, [0, .12, .4, .75, 1], [.022, .066, .100, .085, .050])
    pelos('Borla', (G_ + of[:, None] * an[..., None] + RNG.normal(0, .010, (n, 1, 3)) * s[None, :, None], .0013 * (1 - .8 * s)[None] * np.ones((n, 1))), m['pelo'], np.repeat((negro * RNG.uniform(.6, 1.5, (n, 1)))[:, None], 9, 1))
def abajo(m):
    m['hiloj'] = mat('HiloJ', '#8fa6bd', .7, .2); m['suela'] = mat('Suela', '#eceae7', .55, .3); m['calceta'] = mat('Calceta', '#e6e2dd', .9, .1); pantalon(m); tenis(m); cola(m)
CENTRO = {'frente': (0, 772.8), 'lado': (90, 789.5), 'atras': (180, 765)}
def camara_cuerpo(v, px=768):
    """El mismo encuadre de los recortes cuerpo-1/2/3."""
    e = bpy.context.scene; cd = bpy.data.cameras.new('C'); cd.type = 'ORTHO'; cd.ortho_scale = 1536 / 318.7; c = bpy.data.objects.new('C', cd); e.collection.objects.link(c); e.camera = c; a = math.radians(CENTRO[v][0]); cx = (768 - CENTRO[v][1]) / 318.7; ad = Vector((math.sin(a), -math.cos(a), 0))
    c.location = ad * 9 + Vector((math.cos(a) * cx, math.sin(a) * cx, (527.7 - 768) / 318.7)); c.rotation_euler = (math.pi / 2, 0, a); e.render.resolution_x = e.render.resolution_y = px
if __name__ == '__main__':
    from armar import *
    ar = sys.argv[sys.argv.index('--') + 1:]; limpia()
    if 'sin' not in ar: cabeza_completa(EXP['reposo'], .5)
    m, _ = cuerpo_completo(); abajo(m); T('modelo'); estudio(); ajustes(768, int(os.environ.get('MU', 12)), transparente=True)
    for v in ar[0].split(','): camara_cuerpo(v, int(os.environ.get('PX', 768))); foto(os.path.join(TR, 'k-%s.png' % v))
