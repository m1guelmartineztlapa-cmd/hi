# Zuri en calidad de cine: pelo de verdad, tela, ojos con profundidad y su cabina de radio de noche. Se renderiza en Blender (Cycles)
# y la app usa las imágenes por capas. Personaje propio de «hi», hecho 100 % por código.
# Uso: LADO=480 MUESTRAS=48 blender --background --python zuri_cine.py -- salida.png
import os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cine import *
from mathutils import Matrix

BLANCO, NEGRO, HOCICO, ROSA = lin('#efe9e4'), lin('#15121a'), lin('#83757f'), lin('#c98f98')
PARP = [float(x) for x in os.environ.get('PARP', '0.11,0.11').split(',')]          # 0 abierto … 1 cerrado
BOCA = os.environ.get('BOCA', 'media')
FORMA = {'media': (0.215, 0.010, 0.012, 0.066, 0.012, 0.0), 'sonrisa': (0.265, 0.020, 0.105, 0.085, 0.040, 0.030), 'risa': (0.275, 0.028, 0.170, 0.075, 0.050, 0.0),
         'abierta': (0.180, 0.026, 0.120, 0.020, 0.0, 0.0), 'o': (0.095, 0.050, 0.070, 0.0, 0.0, 0.0), 'e': (0.215, 0.018, 0.062, 0.032, 0.006, 0.0),
         'poco': (0.190, 0.018, 0.050, 0.030, 0.004, 0.012), 'duda': (0.185, 0.010, 0.012, -0.022, 0.0, -0.045)}[BOCA]
FORMA = (FORMA[0] * 0.82, *FORMA[1:])                                                                 # el hocico es más fino: la boca también


# ---------- Materiales con textura ----------
ROPA = os.environ.get('ROPA', 'nada')
_c = {'nada': ('#efe9e4',) * 4, 'varsity': ('#1d5a48', '#efe4cf', '#efe4cf', '#efe4cf'), 'blazer': ('#7a2036', '#5e1729', '#efe4cf', '#efe4cf'), 'mezclilla': ('#35557f', '#35557f', '#f0ebe2', '#d9a34a')}[ROPA]
TELA, PUNO, INTERIOR, CORDON = tela('Chaqueta', _c[0]), tela('Puno', _c[1]), tela('Interior', _c[2]), tela('Cordon', _c[3])
MANGA = tela('Manga', '#efe4cf') if ROPA == 'varsity' else TELA
relieve(PUNO, 'onda', 26, 0.9, 0.02)
PEZ = relieve(mat('Pezuna', '#1d1a22', 0.32, 0.5), 'ruido', 14, 0.25, 0.01, (1, 1, 6))
LAB = mat('BocaDentro', '#3c0d16', 0.5, 0.4); LENG = relieve(mat('Lengua', '#c9525f', 0.38, 0.5), 'ruido', 60, 0.3, 0.004); DIENTE = mat('Diente', '#e6dac4', 0.30, 0.4)
LENG.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0.3
PIEL = mat('ParpadoPiel', '#cfc2bc', 0.6, 0.3); relieve(PIEL, 'ruido', 70, 0.35, 0.004); PEST = mat('Pest', '#0b090d', 0.4, 0.4)


def ojo_mat(r):
    m = bpy.data.materials.new('Ojo'); m.use_nodes = True; n, l, p = nodos(m)
    tc, sx = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sx.inputs[0])
    def mate(op, a, b=None):
        k = n.new('ShaderNodeMath'); k.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): k.inputs[i].default_value = v
            else: l.new(v, k.inputs[i])
        return k.outputs[0]
    rad = mate('DIVIDE', mate('SQRT', mate('ADD', mate('MULTIPLY', sx.outputs[0], sx.outputs[0]), mate('MULTIPLY', sx.outputs[2], sx.outputs[2]))), r * 0.62)
    ang = mate('ARCTAN2', sx.outputs[0], sx.outputs[2]); cv = n.new('ShaderNodeCombineXYZ')
    l.new(mate('MULTIPLY', ang, 7.0), cv.inputs[0]); l.new(mate('MULTIPLY', rad, 1.2), cv.inputs[1])
    ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.4; ns.inputs['Detail'].default_value = 5; l.new(cv.outputs[0], ns.inputs['Vector'])
    base = n.new('ShaderNodeValToRGB'); e = base.color_ramp.elements
    for pos, c in ((0.0, '#040304'), (0.42, '#040304'), (0.47, '#2e1606'), (0.66, '#8f5520'), (0.84, '#6a3a14'), (0.93, '#2a1206'), (1.0, '#efe6de')):
        k = e[0] if pos == 0 else (e[len(e) - 1] if pos == 1.0 else e.new(pos)); k.color = lin(c)
    base.color_ramp.elements[-1].position = 0.985; l.new(rad, base.inputs[0])
    fib = n.new('ShaderNodeMix'); fib.data_type = 'RGBA'; fib.blend_type = 'OVERLAY'; fib.inputs[0].default_value = 0.75
    l.new(base.outputs[0], fib.inputs[6]); l.new(ns.outputs[0], fib.inputs[7]); 
    lim = n.new('ShaderNodeMix'); lim.data_type = 'RGBA'; l.new(mate('LESS_THAN', rad, 0.97), lim.inputs[0]); l.new(base.outputs[0], lim.inputs[6]); l.new(fib.outputs[2], lim.inputs[7])
    l.new(lim.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = 0.35; p.inputs['Subsurface Weight'].default_value = 0.08
    p.inputs['Coat Weight'].default_value = 1; p.inputs['Coat Roughness'].default_value = 0.015; p.inputs['Coat IOR'].default_value = 1.5
    return m


# ---------- Cabeza ----------
OR, ABRE = 0.176, FORMA[2] if FORMA[2] > 0.03 else 0.0
OJOS = {'I': Vector((0.258, -0.352, 2.090)), 'D': Vector((-0.258, -0.352, 2.090))}
CAM = HI((CAMX, -7.5, 1.85))
MIRA = {l: (math.degrees(math.asin((c.z - CAM.z) / (CAM - c).length)), math.degrees(math.atan2(CAM.x - c.x, c.y - CAM.y))) for l, c in OJOS.items()}   # los dos ojos apuntan al mismo sitio: tú
pz = [esfera('p', (0, 0.10, 2.10), (0.535, 0.56, 0.58)), esfera('p', (0, 0.02, 1.82), (0.415, 0.46, 0.38)), esfera('p', (0.23, -0.02, 1.76), (0.215, 0.27, 0.23)), esfera('p', (-0.23, -0.02, 1.76), (0.215, 0.27, 0.23)),
      esfera('p', (0, -0.50, 1.77), (0.205, 0.52, 0.240), rot=(-17, 0, 0)), esfera('p', (0, -0.93, 1.585), (0.285, 0.235, 0.200), rot=(-10, 0, 0)), esfera('p', (0, -0.85, 1.420 - ABRE * 0.75), (0.235, 0.235, 0.135), rot=(-6, 0, 0)), esfera('p', (0, -0.50, 1.52 - ABRE * 0.4), (0.215, 0.42, 0.17)),
      esfera('p', (0.135, -1.065, 1.665), (0.120, 0.095, 0.095)), esfera('p', (-0.135, -1.065, 1.665), (0.120, 0.095, 0.095)), esfera('p', (0, -0.38, 2.02), (0.110, 0.34, 0.16), rot=(-26, 0, 0))]
for s in (1, -1):
    pz.append(tubo('p', [((0.12 * s, -0.49, 2.335), 0.050), ((0.27 * s, -0.525, 2.350), 0.074), ((0.45 * s, -0.33, 2.29), 0.050)]))
    pz.append(tubo('p', [((0.17 * s, -0.56, 1.865), 0.040), ((0.33 * s, -0.43, 1.880), 0.072), ((0.46 * s, -0.14, 1.93), 0.055)]))      # pómulo      # arco de la ceja: da carácter
    pz.append(esfera('p', OJOS['I' if s > 0 else 'D'], (OR * 1.16, OR * 0.98, OR * 1.20)))                                                # carne alrededor del ojo
cab = juntar(pz, 'Cab'); fundir(cab, 0.014, 22, 10 ** 9)
lisa = BVHTree.FromObject(cab, bpy.context.evaluated_depsgraph_get())


def restar(cutter):
    bpy.context.view_layer.update()
    modif(cab, 'BOOLEAN', operation='DIFFERENCE', object=cutter, solver='EXACT'); bpy.data.objects.remove(cutter)


for c in OJOS.values():
    sx = 1 if c.x > 0 else -1
    restar(esfera('hueco', c + Vector((0.030 * sx, -0.17, -0.012)), (0.170, 0.20, 0.158), rot=(0, 9 * sx, 0)))
    restar(esfera('cuenca', c, (OR * 1.015,) * 3))
Z0, cont = 1.505, curva(*FORMA)
NAR = []
for s in (1, -1):
    q = lisa.ray_cast(Vector((0.135 * s, -4, 1.675)), Vector((0, 1, 0)))[0]; NAR.append((q, s)); restar(esfera('n', q, (0.050, 0.075, 0.029), rot=(0, 28 * s, 0)))


def en_nariz(p):
    k = 9.0
    for q, s in NAR:
        d = p - q; g = math.radians(28 * s); x, z = d.x * math.cos(g) - d.z * math.sin(g), d.x * math.sin(g) + d.z * math.cos(g); k = min(k, math.hypot(x / 0.050, z / 0.029) if d.y < 0.12 else 9.0)
    return k




def lamina(nombre, pts, y0, y1):
    me = bpy.data.meshes.new(nombre); k = len(pts)
    me.from_pydata([(x, y0, Z0 + z) for x, z in pts] + [(x * 0.92, y1, Z0 + z * 0.92) for x, z in pts], [], [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)])
    o = bpy.data.objects.new(nombre, me); esc.collection.objects.link(o); activar(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return o


frente = min(lisa.ray_cast(Vector((x, -4, Z0 + z)), Vector((0, 1, 0)))[0].y for x, z in cont)
hondo = 0.42 if FORMA[2] > 0.03 else 0.0
fondo_y = (lambda x, z: lisa.ray_cast(Vector((x, -4, Z0 + z)), Vector((0, 1, 0)))[0].y)
if hondo:
    restar(lamina('corte', cont, -1.6, -0.42))
else:                                                                                                   # boca cerrada: un pliegue que sigue la cara
    restar(tubo('pliegue', [((x, fondo_y(x, z) - 0.002, Z0 + z), 0.017) for x, z in cont[:N // 2 + 1]]))
modif(cab, 'REMESH', mode='VOXEL', voxel_size=0.0085); modif(cab, 'SMOOTH', factor=0.5, iterations=5); modif(cab, 'DECIMATE', ratio=0.30); activar(cab); bpy.ops.object.shade_smooth()

EJE_A, EJE_B = Vector((0, -1.30, 1.50)), Vector((0, 0.80, 2.45)); _a = (EJE_B - EJE_A).normalized(); _v = _a.cross(Vector((1, 0, 0)))


def suave(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def hocico(p):
    h = p - Vector((0, -1.00, 1.535)); return suave((0.385 - math.sqrt(h.x ** 2 * 0.85 + h.y ** 2 * 0.9 + h.z ** 2 * 1.05) + 0.018 * math.sin(abs(p.x) * 31) * math.sin(p.z * 27)) / 0.11)


def rayas(p, n=None):
    p = Vector((abs(p.x), p.y, p.z)); d = p - EJE_A; largo = d.dot(_a); ang = math.atan2(d.x, d.dot(_v))
    fase = ang * 13.0 + 0.95 * math.sin(largo * 3.6 + 0.4) + 0.5 * math.sin(p.z * 6.0 + p.x * 2.4) + 0.10 * math.sin(p.z * 34 + p.y * 21)
    negro = suave((math.cos(fase) + 0.10 - 0.50 * suave((0.95 - largo) / 0.6)) / 0.14 + 0.5)
    for c in OJOS.values():
        q = p - c; k = math.sqrt(q.x ** 2 + (q.z / 1.10) ** 2 + (q.y * 0.4) ** 2); negro = max(negro * suave((k - 0.205) / 0.030) * (1 - 0.9 * suave((0.300 - math.hypot(q.x * 0.9, q.z - 0.02)) / 0.05 + 1.6) * (q.z > 0.05) * suave((abs(p.x) - 0.09) / 0.04)), 0.9 * suave((0.188 - k) / 0.012))   # borde oscuro del ojo, aro claro y luego rayas
    col = mezcla(mezcla(mezcla(BLANCO, lin('#cdbfb2'), suave((1.95 - p.z) / 0.5) * 0.55), lin('#8f7d72'), 0.75 * suave((0.62 - math.sqrt(p.x ** 2 + (p.y + 1.0) ** 2 + (p.z - 1.535) ** 2)) / 0.20)), NEGRO, negro)
    col = mezcla(col, HOCICO, hocico(p)); col = mezcla(col, lin('#0b080c'), suave((1.12 - en_nariz(p)) / 0.2))
    if p.y < -0.46 and -FORMA[2] - 0.09 < p.z - Z0 < 0.09 and abs(p.x) < FORMA[0] * 0.97:
        q = lisa.ray_cast(Vector((p.x, -4, p.z)), Vector((0, 1, 0)))[0]
        if q and p.y - q.y > 0.028 and hondo:
            return lin('#3c0d16')
    if not hondo and p.y < -0.6 and abs(p.x) < FORMA[0] * 1.05:
        col = mezcla(col, lin('#1a0f14'), suave((0.026 - min(math.hypot(p.x - x, p.z - Z0 - z) for x, z in cont[:N // 2 + 1])) / 0.014))
    return col


T('cabeza'); pintar_fino(cab, 'Pelaje', rayas, 0.62, 0.3, int(os.environ.get('TEX', 1024))); T('pintada'); relieve(cab.data.materials[0], 'ruido', 85, 0.35, 0.004)


# ---------- Pelo ----------
def ceja_z(c, u): return c.z + 0.262 + 0.046 * math.sin(math.pi * u * 0.92) - 0.034 * u ** 3               # arco sereno, igual en los dos lados


def zona_cara(p):
    w = 1 - hocico(p) * 1.15
    for c in OJOS.values():
        q = p - c; w = min(w, suave((math.sqrt(q.x ** 2 + (q.z / 1.10) ** 2 + (q.y * 0.4) ** 2) - 0.183) / 0.045))
    if p.y < -0.15:
        for c in OJOS.values():
            u = ((p.x - c.x) * (1 if c.x > 0 else -1) + 0.135) / 0.310
            if -0.05 < u < 1.05: w = min(w, suave((abs(p.z - ceja_z(c, u)) - 0.012) / 0.024))
    largo = 0.62 + 0.38 * suave((1.98 - p.z) / 0.30) * suave((p.y + 0.62) / 0.25)
    largo *= 1 - 0.45 * suave((0.27 - abs(p.x)) / 0.08) * suave((-0.38 - p.y) / 0.12)                  # corto en el puente: no tapa los ojos
    return max(0.0, w) * largo


T('antes de pelo'); pelo(cab, 16000, 0.013, 0.085, (0, 0.2, 0.3), lambda p: hocico(p) * suave((min(math.hypot(p.x - x, p.z - Z0 - z) for x, z in cont) - 0.010) / 0.02 if p.y < -0.5 else 1.0) * suave((en_nariz(p) - 1.05) / 0.2), 10, seed=21)   # terciopelo del hocico
pelo(cab, 30000, 0.046, 0.15, (0, 0.30, 0.62), zona_cara, 14)

# Nariz, dientes, lengua y bigotes
if hondo:
    w = FORMA[0]; arriba = [(x, z) for x, z in cont[:N // 2 + 1]]
    for i in range(10):
        u = (i + 0.5) / 10; x = (2 * u - 1) * w * 0.92; z = min(arriba, key=lambda q: abs(q[0] - x))[1]
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, fondo_y(x, z) + 0.098, Z0 + z - 0.004)); t = bpy.context.active_object
        t.scale = (w * 0.222, 0.050, 0.074 if 2 < i < 7 else 0.066); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); t.rotation_euler = (0, 0, math.atan2(fondo_y(x + 0.02, z) - fondo_y(x - 0.02, z), 0.04)); modif(t, 'BEVEL', width=0.019, segments=5); t.data.materials.append(DIENTE); bpy.ops.object.shade_smooth()
    esfera('Lengua', (0, fondo_y(0, 0) + 0.19, Z0 + min(z for _, z in cont) + 0.012), (w * 0.55, 0.17, 0.040), 32, 16, LENG, (8, 0, 0))

# ---------- Ojos y párpados ----------
OM = ojo_mat(OR); TAPA = mat('Tapa', '#84746f', 0.62, 0.22); relieve(TAPA, 'ruido', 70, 0.45, 0.005)                                               # párpado un poco más oscuro que la cara: cerrado se lee como ojo
for (l, c), cierra in zip(OJOS.items(), PARP):
    s = 1 if l == 'I' else -1
    o = esfera('Globo' + l, (0, 0, 0), (OR,) * 3, 96, 64, OM); bpy.ops.object.transform_apply(scale=True); o.location = c; o.rotation_euler = (math.radians(-MIRA[l][0]), 0, math.radians(MIRA[l][1]))
    pa = vacio('Pa' + l, c); g = -48 + 100 * cierra
    t = esfera('Tapa' + l, (0, 0, 0), (OR + 0.012,) * 3, 64, 48, TAPA); cortar(t, (0, 0, 0), (0, 0, -1)); modif(t, 'SOLIDIFY', thickness=0.020, offset=1); modif(t, 'BEVEL', width=0.007, segments=3); bpy.ops.object.shade_smooth(); t.parent = pa
    pts = [((math.cos(a) * (OR + 0.026), math.sin(a) * (OR + 0.026), -0.004), 0.006 + 0.010 * math.sin(math.pi * k / 16)) for k in range(17) for a in (math.radians(-165 + 150 * k / 16),)]
    tubo('Linea' + l, pts, PEST).parent = pa
    for k in range(9):                                                                                 # pestañas sueltas, más largas hacia fuera
        a = math.radians((-78 + 7.5 * k) if s > 0 else (-102 - 7.5 * k)); q = Vector((math.cos(a), math.sin(a), 0)); L = 0.014 + 0.0040 * k
        tubo('Pe', [(q * (OR + 0.026), 0.0065), (q * (OR + 0.026 + L * 0.6) + Vector((0.01 * s, 0, 0.002)), 0.0045), (q * (OR + 0.026 + L) + Vector((0.025 * s, 0, L * 0.55)), 0.0008)], PEST).parent = pa
    pa.rotation_euler = (math.radians(g), 0, math.radians(7 * s))
    ba = vacio('Ba' + l, c); t = esfera('Bajo' + l, (0, 0, 0), (OR + 0.010,) * 3, 64, 48, PIEL); cortar(t, (0, 0, 0), (0, 0, 1)); modif(t, 'SOLIDIFY', thickness=0.016, offset=1); bpy.ops.object.shade_smooth(); t.parent = ba; ba.rotation_euler = (math.radians(33), 0, math.radians(7 * s))

# ---------- Orejas ----------
for s in (1, -1):
    o = esfera('Hoja', (0, 0, 0.27), (0.155, 0.085, 0.31), 64, 48)
    for v in o.data.vertices:
        t = max(0.0, (v.co.z - 0.14) / 0.45); v.co.x *= 1 - 0.60 * t ** 1.8
        if v.co.y < 0:
            v.co.y = v.co.y * 0.25 + 0.062 * (1 - min(1, abs(v.co.x) / (0.150 * (1 - 0.6 * t ** 1.8))) ** 2)
    dentro = lambda p: p.y < 0.051 * math.sqrt(max(0.0, 1 - (p.x / 0.155) ** 2 - ((p.z - 0.27) / 0.31) ** 2)) + 0.004
    pintar_fino(o, 'Oreja', lambda p, n: mezcla(mezcla(BLANCO, NEGRO, max(suave((p.z - 0.43) / 0.04), suave((math.sin(p.z * 30) - 0.5) / 0.3) * (not dentro(p)))), ROSA, suave((0.100 - math.sqrt(p.x ** 2 + ((p.z - 0.25) * 0.44) ** 2)) / 0.03) * dentro(p)), 0.65, 0.25, 384)
    pelo(o, 2600, 0.034, 0.18, (0, 0.25, 0.9), lambda p: 0.0 if dentro(p) and (p.x / 0.105) ** 2 + ((p.z - 0.25) / 0.235) ** 2 < 1 else 1.0, 12, seed=5)
    o.location = (0.33 * s, 0.17, 2.50); o.rotation_euler = (math.radians(-4), math.radians(29 * s), math.radians(-24 * s))

# ---------- Crin: mechones con pelo ----------
CRIN = os.environ.get('CRIN', 'atras'); PLATA = lin('#b9b3b4'); cen, puas = Vector((0, 0.10, 2.04)), []
for i, a in enumerate(range(64 if CRIN == 'atras' else 72, 216, 9)):                                        # crin corta de cebra adulta, desde la frente hasta la nuca
    d = Vector((0, -math.cos(math.radians(a)), math.sin(math.radians(a)))); b = (lisa.ray_cast(cen + d * 3, -d)[0] or cen + d * 0.6) - d * 0.02; sube = math.sin(math.radians(max(0, min(180, (a - 58) * 1.25))))
    if CRIN == 'atras':                                                                                 # peinada hacia atrás, con raya a un lado
        for dx, k in ((-0.17, 0.60), (-0.085, 0.86), (0.0, 1.0), (0.085, 0.86), (0.17, 0.60)):
            alto = (0.26 + 0.14 * sube) * k; pu = (d * 1.25 + Vector((dx * 0.8, 0.62, 0.0))).normalized(); bb = b + Vector((dx, 0, -abs(dx) * 0.22)); puas.append(tubo('c', [(bb - d * 0.05, 0.075 * k + 0.01), (bb + pu * alto * 0.6 + d * 0.050, 0.078 * k + 0.012), (bb + pu * alto * 1.35, 0.018)]))
    else:                                                                                               # cepillo natural, recto
        alto = 0.17 + 0.12 * sube; pu = (d + Vector((R.uniform(-0.04, 0.04), 0.22, 0))).normalized(); puas.append(tubo('c', [(b - d * 0.06, 0.080), (b + pu * alto * 0.6, 0.074), (b + pu * alto, 0.034)]))
crin = juntar(puas, 'Crin'); fundir(crin, 0.014, 2, 10 ** 9)
modif(crin, 'DECIMATE', ratio=0.5); pintar_fino(crin, 'CrinM', lambda p, n: mezcla(NEGRO, BLANCO if p.y > 0.05 else PLATA, suave((math.sin(math.atan2(p.z - 2.0, p.y - 0.1) * 13 + 0.8) - 0.45) / 0.2 + 0.5) if p.y > -0.02 else 0.9 * suave((abs(p.x) - 0.150) / 0.04)), 0.45, 0.4, 512)
pelo(crin, 24000, 0.075, 0.15, (0, 0.30, 0.85) if CRIN == 'atras' else (0, 0.25, 0.55), None, 12, 0.012, 3)

# ---------- Cejas y gafas: aquí está el carácter ----------
CEJA = mat('Ceja', '#15121a', 0.6, 0.2)
for l, c in OJOS.items():
    s = 1 if l == 'I' else -1
    pts = []
    for k in range(9):
        u = k / 8; x = c.x + s * (-0.135 + 0.310 * u); z = ceja_z(c, u); q = lisa.ray_cast(Vector((x, -4, z)), Vector((0, 1, 0)))[0]
        pts.append(((x, q.y - 0.012, z), 0.005 + 0.010 * math.sin(math.pi * min(1, 0.22 + u * 0.80))))
    ce = tubo('Ceja', pts, CEJA); pelo(ce, 900, 0.019, 0.11, (0.95 * s, -0.08, 0.10), None, 8, seed=31)
if os.environ.get('GAFAS', '0') == '1':
    CAREY = mat('Carey', '#4a2412', 0.18, 0.6); n_, l_, p_ = nodos(CAREY); tx = n_.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 7; rp = n_.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position, e[1].position = 0.42, 0.62; e[0].color, e[1].color = lin('#1c0c07'), lin('#9a5520')
    tc_ = n_.new('ShaderNodeTexCoord'); l_.new(tc_.outputs['Object'], tx.inputs['Vector']); l_.new(tx.outputs[0], rp.inputs[0]); l_.new(rp.outputs[0], p_.inputs['Base Color']); p_.inputs['Coat Weight'].default_value = 0.8
    for s in (1, -1):
        cx, cz, aro = 0.262 * s, 2.060, []; FR = lambda x: 0.105 * max(0, (s * (x - cx) + 0.205) / 0.41) ** 1.6
        Y0 = min(lisa.ray_cast(Vector((cx + 0.205 * math.cos(g), -4, cz + 0.165 * math.sin(g))), Vector((0, 1, 0)))[0].y - FR(cx + 0.205 * math.cos(g)) for g in [k * math.pi / 12 for k in range(24)]) - 0.045
        for k in range(41):
            a = 2 * math.pi * k / 40; ca, sa = math.cos(a), math.sin(a); x = math.copysign(abs(ca) ** 0.72, ca) * 0.205; z = math.copysign(abs(sa) ** 0.78, sa) * (0.165 if sa > 0 else 0.170); fuera = max(0, s * x + 0.205) / 0.41
            aro.append(((cx + x, Y0 + 0.105 * fuera ** 1.6, cz + z), 0.0155 + 0.006 * max(0, sa)))
        tubo('Gafas', aro, CAREY); tubo('Patilla', [((s * 0.462, Y0 + 0.10, 2.10), 0.017), ((s * 0.56, -0.40, 2.12), 0.014), ((s * 0.625, -0.02, 2.12), 0.012)], CAREY)
    tubo('Puente', [((-0.062, Y0, 2.095), 0.016), ((0, Y0 - 0.020, 2.122), 0.018), ((0.062, Y0, 2.095), 0.016)], CAREY)

T('crin')
# ---------- Audífonos de locutora ----------
CREMA, ALM = relieve(mat('Crema', '#e9dcc3', 0.38, 0.5), 'ruido', 120, 0.08, 0.002), relieve(mat('Almohadilla', '#2a1d1a', 0.55, 0.4), 'ruido', 50, 0.4, 0.004); MOS = mat('Mostaza', '#d98a17', 0.35, 0.5)
tubo('Diadema', [((math.cos(a) * 0.600, 0.10, 2.13 + math.sin(a) * 0.70), 0.040) for a in [math.pi * k / 12 for k in range(13)]], CREMA)
for s in (1, -1):
    e = vacio('Aud', (0.555 * s, 0.10, 2.10)); e.rotation_euler = (0, math.radians(90 * s), 0)
    for n_, pos, rr, m in (('Alm', 0.0, (0.185, 0.215, 0.075), ALM), ('Copa', 0.055, (0.165, 0.195, 0.085), CREMA), ('Tapa', 0.118, (0.105, 0.125, 0.030), MOS)):
        o = esfera(n_, (0, 0, pos), rr, 48, 24, m); o.parent = e


CABEZA = list(esc.objects); _k = vacio('Cabeza', PIVOTE + BAJA); _k.scale = (CAB,) * 3; _k.rotation_euler = (0, 0, math.radians(GIRO))
for o in CABEZA:
    if not o.parent: o.parent = _k; o.matrix_parent_inverse = Matrix.Translation(-PIVOTE)

# ---------- Cuello, sudadera y brazos ----------
# Cuerpo de una pieza, con su propio pelaje: cuello, hombros, pecho y barriga clara.
def rayado(fase, p, ancho=0.10):
    x = abs(p.x); return suave((math.cos(fase + 0.35 * math.sin(x * 9 + p.z * 5) + 0.12 * math.sin(p.z * 37 + x * 23)) - ancho) / 0.22 + 0.5)


def piel_cuerpo(p, n=None):
    a = math.atan2(p.x, -(p.y - 0.12)); negro = rayado(p.z * 19.5 + 1.5 * math.cos(a) * suave((1.05 - p.z) / 0.3), p)
    barriga = suave((1.0 - math.sqrt((p.x / 0.21) ** 2 + ((p.z + 0.14) / 0.58) ** 2)) / 0.22) * (p.y < 0.05)
    return mezcla(mezcla(BLANCO, lin('#e2d3c4'), barriga * 0.7), NEGRO, negro * (1 - barriga))


cue = juntar([esfera('b', (0, 0.13, -0.22), (0.47, 0.39, 0.62)), esfera('b', (0, 0.11, 0.38), (0.375, 0.31, 0.44)), esfera('b', (0.245, 0.12, 0.62), (0.165, 0.17, 0.17)), esfera('b', (-0.245, 0.12, 0.62), (0.165, 0.17, 0.17)),
              tubo('b', [((0, 0.13, 0.55), 0.30), ((0, 0.13, 0.85), 0.235), ((0, 0.12, 1.15), 0.215), ((0, 0.10, 1.45), 0.235), ((0, 0.12, 1.62), 0.23)])], 'Cuerpo')
fundir(cue, 0.016, 14, 10 ** 9); activar(cue); bpy.ops.object.shade_smooth()
pintar_fino(cue, 'CuerpoM', piel_cuerpo, 0.65, 0.2, int(os.environ.get('TEX', 1024))); pelo(cue, 26000, 0.050, 0.15, (0, -0.05, -0.75), None, 12, seed=9)


def brazo_pelo(hombro, codo, mano):
    h, c, m = Vector(hombro), Vector(codo), Vector(mano); u = (m - c).normalized()
    def tramo(p0, p1, r0, r1, desde):
        d = (p1 - p0).normalized(); o = tubo('Brazo', [(p0, r0), (p0.lerp(p1, 0.5), (r0 + r1) / 2 * 1.02), (p1, r1)]); modif(o, 'SUBSURF', levels=2)
        o2 = juntar([o, esfera('b', p1 if desde == 0 else p0, (r1 if desde == 0 else r0,) * 3)], 'Tramo'); fundir(o2, 0.012, 6, 10 ** 9); activar(o2); bpy.ops.object.shade_smooth()
        pintar_fino(o2, 'BrazoM', lambda p, n=None: mezcla(BLANCO, NEGRO, max(rayado((desde + (p - p0).dot(d)) * 27, p, 0.12), suave(((p - p0).dot(d) - (p1 - p0).length + 0.10) / 0.05) if desde else 0)), 0.65, 0.2, 384)
        pelo(o2, 5000, 0.034, 0.14, tuple(d * 0.75), None, 11, seed=4 + int(desde * 9)); return o2
    tramo(h, c, 0.140, 0.108, 0.0); antes = set(esc.objects); tramo(c, m, 0.108, 0.088, (c - h).length)
    lado = u.cross(Vector((0, 1, 0))).normalized()
    z = juntar([esfera('d', m + u * 0.105 + lado * k, (0.066, 0.080, 0.090)) for k in (0.038, -0.038)] + [esfera('d', m + u * 0.045, (0.095, 0.092, 0.062))], 'Pez'); fundir(z, 0.009, 4, 10 ** 9); z.data.materials.clear(); z.data.materials.append(PEZ); return [o for o in esc.objects if o not in antes]


CODO = Vector((-0.62, -0.05, 0.24)); ANTE = brazo_pelo((-0.31, 0.11, 0.62), tuple(CODO), (-0.76, -0.38, 0.68))     # mano que acompaña lo que dice
brazo_pelo((0.31, 0.11, 0.62), (0.53, 0.02, 0.10), (0.37, -0.44, 0.10))

T('personaje')
if os.environ.get('MODO') == 'solo':                                                                     # vista rápida sin decorado
    render()
elif os.environ.get('MODO', 'todo') == 'todo':
    import cabina
    cabina.montar(); T('escena'); render()
else:
    # ---------- Capas para la app ----------
    import json
    from bpy_extras.object_utils import world_to_camera_view
    DIR = os.path.dirname(SALIDA); camara(); luces(); ajustes(); esc.render.film_transparent = True; H = round(LADO * 1.25)

    def px(p):
        q = world_to_camera_view(esc, esc.camera, Vector(p)); return q.x * LADO, (1 - q.y) * H

    def rect(puntos):
        x, y = zip(*[px(p) for p in puntos]); return [int(min(x)), int(min(y)), int(max(x)) + 1, int(max(y)) + 1]
    cajas = {}
    for l, c in OJOS.items():
        s = 1 if l == 'I' else -1; cajas['ojo' + l] = rect([HC(c + Vector((-0.262 * s, -0.17, 0.335))), HC(c + Vector((0.335 * s, -0.10, -0.262)))])
    b = rect([HC(q) for q in ((-0.40, -1.00, 1.80), (0.40, -1.00, 0.98), (0.34, -0.45, 1.3))]); b[1] = max(b[1], cajas['ojoI'][3] + 1, cajas['ojoD'][3] + 1); cajas['boca'] = b

    def ver(objs):
        for o in esc.objects:
            if o.type == 'MESH': o.visible_camera = o in objs

    def foto(nombre, r=None):
        rd = esc.render; rd.use_border = rd.use_crop_to_border = bool(r)
        if r: rd.border_min_x, rd.border_max_x, rd.border_min_y, rd.border_max_y = r[0] / LADO, r[2] / LADO, 1 - r[3] / H, 1 - r[1] / H
        rd.filepath = os.path.join(DIR, nombre + '.png'); bpy.ops.render.render(write_still=True)
    cab_set, ante = set(CABEZA), set(ANTE); ver(cab_set)
    foto('boca_' + BOCA, cajas['boca']); T('boca')
    if BOCA == 'media':
        foto('cabeza'); T('cabeza')
        los = [min(cajas['ojoI'][0], cajas['ojoD'][0]), min(cajas['ojoI'][1], cajas['ojoD'][1]), max(cajas['ojoI'][2], cajas['ojoD'][2]), max(cajas['ojoI'][3], cajas['ojoD'][3])]; cajas['ojos'] = los
        for g, (sube, gira) in {'c': (0, 0), 'a': (-20, -16), 'l': (-3, 15)}.items():
            for n_ in ((0, 11, 30, 45, 60, 100) if g == 'c' else (0, 11, 30, 45)):
                if os.environ.get('CUADROS') and g + str(n_) not in os.environ['CUADROS'].split(','): continue
                for l in 'ID':
                    s = 1 if l == 'I' else -1; bpy.data.objects['Pa' + l].rotation_euler.x = math.radians(-48 + min(n_, 65)); bpy.data.objects['Ba' + l].rotation_euler.x = math.radians({60: 25, 100: 14}.get(n_, 33))   # al cerrar, el de abajo sube a encontrarlo; bpy.data.objects['Globo' + l].rotation_euler = (math.radians(-MIRA[l][0] + sube), 0, math.radians(MIRA[l][1] + gira))
                foto(f'ojos_{g}{n_}', los)
        T('ojos')
        if os.environ.get('CUADROS'): sys.exit()
        resto = {o for o in esc.objects if o.type == 'MESH'} - ante - cab_set
        for o in resto: o.visible_shadow = o.visible_diffuse = False                                    # el codo se dibuja en las dos capas: que una no oscurezca a la otra
        ver(ante); foto('brazo')
        for o in resto: o.visible_shadow = o.visible_diffuse = True
        for o in ante: o.hide_render = True
        ver(resto); foto('cuerpo'); T('cuerpo')
        json.dump({'ancho': LADO, 'alto': H, 'cajas': cajas, 'codo': px(CODO), 'cuello': px((0, 0.05, 1.36)), 'boca3d': px(HC((0, -1.15, Z0)))}, open(os.path.join(DIR, 'capas.json'), 'w'))
    print('OK render')
