# El decorado: cafetería de día con ventanal, luz cálida y fondo desenfocado. Misma cámara que Zuri. Uso: ANCHO=800 b.sh cafe.py -- <salida.png>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from escena import *
R = np.random.default_rng(12); limpia(); cam = camara(); ajustes(ANCHO, int(os.environ.get('MU', 64)), ALTO); e = bpy.context.scene; e.cycles.max_bounces = 6
raiz = bpy.data.objects.new('Local', None); e.collection.objects.link(raiz); raiz.rotation_euler = (0, 0, math.radians(GIRO)); raiz.location = (0, 0, 0)      # todo el local mira a la cámara: x derecha, y fondo, z arriba
def pon(o): o.parent = raiz; return o
def caja(x0, x1, y0, y1, z0, z1, m, canto=.01):
    V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; o = malla('Caja', V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False)
    if canto: b = o.modifiers.new('b', 'BEVEL'); b.width = canto; b.segments = 2
    return pon(o)
def torno(perf, p, m, n=40): a = np.linspace(0, 2 * np.pi, n, endpoint=False); o = malla('Torno', np.array([[(r * math.cos(w), r * math.sin(w), z) for w in a] for r, z in perf]).reshape(-1, 3), rejilla(len(perf), n, True), m); o.location = p; return pon(o)
def emite(n, c, f): m = bpy.data.materials.new(n); m.use_nodes = True; q = m.node_tree.nodes; q.clear(); o, s = q.new('ShaderNodeOutputMaterial'), q.new('ShaderNodeEmission'); s.inputs[0].default_value = lin(c); s.inputs[1].default_value = f; m.node_tree.links.new(s.outputs[0], o.inputs[0]); return m
def madera(n, c): return moteado(mat(n, c, .45, .4), c, 6, .25)
def luz_l(p, hacia, tam, f, c): luz(en_camara(*p), en_camara(*hacia), tam, f, c)
MARCO, ROBLE, NOGAL, PARED = mat('Marco', '#2f3b36', .5, .3), madera('Roble', '#b98a5a'), madera('Nogal', '#7a5236'), moteado(mat('Pared', '#d8b893', .9, .1), '#d8b893', 3, .10)
# --- calle, vista por el ventanal ---
caja(-6, 4, 19, 19.1, -3, 6, emite('Cielo', '#dfeaf2', 1.05), 0); caja(-4.6, -1.9, 15.5, 15.6, -3, 2.0, emite('Edificio', '#d9c3a6', .72), 0); caja(-1.6, .9, 16.5, 16.6, -3, 1.2, emite('Edificio2', '#c9ab93', .70), 0)
for i in range(4):
    for j in range(5): caja(-4.3 + i * .62, -3.98 + i * .62, 15.3, 15.4, -1.6 + j * .72, -1.15 + j * .72, emite('Vent', '#8fa7b4', .62), 0)
hojas = [emite('Hoja%d' % i, c, f) for i, (c, f) in enumerate((('#5f8f4e', .60), ('#86ad5c', .78), ('#3f6f43', .48), ('#b5c978', .92)))]
for cx, cz, ra, n in ((-2.55, 1.75, 1.15, 90), (-.55, 1.25, 1.05, 80), (.7, 2.0, .9, 50)):
    for _ in range(n): d = R.normal(0, .5, 3); q = R.uniform(.12, .30) * ra; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=q, location=(cx + d[0] * ra, 12.5 + d[1], cz + d[2] * ra * .8)); o = bpy.context.object; o.data.materials.append(hojas[int(R.integers(0, 4))]); pon(o)
for x in (-2.5, -.6): caja(x - .07, x + .07, 12.4, 12.6, -3, 1.2, emite('Tronco', '#6f5743', .45), 0)
caja(-6, 4, 11, 19, -3.1, -1.35, emite('Acera', '#cfc3b2', .80), 0)
# --- pared del fondo y ventanal ---
Y = 7.0; caja(.62, 4, Y, Y + .2, -3, 5, PARED, 0); caja(-5, .62, Y, Y + .2, -3, -.95, PARED, 0); caja(-5, .62, Y - .25, Y + .1, -.98, -.88, ROBLE)
for x in (-3.3, -2.25, -1.18, -.12, .60): caja(x - .035, x + .035, Y - .02, Y + .10, -.9, 4, MARCO)
for q in (1.62, 1.68): caja(-5, .62, Y - .02, Y + .10, q - .03, q + .03, MARCO)
caja(-5, 5, 0, Y, -2.72, -2.6, madera('Piso', '#a57c55'), 0)
# --- repisas con plantas, tazas y libros ---
def maceta(x, y, z, s, m, tipo=0):
    torno([(0, 0), (.09 * s, 0), (.125 * s, .20 * s), (.115 * s, .20 * s), (.10 * s, .17 * s), (0, .17 * s)], (x, y, z), m)
    for k in range(26 if tipo == 0 else 34):
        a, L = R.uniform(0, 6.28), R.uniform(.20, .46) * s; t = np.linspace(0, 1, 8)[:, None]; cae = (.25 if tipo == 0 else 1.5) * R.uniform(.5, 1.2); d = np.array([math.cos(a), math.sin(a), 0]); P = np.array([0, 0, .17 * s]) + d * t * L * R.uniform(.4, .95) + np.array([0, 0, 1.]) * (t * L * 1.05 - cae * t ** 2 * L); w = np.cross(d, [0, 0, 1.]); an = np.sin(t * np.pi) ** .7 * .035 * s; V = np.concatenate([P - w * an, P + w * an], 0); o = malla('Hoja', V, [(i, i + 1, i + 9, i + 8) for i in range(7)], VERDES[k % 3]); o.location = (x, y, z); pon(o)
VERDES = [mat('V%d' % i, c, .5, .3) for i, c in enumerate(('#5d8a4a', '#7ea85a', '#3f6d3f'))]; TIERRA, BLANCO_, AZULM = mat('Barro', '#c07a4f', .8, .1), mat('Losa', '#ece6dc', .35, .4), mat('LosaA', '#4a6f95', .4, .4)
for z in (.22, 1.12): caja(.80, 3.2, Y - .42, Y - .02, z - .05, z, NOGAL); [caja(x - .02, x + .02, Y - .36, Y - .04, z - .20, z - .05, MARCO) for x in (1.0, 1.75)]
maceta(1.02, Y - .22, 1.12, 1.25, BLANCO_, 1); maceta(1.62, Y - .22, .22, 1.15, TIERRA)
for x in (1.42, 1.66): torno([(0, 0), (.075, 0), (.09, .16), (.08, .16), (.07, .02), (0, .02)], (x, Y - .22, 1.12), AZULM if x > 1.5 else BLANCO_)
x = .92
for c, h in zip(('#a8493d', '#d9a441', '#4a6f95', '#e6dcc6', '#5d7a4a'), (.34, .30, .37, .32, .35)): caja(x, x + .065, Y - .34, Y - .10, .22, .22 + h, mat('Lib', c, .7, .2), .004); x += .072
caja(1.15, 1.80, Y - .03, Y - .005, 1.95, 2.80, mat('Cuadro', '#f0e8da', .8, .1), .004); caja(1.27, 1.68, Y - .05, Y - .03, 2.08, 2.66, mat('Cuadro2', '#c46a45', .8, .1), .004)
# --- mesas y sillas ---
def mesa(x, y, z, r): torno([(0, 0), (r, 0), (r, .05), (0, .05)], (x, y, z), ROBLE, 60); torno([(.035, -1.6), (.035, 0)], (x, y, z), MARCO, 16)
def silla(x, y, z, m):
    for q in (-.19, .19): caja(x + q - .018, x + q + .018, y - .018, y + .018, z - 1.4, z + .62, MARCO)
    caja(x - .21, x + .21, y - .02, y + .02, z + .36, z + .62, m, .02); caja(x - .22, x + .22, y - .42, y + .02, z - .06, z, m, .02)
mesa(-1.35, 4.6, -1.18, .55); silla(-.62, 5.2, -1.15, NOGAL); silla(-2.0, 5.3, -1.15, NOGAL); mesa(1.45, 3.9, -1.12, .50); silla(1.95, 4.9, -1.10, NOGAL); maceta(-1.45, 4.6, -1.13, .75, BLANCO_); torno([(0, 0), (.075, 0), (.09, .16), (.08, .16), (.07, .02), (0, .02)], (-1.10, 4.45, -1.13), TIERRA); torno([(0, 0), (.075, 0), (.09, .16), (.08, .16), (.07, .02), (0, .02)], (1.30, 3.8, -1.07), AZULM)
# --- lámparas y guirnalda ---
FOCO = emite('Foco', '#ffd9a0', 9)
for x, y, z in ((1.02, 4.4, 1.72), (-1.15, 5.4, 1.98), (1.75, 5.8, 1.50)):
    torno([(.03, .26), (.05, .24), (.20, .02), (.21, 0), (.195, .005), (.04, .22)], (x, y, z), MARCO); torno([(0, -.07), (.045, -.05), (.06, 0), (.045, .05), (0, .07)], (x, y, z + .03), FOCO, 20); caja(x - .008, x + .008, y - .008, y + .008, z + .25, 5, MARCO, 0)
for i in range(13): t = i / 12; torno([(0, -.03), (.022, 0), (0, .03)], (-2.4 + 3.0 * t, 6.4, 1.74 - .22 * math.sin(math.pi * (t * 2 % 1))), emite('Led', '#ffcf8a', 7), 12)
# --- luz ---
luz_l((-2.4, 9.0, 3.2), (-.6, 3, -1), 3.0, 900, '#fff0d8'); luz_l((-1.5, 1.0, 3.4), (.8, 6, .2), 2.5, 260, '#ffedd2'); luz_l((2.8, 2.0, 2.6), (1.4, 7, .6), 1.8, 130, '#ffdcb0'); mundo('#fff1de', .34)
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = DIST; cam.data.dof.aperture_fstop = float(os.environ.get('F', .42)); cam.data.dof.aperture_blades = 0
foto(os.path.abspath(sys.argv[sys.argv.index('--') + 1]))
