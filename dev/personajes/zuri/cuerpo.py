# Cuerpo de Zuri: camiseta, chamarra universitaria (lana azul, mangas crema, puños de punto, «H», parche «English»), manos, pantalón y tenis.
# Medidas sacadas de cuerpo-frente.png (225,5 px por unidad) y del recorte de perfil.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zuri import *
AZUL, CREMA, CAMISA, BLANCO_R, ORO, MEZC = '#27497a', '#e6dcc6', '#d8d1c6', '#e6e2dc', '#c08f3c', '#647a93'
ZT = np.array([.19, .13, .06, -.02, -.10, -.22, -.40, -.60, -.80, -.92, -1.02, -1.16, -1.35])
HW = np.array([.225, .300, .385, .450, .470, .460, .445, .442, .446, .440, .426, .440, .47]); YF = np.array([-.17, -.225, -.275, -.31, -.345, -.39, -.43, -.46, -.47, -.46, -.425, -.41, -.39]); YB = np.array([.25, .27, .28, .285, .29, .30, .312, .322, .322, .312, .292, .30, .32])
def torso(fi, z, mas=0.0):
    """Punto de la superficie del torso: fi en grados desde el centro del pecho (+ hacia su izquierda), z altura."""
    fi, z = np.broadcast_arrays(np.asarray(fi, float), np.asarray(z, float)); i = lambda T_: spl(ZT[::-1], T_[::-1], z.ravel()).reshape(z.shape); h, f, b = i(HW) + mas, i(YF) - mas, i(YB) + mas; s, c = np.sin(np.radians(fi)), np.cos(np.radians(fi)); e = .86; X = np.sign(s) * np.abs(s) ** e * h; k = np.sign(c) * np.abs(c) ** e; ym = (f + b) / 2; Y = np.where(k > 0, ym + (f - ym) * k, ym - (b - ym) * k); return np.stack([X, Y, z], -1)
def fi_de_x(x, z, mas=0.0):
    h = np.interp(z, ZT[::-1], HW[::-1]) + mas; return np.degrees(np.arcsin(np.clip(np.sign(x) * (np.abs(x) / h) ** (1 / .86), -1, 1)))
def ruido3(P, esc, semilla=0):
    """Ruido suave barato: suma de ondas con direcciones al azar."""
    r = np.random.default_rng(semilla); o = np.zeros(P.shape[:-1])
    for _ in range(14): d = r.normal(0, 1, 3) * esc; o += np.sin(P @ d + r.uniform(0, 6.28))
    return o / 14 * 1.9
# ---------- telas ----------
def bump(m, tipo, esc, fuerza, dist, coord='Object', estira=(1, 1, 1), det=3):
    n, l, b = nodo(m); tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = estira; l.new(tc.outputs[coord], mp.inputs[0]); t = n.new({'ruido': 'ShaderNodeTexNoise', 'celda': 'ShaderNodeTexVoronoi', 'onda': 'ShaderNodeTexWave'}[tipo]); t.inputs['Scale'].default_value = esc; l.new(mp.outputs[0], t.inputs['Vector'])
    if tipo == 'ruido': t.inputs['Detail'].default_value = det
    if tipo == 'onda': t.bands_direction = 'X'; t.wave_profile = 'SIN'
    q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = fuerza; q.inputs['Distance'].default_value = dist; l.new(t.outputs['Distance' if tipo == 'celda' else ('Factor' if 'Factor' in t.outputs else 0)], q.inputs['Height'])
    if b.inputs['Normal'].links: l.new(b.inputs['Normal'].links[0].from_socket, q.inputs['Normal'])
    l.new(q.outputs[0], b.inputs['Normal']); return m
def moteado(m, color, esc, cuanto):
    """Pequeñas variaciones de tono, como las fibras de la tela."""
    n, l, b = nodo(m); tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = esc; t.inputs['Detail'].default_value = 5; l.new(tc.outputs['Object'], t.inputs['Vector']); r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - cuanto; r.inputs[4].default_value = 1 + cuanto; l.new(t.outputs[0], r.inputs[0]); h = n.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = lin(color); l.new(r.outputs[0], h.inputs['Value']); l.new(h.outputs[0], b.inputs['Base Color']); return m
def telas():
    L = bump(bump(moteado(mat('Lana', AZUL, .95, .08), AZUL, 60, .16), 'ruido', 260, .55, .0030), 'ruido', 45, .25, .004); b = nodo(L)[2]; b.inputs['Sheen Weight'].default_value = .35; b.inputs['Sheen Roughness'].default_value = .5; b.inputs['Sheen Tint'].default_value = lin('#8fa3bf')
    C = bump(bump(moteado(mat('Cuero', CREMA, .52, .35), CREMA, 9, .05), 'celda', 95, .30, .0022), 'ruido', 28, .16, .004); A_ = bump(moteado(mat('Camisa', CAMISA, .92, .1), CAMISA, 40, .05), 'ruido', 330, .4, .0016); nodo(A_)[2].inputs['Sheen Weight'].default_value = .2
    P = material_color('Punto', .92, .08); bump(P, 'onda', 1, .95, .006, 'UV'); bump(P, 'ruido', 300, .3, .0015); nodo(P)[2].inputs['Sheen Weight'].default_value = .25
    J = bump(moteado(mat('Mezclilla', MEZC, .9, .1), MEZC, 26, .20), 'onda', 170, .35, .0012, 'Object', (1, 1, .6)); H_ = bump(moteado(mat('Felpa', ORO, .95, .1), ORO, 120, .20), 'ruido', 420, .9, .003); B = bump(moteado(mat('FelpaB', BLANCO_R, .95, .1), BLANCO_R, 120, .06), 'ruido', 420, .7, .002)
    Z = mat('Broche', '#c9ccd2', .22, .6); nodo(Z)[2].inputs['Metallic'].default_value = .85; return dict(lana=L, cuero=C, camisa=A_, punto=P, mezc=J, oro=H_, blanco=B, broche=Z, parche=bump(moteado(mat('ParcheA', '#27497a', .8, .2), '#27497a', 90, .12), 'onda', 230, .5, .0012), hilo=mat('Hilo', '#1a478a', .8, .2), hiloc=mat('HiloC', '#d9ccb2', .7, .2), casco=bump(moteado(mat('Casco', '#4a3d36', .42, .4), '#4a3d36', 14, .15), 'ruido', 60, .2, .003), pelo=material_color('PeloCuerpo', .6, .2), tenis=mat('Tenis', '#f1f0ee', .45, .4), negro=mat('Sombra', '#141a2a', .9, .1))
def uvs(o, uv):
    li = np.zeros(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', li); u = o.data.uv_layers.new(name='UV'); u.data.foreach_set('uv', uv.reshape(-1, 2)[li].astype(np.float32).ravel())
def colores(o, C): c = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); C = C.reshape(-1, 3); c.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
def lamina(nombre, P, m, grueso=0.0, cierra=False):
    """Superficie de rejilla con grosor y canto redondeado."""
    o = malla(nombre, P.reshape(-1, 3), rejilla(P.shape[0], P.shape[1], cierra), m)
    if grueso: k = o.modifiers.new('g', 'SOLIDIFY'); k.thickness = grueso; k.offset = -1; b = o.modifiers.new('b', 'BEVEL'); b.width = grueso * .4; b.segments = 3; b.limit_method = 'ANGLE'
    return o
def cinta(nombre, S, m, ancho, grueso, costilla=None, franjas=(), sentido=1):
    """Tira de punto (cuello, puños, cintura): S[i, j] = i a lo largo, j a lo ancho. franjas = tramos blancos a lo ancho (0..1)."""
    n, k = S.shape[:2]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(S[:, k // 2], axis=0), axis=1))]); v = np.linspace(0, 1, k); o = malla(nombre, S.reshape(-1, 3), rejilla(n, k), m); uvs(o, np.stack([np.repeat((L * (costilla or 20))[:, None], k, 1), np.repeat(v[None], n, 0)], -1)); C = np.repeat(np.repeat(a_lineal(srgb('#1f4886'))[None, None], n, 0), k, 1)
    for a, b in franjas: C[:, (v >= a) & (v <= b)] = a_lineal(srgb(BLANCO_R))
    colores(o, C); q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = grueso; q.offset = 0; return o
def srgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def pespunte(P, m, paso=.0105, largo=.0065, r=.0011):
    """Costura: puntadas sueltas a lo largo de una línea."""
    P = np.asarray(P); g = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); ej = lambda x: np.stack([np.interp(x, g, P[:, i]) for i in range(3)], -1); a = np.arange(0, g[-1] - largo, paso); t = np.linspace(0, 1, 4); Q = np.stack([ej(a + largo * k) for k in t], 1); pelos('Pespunte', (Q, np.full(Q.shape[:2], r)), m)
# ---------- piezas ----------
def borde_x(z, lado): return np.interp(z, [-1.02, -.60, -.135, -.05], [.155, .150, .128, .135]) if lado > 0 else np.interp(z, [-1.02, -.60, -.135, -.05], [-.186, -.170, -.137, -.145])
def arruga(P, z):
    """Arrugas suaves del torso: más abajo y hacia las axilas."""
    ax = np.exp(-(((np.abs(P[..., 0]) - .40) / .16) ** 2 + ((z + .30) / .20) ** 2)); li = 1 - np.exp(-(((P[..., 0] - .318) / .15) ** 4 + ((z + .292) / .18) ** 4)); return .013 * ruido3(P * [1, 1, .55], 7, 3) * suave((-.05 - z) / .3) + .010 * li * ax * np.sin((np.abs(P[..., 0]) * 1.1 + z) * 46 + 1.5 * ruido3(P, 5, 4)) + .0035 * np.exp(-((z + .72) / .12) ** 2) * np.sin(z * 58 + 2.2 * ruido3(P, 4, 6)) + .012 * np.exp(-((z + .80) / .10) ** 2) + .004 * ruido3(P, 16, 8)
def chamarra(m):
    MAS = .030; nz_, nf_ = 120, 220
    # costura del cuello: puntos medidos en cara-frente y cara-perfil. La lana nace justo de ella, así no queda hueco
    e = lambda A_: np.concatenate([A_, A_[-2::-1] * [-1, 1, 1]], 0); arr = np.array([[.137, -.340, -.074], [.160, -.312, -.004], [.206, -.190, .108], [.230, -.02, .182], [.205, .150, .212], [.115, .232, .222], [0, .254, .224]]); aba = np.array([[.212, -.352, -.066], [.252, -.318, .000], [.292, -.205, .062], [.314, -.01, .094], [.270, .185, .106], [.150, .272, .108], [0, .296, .108]]); u = np.linspace(0, 12, 260); a_, b_ = spl(np.arange(13), e(arr), u), spl(np.arange(13), e(aba), u)
    top = np.concatenate([a_[:1] + (b_[:1] - a_[:1]) * np.linspace(0, .94, 12)[:, None], b_, a_[-1:] + (b_[-1:] - a_[-1:]) * np.linspace(.94, 0, 12)[:, None]], 0); lt = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(top, axis=0), axis=1))]); t = np.linspace(0, 1, nf_)[None]; tp = np.stack([np.interp(t[0], lt / lt[-1], top[:, i]) for i in range(3)], -1); s_ = np.linspace(0, 1, nz_)[:, None] ** 1.1; z = tp[None, :, 2] * (1 - s_) - .905 * s_
    zq = np.linspace(-1.1, .2, 80); f1 = np.interp(z, zq, [fi_de_x(borde_x(q, 1), q, MAS) for q in zq]); f0 = 360 + np.interp(z, zq, [fi_de_x(borde_x(q, -1), q, MAS) for q in zq]); F_ = f1 + (f0 - f1) * t; P = torso(F_, z, MAS); P = P + (tp - P[0])[None] * (1 - suave(s_ / .24))[..., None]; N = nz(P - np.concatenate([np.zeros(P.shape[:2] + (1,)), np.full(P.shape[:2] + (1,), -.05), P[..., 2:]], -1)); P = P + N * (arruga(P, P[..., 2]) * suave(s_ / .10))[..., None]
    cu = P[:, :, 2] > -.02; P[..., 2] = P[..., 2]; o = lamina('Lana', P[:, ::-1], m['lana'], .016); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
    for c, d in ((0, 1), (-1, -1)): pespunte((P[6:, c + d * 6] + N[6:, c + d * 6] * .0035), m['hilo'])
    # cintura de punto con franja blanca a los lados
    zc = np.linspace(-.885, -1.015, 14); S = np.stack([torso(F_[-1], q, MAS + .006 + .010 * math.sin((i + .5) / 14 * math.pi)) for i, q in enumerate(zc)], 1); c = cinta('Cintura', S[::-1], m['punto'], 0, .016, 26, ((.34, .60),)); at = c.data.attributes['col']; C = np.zeros(len(at.data) * 4, np.float32); at.data.foreach_get('color', C); C = C.reshape(S.shape[0], 14, 4); fr = np.abs(((F_[-1][::-1] + 180) % 360) - 180) < 37; C[fr, :, :3] = a_lineal(srgb('#1f4886')); at.data.foreach_set('color', C.ravel())
    # cuello
    v = np.linspace(0, 1, 15); S = a_[:, None] * (1 - v[None, :, None]) + b_[:, None] * v[None, :, None]; out = nz(S - [0, -.03, .10] * np.ones(3)); S = S + out * (.020 * np.sin(v * np.pi))[None, :, None]; cinta('Cuello', S, m['punto'], 0, .017, 34, ((.36, .60),)); pespunte(b_ + nz(b_ - [0, 0, -.1]) * .012 - [0, 0, .012], m['hilo'])
    # broches
    for lado, xs in ((1, .030), (-1, -.030)):
        for q in (-.155, -.350, -.555, -.755, -.925, -.985):
            f = fi_de_x(borde_x(q, lado) + xs, q, MAS); p = torso(f, q, MAS + (.022 if q < -.88 else .012)); no = nz(torso(f, q, MAS + .05) - torso(f, q, MAS)); r = .0205 if q > -.88 else .017; broche(p + no * (.004 + (.008 if -.88 < q < -.7 else 0)), no, r, m['broche'])
    # bolsillos ribeteados
    for lado in (1, -1):
        a, b = np.array([.345, -.545]), np.array([.420, -.765]); t = np.linspace(0, 1, 24)[:, None]; L = a + (b - a) * t; w = np.linspace(-1, 1, 9)[None]; pe = nz(np.array([b[1] - a[1], -(b[0] - a[0])])); X = L[:, None] + pe * w[..., None] * .0165 * (1 - np.clip(np.abs(t - .5) * 2 - .9, 0, .1) * 5)[..., None]; fi = fi_de_x(X[..., 0] * lado, X[..., 1], MAS); Q = torso(fi, X[..., 1], MAS + .010); Q = Q + nz(torso(fi, X[..., 1], MAS + .06) - torso(fi, X[..., 1], MAS)) * (.013 * np.sqrt(np.clip(1 - w ** 2, 0, 1)))[..., None]; lamina('Bolsillo', Q if lado > 0 else Q[:, ::-1], m['cuero'], .004)
def broche(p, n, r, m):
    a = nz(np.cross(n, [0, 0, 1.])); b = np.cross(a, n); u = np.linspace(0, 2 * np.pi, 32, endpoint=False); q = [(0, .010), (.35, .0098), (.62, .0085), (.74, .0055), (.82, .0062), (.92, .0060), (1, .002), (1, -.006)]; P = np.array([[p + (a * math.cos(w) + b * math.sin(w)) * r * k + n * h * r / .02 for w in u] for k, h in q]); return malla('Broche', P.reshape(-1, 3), rejilla(len(q), 32, True), m)
BRAZO = {'bolsillo': (np.array([[.290, .03, -.110], [.400, .050, -.150], [.530, .085, -.32], [.650, .050, -.555], [.560, -.250, -.650], [.400, -.455, -.625]]), [.118, .140, .148, .142, .126, .104]),
         'abajo': (np.array([[.290, .03, -.110], [.395, .045, -.150], [.500, .066, -.32], [.594, .066, -.58], [.676, .035, -.85], [.716, .005, -1.02]]), [.118, .140, .148, .140, .132, .112])}
def tubo_marco(ej, n):
    u = np.linspace(0, len(ej) - 1, n); C = spl(np.arange(len(ej)), ej, u); t = nz(np.gradient(C, axis=0)); a = nz(np.cross(t, [0, 1., 0])); b = np.cross(t, a); return u, C, t, a, b                                      # a = hacia dentro/fuera, b = adelante/atrás
def manga(lado, m, pose='abajo'):
    ej, ra = BRAZO[pose] if isinstance(pose, str) else pose; n, k = 150, 96; u, C, t, a, b = tubo_marco(ej, n); r = spl(np.arange(len(ra)), ra, u); w = np.linspace(0, 2 * np.pi, k, endpoint=False); s = np.linspace(0, 1, n)[:, None]; W = w[None] * np.ones((n, 1)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); l_ = (L / L[-1])[:, None]
    pli = np.zeros((n, k)); rr = np.random.default_rng(21 if lado > 0 else 34)                                                        # pliegues: crestas en diagonal que se juntan en el codo y sobre el puño
    for q in range(26): c = rr.choice([.52, .60, .80, .90], p=[.3, .25, .25, .2]) + rr.normal(0, .045); th = rr.uniform(0, 6.28); an = rr.uniform(.6, 1.3); inc = rr.normal(0, .055); d = (W - th + np.pi) % (2 * np.pi) - np.pi; pli += rr.uniform(.35, 1) * np.exp(-((l_ - c - inc * d) / rr.uniform(.012, .022)) ** 2) * np.exp(-(d / an) ** 2)
    pli = np.tanh(pli) * .017 - .004; bol = .020 * np.exp(-((l_ - .93) / .05) ** 2); R_ = r[:, None] * (1 + .03 * np.cos(2 * W)) + pli * suave((l_ - .30) / .15) + bol + .004 * ruido3(np.stack([np.cos(W), np.sin(W), l_ * 6 * np.ones_like(W)], -1), 2.2, 5); R_ = R_ * (1 - .22 * suave((l_ - .965) / .035))
    P = C[:, None] + (a[:, None] * np.cos(W)[..., None] + b[:, None] * np.sin(W)[..., None]) * R_[..., None]; sg = np.array([lado, 1, 1]); F_ = rejilla(n, k, True); F_ = F_ if lado > 0 else [f[::-1] for f in F_]; o = malla('Manga', (P * sg).reshape(-1, 3), F_, m['cuero']); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
    # puño de punto con dos franjas
    np_ = 16; v = np.linspace(0, 1, np_); fin, tt = C[-1], t[-1]; rp = r[-1] * (.90 + .10 * np.sin(v * np.pi)) - .010 * v; S = np.stack([fin + tt * (v[i] * .150 - .012) + (a[-1] * np.cos(np.linspace(0, 2 * np.pi, 120))[:, None] + b[-1] * np.sin(np.linspace(0, 2 * np.pi, 120))[:, None]) * rp[i] for i in range(np_)], 1) * sg; cinta('Puno', S if lado < 0 else S[::-1], m['punto'], 0, .014, 24, ((.24, .40), (.60, .76)))
    return dict(C=C, t=t, a=a, b=b, r=r, P=P * sg, fin=(fin + tt * .13) * sg, tt=tt * sg, aa=a[-1] * sg, bb=b[-1] * sg, lado=lado)
def mano(g, m):
    """Muñeca con pelo blanco y pezuña de dos dedos más el pulgar."""
    c, t, a, b = g['fin'], g['tt'], g['aa'], g['bb']; w = np.linspace(0, 2 * np.pi, 48, endpoint=False); s = np.linspace(0, 1, 26); per = spl([0, .3, .62, .85, 1], [.080, .088, .092, .076, .030], s); P = np.array([c + t * (q * .185 - .02) + (a * np.cos(w)[:, None] * .80 + b * np.sin(w)[:, None]) * r_ for q, r_ in zip(s, per)]); f = rejilla(26, 48, True); M_ = material_color('PielMano', .8, .1) if 'PielMano' not in bpy.data.materials else bpy.data.materials['PielMano']; o = malla('Mano', P.reshape(-1, 3), f if g['lado'] > 0 else [x[::-1] for x in f], M_); C = np.repeat(np.repeat(a_lineal(srgb('#f0ebe5'))[None, None], 26, 0), 48, 1); ray = (np.abs(s - .22) < .055)[:, None] & (np.sin(w * 1 + 1) > -.2)[None]; C[ray] = a_lineal(srgb('#3a3431')); colores(o, C)
    n = 2600; i, j = RNG.uniform(1, 24, n), RNG.uniform(0, 47, n); p = toma(P.astype(np.float32), j.astype(np.float32), i.astype(np.float32)); ce = c + t * ((i / 25) * .185 - .02)[:, None]; no = nz(p - ce); d = nz(t * 1.0 + no * .5 + RNG.normal(0, .12, (n, 3))); q = np.linspace(0, 1, 4); L = RNG.uniform(.016, .034, n); Q = p[:, None] + d[:, None] * (L[:, None] * q)[..., None]; cc = toma(C.astype(np.float32), j.astype(np.float32), i.astype(np.float32)); pelos('PeloMano', (Q, .0011 * (1 - .8 * q)[None] * np.ones((n, 1))), m['pelo'], np.repeat(cc[:, None], 4, 1))
    def dedo(p0, d, L, r0, ap): x = np.linspace(0, 1, 18); rr = r0 * spl([0, .22, .55, .84, 1], [.80, 1, .97, .70, .05], x); e1 = nz(np.cross(d, a)); e2 = nz(np.cross(e1, d)); V = np.array([p0 + d * L * q + (e2 * np.cos(w)[:, None] * ap + e1 * np.sin(w)[:, None]) * k for q, k in zip(x, rr)]); malla('Pezuna', V.reshape(-1, 3), rejilla(18, 48, True), m['casco'])
    fuera = np.array([g['lado'], 0, 0.]); base = c + t * .115 + fuera * .012
    for q in (1, -1): dedo(base + b * q * .043, nz(t + fuera * .42 + b * q * .08), .225, .068, 1.0)
    dedo(c + t * .075 - fuera * .066 - b * .035, nz(t - fuera * .30 - b * .10), .135, .042, 1.0)
def camiseta(m):
    z = np.concatenate([np.linspace(-.02, -.12, 14), np.linspace(-.135, -1.155, 90)]); w = np.linspace(-180, 180, 200, endpoint=False); P = np.array([torso(w, q, -.006 if q < -.1 else -.006) for q in z]); N = nz(P - np.stack([np.zeros(P.shape[:2]), np.full(P.shape[:2], -.05), P[..., 2]], -1)); P = P + N * (.007 * ruido3(P * [1.6, 1, .5], 8, 12) * suave((-.2 - P[..., 2]) / .3))[..., None]
    # escote redondo: la parte alta se cierra hacia el cuello
    nk = np.array([[.205 * math.sin(math.radians(q)), -.035 - (.225 if abs(q) < 90 else .235) * math.cos(math.radians(q)), -.085 + .115 * (1 - math.cos(math.radians(q))) / 2 * 2] for q in w]); k = 16
    for i in range(k): t = suave(i / k); P[i] = nk * (1 - t) + torso(w, np.full(200, -.155), -.006) * t + np.array([0, 0, .035]) * math.sin(math.pi * i / k)
    o = malla('Camiseta', P.reshape(-1, 3), rejilla(len(z), 200, True), m['camisa']); u = np.linspace(0, 1, 9); d = nz(nk - [0, -.03, -.05]); S = np.stack([nk + [0, 0, .030] * np.ones(3) * (.5 - v) * 1.0 + d * (.004 + .008 * math.sin(math.pi * v)) for v in u], 1); S = np.concatenate([S, S[:1]], 0); r = cinta('Escote', S, m['camisa'], 0, .008, 40); pespunte(np.concatenate([nk, nk[:1]]) + d[list(range(200)) + [0]] * .012 - [0, 0, .028], m['hiloc'], .012, .008, .0009)
def letra_H(m):
    """«H» universitaria con remates, felpa dorada sobre fieltro blanco, pegada al pecho."""
    def pol(e): a, b, t, s, h = .086 + e, .110 + e, .024 + e, .046 + e, .024 + e; X0, X1 = .020 - e, .064 + e; q = [(X0 - .004, b), (.084 + e, b), (.084 + e, b - .040 - 2 * e), (.071 + e, b - .040 - 2 * e), (.071 + e, -b + .040 + 2 * e), (.084 + e, -b + .040 + 2 * e), (.084 + e, -b), (X0 - .004, -b), (X0 - .004, -b + .040 + 2 * e), (.029 - e, -b + .040 + 2 * e), (.029 - e, -.020 - e)]; q2 = [(-x, y) for x, y in q[::-1]]; top = [(-.029 + e, .020 + e), (-.029 + e, b - .040 - 2 * e), (-X0 + .004, b - .040 - 2 * e)]; return q + [(-.029 + e, -.020 - e)] + q2[1:] + []
    def forma(e):
        b = .110 + e; x0, x1, xi, xe, c, re = .018 - e, .084 + e, .030 - e, .071 + e, .021 + e, .036 + e * 2
        d = [(x0, b), (x1, b), (x1, b - re), (xe, b - re), (xe, -b + re), (x1, -b + re), (x1, -b), (x0, -b), (x0, -b + re), (xi, -b + re), (xi, -c), (-xi, -c), (-xi, -b + re), (-x0, -b + re), (-x0, -b), (-x1, -b), (-x1, -b + re), (-xe, -b + re), (-xe, b - re), (-x1, b - re), (-x1, b), (-x0, b), (-x0, b - re), (-xi, b - re), (-xi, c), (xi, c), (xi, b - re), (x0, b - re)]; return np.array(d)
    for e, alto, mt in ((.0095, .006, m['blanco']), (0, .014, m['oro'])): pega(forma(e), (.318, -.292), alto, mt, -2)
def pega(D, centro, alto, m, giro=0):
    """Recorta una forma plana, le da grosor y la posa sobre la lana del pecho."""
    cu = bpy.data.curves.new('Forma', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; s = cu.splines.new('POLY'); s.points.add(len(D) - 1)
    for p, (x, y) in zip(s.points, D): p.co = (x, y, 0, 1)
    s.use_cyclic_u = True; cu.extrude = alto / 2; cu.bevel_depth = .0022; cu.bevel_resolution = 2; o = bpy.data.objects.new('Forma', cu); bpy.context.scene.collection.objects.link(o); posa(o, lambda x, y, h: pecho(x, y, h, centro, giro), alto, m)
def pecho(x, y, h, c, giro):
    g = math.radians(giro); X, Z = c[0] + x * math.cos(g) - y * math.sin(g), c[1] + x * math.sin(g) + y * math.cos(g); f = fi_de_x(X, Z, .03); p = torso(f, Z, .030); n = nz(torso(f, Z, .08) - p); q = p + n * arruga(p[None], np.array([Z]))[0]; return q + n * h
def posa(o, f, alto, m):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .02], cuts=3); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co = f(v.co.x, v.co.y, v.co.z + alto * .5 + .002).tolist()
    me.materials.clear(); me.materials.append(m); q = bpy.data.objects.new('Pegado', me); bpy.context.scene.collection.objects.link(q); return q
def en_manga(g, x, y, h, l0=.30, w0=None):
    """Coordenadas de un parche sobre la cara exterior de la manga."""
    n = len(g['C']); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g['C'], axis=0), axis=1))]); l = l0 * L[-1] - y; i = np.interp(l, L, np.arange(n)); k = g['P'].shape[1]; r = np.interp(i, np.arange(n), g['r']); w = (w0 if w0 is not None else 0) + x / r; j = (w / (2 * np.pi) * k) % k; e = lambda i_, j_: g['P'][int(min(i_, n - 1)), int(j_) % k] * (1 - j_ % 1) + g['P'][int(min(i_, n - 1)), (int(j_) + 1) % k] * (j_ % 1); a = e(i, j) * (1 - i % 1) + e(i + 1, j) * (i % 1); c = np.array([np.interp(i, np.arange(n), g['C'][:, q]) for q in range(3)]) * [g['lado'], 1, 1]; return a + nz(a - c) * h
def parche(g, m, texto, w0):
    def disco(r0, r1, h, mt, k=72):
        u = np.linspace(0, 2 * np.pi, k, endpoint=False); q = [(r0, h * .2), (r0 + (r1 - r0) * .06, h), (r1 - (r1 - r0) * .06, h), (r1, h * .2)] if r0 else [(0, h)] + [(r1 * v, h) for v in np.linspace(.12, .97, 8)] + [(r1, h * .15)]; P = np.array([[en_manga(g, r * math.cos(v), r * math.sin(v), z + .003, .30, w0) for v in u] for r, z in q]); f = rejilla(len(q), k, True); malla('Parche', P.reshape(-1, 3), f if g['lado'] > 0 else f, mt)
    disco(0, .112, .006, m['parche']); disco(.104, .113, .010, m['parche']); disco(.0935, .0985, .009, m['blanco'])
    if texto:
        for off, mt, h in ((0, m['parche2'], .0125),):
            cu = bpy.data.curves.new('T', 'FONT'); cu.body = texto; cu.font = bpy.data.fonts.load(FUENTE); cu.size = float(os.environ.get('LETRA', .062)); cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.offset = off if off else .0009; cu.extrude = .001; cu.resolution_u = 6; o = bpy.data.objects.new('T', cu); bpy.context.scene.collection.objects.link(o); sx = -1 if g['lado'] > 0 else 1
            c, s = math.cos(math.radians(8)), math.sin(math.radians(8)); posa(o, lambda x, y, z, h=h: en_manga(g, SENT * (x * c - y * s), x * s + y * c, h + z * .5, .30, w0), 0, mt)
SENT = -1
FUENTE = os.environ.get('FUENTE', r'C:\Windows\Fonts\segoescb.ttf')
def cuerpo_completo(m=None, poses=('abajo', 'abajo'), abajo=True):
    m = m or telas(); m['parche2'] = mat('TextoP', '#f2efe9', .8, .2); m['blanco2'] = m['blanco']; camiseta(m); chamarra(m); letra_H(m); G_ = []
    for lado, p in zip((1, -1), poses): g = manga(lado, m, p); mano(g, m); G_.append(g)
    parche(G_[0], m, 'English', PW); parche(G_[1], m, '', PW); return m, G_
PW = math.radians(float(os.environ.get('PW', -6)))
def camara_marco(cx, cz, alto, giro=0, px=(700, 900)):
    e = bpy.context.scene; cd = bpy.data.cameras.new('C'); cd.type = 'ORTHO'; cd.ortho_scale = alto if px[1] >= px[0] else alto * px[0] / px[1]; c = bpy.data.objects.new('C', cd); e.collection.objects.link(c); e.camera = c; a = math.radians(giro); ad = Vector((math.sin(a), -math.cos(a), 0)); c.location = ad * 8 + Vector((math.cos(a) * cx, math.sin(a) * cx, cz)); c.rotation_euler = (math.pi / 2, 0, a); e.render.resolution_x, e.render.resolution_y = px; return c
if __name__ == '__main__':
    from armar import *
    ar = sys.argv[sys.argv.index('--') + 1:]; limpia()
    if 'cabeza' in ar: cabeza_completa(EXP[os.environ.get('CARA', 'media')], .5)
    cuerpo_completo(); estudio(); ajustes(700, int(os.environ.get('MU', 10)), transparente=True)
    for g in ar[0].split(','): camara_marco(0, .18 if 'cabeza' in ar else -.45, 2.75 if 'cabeza' in ar else 1.7, float(g), (760, 960) if 'cabeza' in ar else (900, 800)); foto(os.path.join(TR, 'c-%s.png' % g))
