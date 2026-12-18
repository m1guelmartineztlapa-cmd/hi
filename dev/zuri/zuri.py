# Zuri, la cebra de «hi» (fase 2C, ronda 2). Modelo propio hecho 100 % por código en Blender (licencia: propia del proyecto).
# Diseño propio de cebra de dibujo animado: hocico largo de caballo, rayas en abanico por toda la cabeza, crin erizada con un
# mechón que cae de lado, párpados pesados (humor seco), cuello largo y bufanda azul. No copia a ningún personaje existente.
# Uso:  blender --background --python zuri.py -- <salida.glb>      (RAPIDO=1 → sin hornear rayas, para probar formas)
# Piezas (nombres que usa app/js/avatar3d.js):
#   Raiz → Cuerpo (CuelloMalla, Bufanda…) y Cabeza (pivote del cuello)
#   Cabeza → CabezaMalla, Crin, Fosa*, Boca/Dientes/Lengua (shape keys: abierta, o, e, sonrisa, risa, media, duda),
#            OjoI/OjoD (con Iris*/Pupila*; se giran para mirar), BrilloI/BrilloD, ParpadoI/ParpadoD (se giran en X local:
#            -70° abierto, 0° medio cerrado, +90° cerrado), CejaI/CejaD, OrejaI/OrejaD (origen en la base)
# Ejes de Blender: Z arriba, la cara mira a -Y (en glTF/three.js: Y arriba, la cara mira a +Z).
import bpy, bmesh, math, sys, os
from mathutils import Vector, Euler

SALIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), 'zuri.glb')
TEX_DIR = os.path.join(os.path.dirname(os.path.abspath(SALIDA)), 'tex')
RAPIDO = os.environ.get('RAPIDO') == '1'
os.makedirs(TEX_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene


def lin(hexa):
    """Color sRGB '#rrggbb' → lineal (Blender trabaja en lineal)."""
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)


BLANCO = lin('#f1f2f3')
NEGRO = lin('#16181c')
HOCICO = lin('#5d6570')


def mat(nombre, color, rugosidad=0.6, brillo=0.2):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rugosidad
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = brillo
    return m


M = {
    'blanco': mat('Blanco', BLANCO), 'negro': mat('Negro', NEGRO), 'hocico': mat('Hocico', HOCICO),
    'esclera': mat('Esclera', lin('#fbfbf8'), 0.25, 0.5), 'iris': mat('Iris', lin('#4a2e1c'), 0.3, 0.5),
    'pupila': mat('Pupila', lin('#08090b'), 0.2, 0.6), 'brillo': mat('Brillo', (1, 1, 1, 1)),
    'parpado': mat('Parpado', lin('#e9ebee')), 'pestana': mat('Pestana', lin('#14161a')),
    'boca': mat('Boca', lin('#3a0f17')), 'dientes': mat('Dientes', lin('#f7f4ec'), 0.3, 0.5), 'lengua': mat('Lengua', lin('#e2657a')),
    'fosa': mat('Fosa', lin('#1c1f24')), 'ceja': mat('Ceja', lin('#121417')),
    'azul': mat('Bufanda', lin('#2f8cff')), 'azulc': mat('BufandaClaro', lin('#8ccaff')), 'orejad': mat('OrejaDentro', lin('#c9ced6')),
}


def activar(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def aplicar(o, loc=True):
    activar(o)
    bpy.ops.object.transform_apply(location=loc, rotation=True, scale=True)


def esfera(nombre, centro, radios, seg=32, anillos=16, material=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=anillos, radius=1, location=centro)
    o = bpy.context.active_object
    o.name = nombre
    o.scale = radios
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.shade_smooth()
    if material:
        o.data.materials.append(material)
    return o


def rayo(obj, origen, direccion):
    bpy.context.view_layer.update()
    mw = obj.matrix_world; inv = mw.inverted()
    ok, p, n, _ = obj.ray_cast(inv @ Vector(origen), (inv.to_3x3() @ Vector(direccion)).normalized())
    if not ok:
        raise RuntimeError(f'El rayo no tocó {obj.name} desde {origen}')
    return mw @ p, (mw.to_3x3().inverted().transposed() @ n).normalized()


# ---------- Formas esculpidas con metabolas (se funden sin costuras) ----------
K = 1 / 0.564  # una elipsoide sola de tamaño s mide 2·0,564·s (calibrado con rigidez 2)


def metabolas(nombre, piezas, res=0.028, caras=None):
    mb = bpy.data.metaballs.new(nombre)
    mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    for pz in piezas:
        co, medio = pz[0], pz[1]
        rot = pz[2] if len(pz) > 2 else (0, 0, 0)
        neg = len(pz) > 3 and pz[3]
        e = mb.elements.new(type='ELLIPSOID')
        e.co = co; e.radius = 1; e.stiffness = 2.0
        e.size_x, e.size_y, e.size_z = (m * K for m in medio)
        e.rotation = Euler([math.radians(a) for a in rot]).to_quaternion()
        e.use_negative = bool(neg)
    o = bpy.data.objects.new(nombre, mb)
    esc.collection.objects.link(o)
    activar(o)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object
    o.name = nombre
    if caras and len(o.data.polygons) > caras:
        d = o.modifiers.new('menos', 'DECIMATE'); d.ratio = caras / len(o.data.polygons)
        bpy.ops.object.modifier_apply(modifier=d.name)
    bpy.ops.object.shade_smooth()
    return o


OJO_R = 0.19
OJOS = {'I': Vector((0.335, -0.50, 2.08)), 'D': Vector((-0.335, -0.50, 2.08))}  # I = izquierda de Zuri (+X)

cabeza = metabolas('CabezaMalla', [
    ((0, 0.22, 2.05), (0.58, 0.62, 0.56)),                 # cráneo
    ((0, -0.22, 2.16), (0.50, 0.42, 0.40)),                # frente
    ((0.33, -0.36, 2.30), (0.22, 0.20, 0.12)),             # arco de la ceja
    ((-0.33, -0.36, 2.30), (0.22, 0.20, 0.12)),
    ((0, -0.72, 1.84), (0.28, 0.62, 0.30), (-26, 0, 0)),   # puente del hocico
    ((0, -1.16, 1.52), (0.40, 0.33, 0.34)),                # punta del hocico (ancha)
    ((0, -0.80, 1.40), (0.34, 0.52, 0.22), (-12, 0, 0)),   # mandíbula
    ((0.36, -0.12, 1.74), (0.30, 0.38, 0.36)),             # mejillas
    ((-0.36, -0.12, 1.74), (0.30, 0.38, 0.36)),
    ((0, 0.30, 1.60), (0.34, 0.36, 0.40)),                 # unión con el cuello
    (tuple(OJOS['I'] + Vector((0, -0.02, 0))), (0.17, 0.17, 0.17), (0, 0, 0), True),  # cuencas
    (tuple(OJOS['D'] + Vector((0, -0.02, 0))), (0.17, 0.17, 0.17), (0, 0, 0), True),
], res=0.026, caras=16000)

cuello = metabolas('CuelloMalla', [
    ((0, 0.36, 1.22), (0.34, 0.38, 0.72), (12, 0, 0)),     # cuello largo
    ((0, 0.30, 0.78), (0.42, 0.40, 0.40)),                 # base del cuello (sin cintura de jarrón)
    ((0.46, 0.20, 0.22), (0.40, 0.40, 0.36)),              # hombro izquierdo
    ((-0.46, 0.20, 0.22), (0.40, 0.40, 0.36)),             # hombro derecho
    ((0, 0.10, 0.10), (0.70, 0.46, 0.40)),                 # torso
    ((0, -0.16, 0.36), (0.44, 0.32, 0.40)),                # pecho
], res=0.04, caras=6000)

# ---------- Ojos: esclera + iris + pupila (giran juntos), brillo fijo, párpado pesado con pestaña ----------
for lado, c in OJOS.items():
    sx = 1 if lado == 'I' else -1
    giro = Euler((0, 0, math.radians(14 * sx))).to_quaternion()  # mira un poco hacia fuera
    ojo = esfera('Ojo' + lado, (0, 0, 0), (OJO_R,) * 3, 32, 16, M['esclera'])
    ojo.rotation_mode = 'QUATERNION'; ojo.rotation_quaternion = giro; ojo.location = c
    iris = esfera('Iris' + lado, (0, -OJO_R + 0.018, 0), (0.105, 0.03, 0.115), 24, 12, M['iris'])
    pup = esfera('Pupila' + lado, (0, -OJO_R + 0.004, 0), (0.058, 0.02, 0.066), 20, 10, M['pupila'])
    for o in (iris, pup):
        o.parent = ojo
    br = esfera('Brillo' + lado, (0, 0, 0), (0.032, 0.014, 0.032), 12, 6, M['brillo'])
    br.location = c + giro @ Vector((-0.045, -OJO_R - 0.004, 0.05))
    # párpado: media cáscara (cúpula hacia +Z local) algo mayor que el ojo, con la pestaña en el borde
    pa = esfera('Parpado' + lado, (0, 0, 0), (OJO_R + 0.034,) * 3, 40, 20, M['parpado'])
    bm = bmesh.new(); bm.from_mesh(pa.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.002], context='VERTS')
    bm.to_mesh(pa.data); bm.free()
    bpy.ops.mesh.primitive_torus_add(major_radius=OJO_R + 0.035, minor_radius=0.02, major_segments=40, minor_segments=8)
    pe = bpy.context.active_object; pe.data.materials.append(M['pestana']); bpy.ops.object.shade_smooth()
    bpy.ops.object.select_all(action='DESELECT')
    pe.select_set(True); pa.select_set(True); bpy.context.view_layer.objects.active = pa
    bpy.ops.object.join()
    pa.rotation_mode = 'QUATERNION'; pa.rotation_quaternion = giro; pa.location = c


# ---------- Tubos curvos que se afinan (cejas, crin, bufanda) ----------
def tubo(nombre, puntos, material, cerrar=True):
    cu = bpy.data.curves.new(nombre, 'CURVE')
    cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 3; cu.use_fill_caps = cerrar
    sp = cu.splines.new('NURBS'); sp.points.add(len(puntos) - 1)
    for p, (co, r) in zip(sp.points, puntos):
        p.co = (*co, 1); p.radius = r
    sp.use_endpoint_u = True; sp.order_u = min(4, len(puntos)); sp.resolution_u = 8
    o = bpy.data.objects.new(nombre, cu); esc.collection.objects.link(o)
    activar(o); bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.name = nombre
    o.data.materials.clear(); o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o


for lado, c in OJOS.items():
    sx = 1 if lado == 'I' else -1
    ce = tubo('Ceja' + lado, [((-0.17 * sx, 0, -0.03), 0.012), ((-0.06 * sx, 0, 0.025), 0.05), ((0.06 * sx, 0, 0.03), 0.052), ((0.17 * sx, 0, -0.005), 0.02)], M['ceja'])
    for v in ce.data.vertices:
        v.co.y *= 0.6
    p, n = rayo(cabeza, (c.x + 0.01 * sx, -4, c.z + 0.27), (0, 1, 0))
    ce.rotation_mode = 'QUATERNION'
    ce.rotation_quaternion = Vector((0, -1, 0)).rotation_difference((n + Vector((0, -1.5, 0))).normalized())
    ce.location = p + n * 0.02

# ---------- Fosas nasales (arriba, al frente del hocico) ----------
for lado, sx in (('I', 1), ('D', -1)):
    p, n = rayo(cabeza, (0.17 * sx, -4, 2.52), (0, 1, -0.35))
    f = esfera('Fosa' + lado, (0, 0, 0), (0.075, 0.03, 0.05), 20, 10, M['fosa'])
    f.rotation_mode = 'QUATERNION'
    f.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(n) @ Euler((0, math.radians(-25 * sx), 0)).to_quaternion()
    f.location = p


# ---------- Orejas: largas, de cuchara, origen en la base ----------
def oreja(lado, sx):
    o = esfera('Oreja' + lado, (0, 0, 0.30), (0.17, 0.10, 0.34), 32, 16)
    aplicar(o)  # origen en la base de la oreja
    for v in o.data.vertices:
        t = max(0.0, (v.co.z - 0.12) / 0.52)
        v.co.x *= 1 - 0.85 * t ** 1.2
        if v.co.y < 0:  # cuchara: la cara de delante se hunde
            v.co.y = v.co.y * 0.25 + 0.03 * (1 - min(1, abs(v.co.x) / 0.17))
    dentro = esfera('OrejaDentro' + lado, (0, -0.012, 0.30), (0.105, 0.03, 0.24), 24, 12, M['orejad'])
    aplicar(dentro)
    for v in dentro.data.vertices:
        t = max(0.0, (v.co.z - 0.12) / 0.42)
        v.co.x *= 1 - 0.8 * t ** 1.2
    dentro.parent = o
    # punta negra con colores por vértice (borde limpio, sin piezas encima)
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in o.data.vertices:
        t = min(1.0, max(0.0, (v.co.z - 0.43) / 0.03))
        ca.data[v.index].color = tuple(BLANCO[k] * (1 - t) + NEGRO[k] * t for k in range(3)) + (1,)
    mo = bpy.data.materials.new('Oreja' + lado); mo.use_nodes = True
    an = mo.node_tree.nodes.new('ShaderNodeVertexColor'); an.layer_name = 'Col'
    mo.node_tree.links.new(an.outputs['Color'], mo.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    mo.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
    o.data.materials.append(mo)
    o.location = (0.40 * sx, 0.30, 2.48)
    o.rotation_mode = 'XYZ'
    o.rotation_euler = (math.radians(-12), math.radians(28 * sx), math.radians(-18 * sx))
    return o


orejas = [oreja('I', 1), oreja('D', -1)]

# ---------- Crin erizada (de la frente a la cruz) y mechón propio que cae hacia la derecha de Zuri ----------
puas = []
cen = Vector((0, 0.20, 2.0))
for a in range(72, 176, 11):  # sobre la cabeza
    d = Vector((0, -math.cos(math.radians(a)), math.sin(math.radians(a))))
    try:
        p, n = rayo(cabeza, cen + d * 4, -d)
    except RuntimeError:
        continue
    alto = 0.32 + 0.16 * math.sin(math.radians((a - 72) / 104 * 180)) + 0.06 * ((a // 11) % 2)
    atras = Vector((0, 1, 0.15)).normalized()
    pun = (n * 0.8 + atras * 0.5).normalized()
    puas.append(tubo('Pua', [(p - n * 0.06, 0.15), (p + pun * alto * 0.45, 0.10), (p + pun * alto + atras * 0.06, 0.01)], M['blanco']))
for z in [1.64, 1.44, 1.24, 1.04]:  # por la nuca
    p, n = rayo(cuello, (0, 4, z), (0, -1, 0))
    alto = 0.24 + 0.04 * (z > 1.3)
    pun = (n * 0.8 + Vector((0, 0.4, 0.5))).normalized()
    puas.append(tubo('Pua', [(p - n * 0.06, 0.14), (p + pun * alto * 0.45, 0.09), (p + pun * alto, 0.01)], M['blanco']))
for o in puas:
    for v in o.data.vertices:
        v.co.x *= 0.55  # púas aplanadas de lado
# mechón: tres puntas que salen de la frente, suben y caen hacia un lado (la derecha de Zuri = -X)
base = rayo(cabeza, (0, -0.30, 4), (0, 0, -1))[0]
for i, (dx, largo, gros) in enumerate(((0.0, 1.0, 0.085), (-0.07, 0.85, 0.07), (0.06, 0.7, 0.06))):
    b = base + Vector((dx, 0.05, -0.02))
    puas.append(tubo('Mechon', [
        (b, gros * 1.3), (b + Vector((-0.05, -0.14, 0.17)) * largo, gros * 1.15),
        (b + Vector((-0.17, -0.27, 0.15)) * largo, gros * 0.9), (b + Vector((-0.27, -0.30, 0.02)) * largo, gros * 0.5),
        (b + Vector((-0.30, -0.27, -0.08)) * largo, 0.01)], M['blanco']))
bpy.ops.object.select_all(action='DESELECT')
for o in puas:
    o.select_set(True)
bpy.context.view_layer.objects.active = puas[0]
bpy.ops.object.join()
crin = bpy.context.active_object; crin.name = 'Crin'

# ---------- Boca grande: calcomanías sobre el hocico (boca, dientes y lengua comparten las formas) ----------
N = 40
ANILLOS = 4
BOCA_Z = 1.43


def contorno(forma):
    pts = []
    for k in range(N):
        t = k / N * 2 * math.pi
        c, s = math.cos(t), math.sin(t)

        def d(ancho, arriba, abajo, curva, alto=0.0, ladeo=0.0):
            return (ancho * c, (arriba if s > 0 else abajo) * s + curva * c * c - curva + alto + ladeo * c)
        pts.append({
            'cerrada': d(0.30, 0.016, 0.016, 0.05),
            'abierta': d(0.24, 0.035, 0.17, 0.03, -0.02),
            'o': d(0.12, 0.07, 0.09, 0.0, -0.03),
            'e': d(0.30, 0.025, 0.08, 0.04, -0.01),
            'sonrisa': d(0.31, 0.02, 0.16, 0.09, 0.01),
            'risa': d(0.32, 0.03, 0.23, 0.09, 0.02),
            'media': d(0.29, 0.016, 0.02, 0.025, 0.0, 0.045),
            'duda': d(0.24, 0.016, 0.016, -0.03, -0.01, -0.05),
        }[forma])
    return pts


FORMAS = ['cerrada', 'abierta', 'o', 'e', 'sonrisa', 'risa', 'media', 'duda']


def capa(pts, tipo):
    """Dientes (franja de arriba) o lengua (abajo), sacados del contorno; con la boca casi cerrada se esconden."""
    zs = [z for _, z in pts]
    alto = max(pts[k][1] - pts[N - k][1] for k in range(1, N // 2))  # abertura real (labio de arriba − labio de abajo)
    f = 0 if alto < 0.06 else min(1.0, (alto - 0.06) / 0.06)
    cx = sum(x for x, _ in pts) / N; cz = sum(zs) / N
    if tipo == 'dientes':
        out = []
        for k, (x, z) in enumerate(pts):
            arriba_k = k if math.sin(k / N * 2 * math.pi) > 0 else (N - k) % N
            zz = z if arriba_k == k else max(z, pts[arriba_k][1] - 0.055)
            out.append((cx + (x - cx) * 0.94 * f, cz + (zz - cz) * f))
        return out
    zmin = min(zs)
    return [(cx + (x - cx) * 0.55 * f, zmin + 0.012 + (z - zmin) * 0.42 * f) for x, z in pts]


def calco(nombre, material, separacion, tipo=None):
    malla = bpy.data.meshes.new(nombre)
    o = bpy.data.objects.new(nombre, malla)
    esc.collection.objects.link(o)
    bm = bmesh.new()
    cv = bm.verts.new((0, 0, 0))
    an = [[bm.verts.new((0, 0, 0)) for _ in range(N)] for _ in range(ANILLOS)]
    for k in range(N):
        bm.faces.new((cv, an[0][k], an[0][(k + 1) % N]))
        for r in range(ANILLOS - 1):
            bm.faces.new((an[r][k], an[r + 1][k], an[r + 1][(k + 1) % N], an[r][(k + 1) % N]))
    bm.to_mesh(malla); bm.free()
    malla.materials.append(material)

    def pos(forma):
        pts = contorno(forma)
        if tipo:
            pts = capa(pts, tipo)
        cx = sum(x for x, _ in pts) / N; cz = sum(z for _, z in pts) / N
        plano = [(cx, cz)]
        for r in range(1, ANILLOS + 1):
            plano += [(cx + (x - cx) * r / ANILLOS, cz + (z - cz) * r / ANILLOS) for x, z in pts]
        res = []
        for x, z in plano:
            try:
                p, n = rayo(cabeza, (x, -4, BOCA_Z + z), (0, 1, 0))
            except RuntimeError:
                p, n = rayo(cabeza, (x, -4, BOCA_Z + z - 1.2), (0, 1, 0.45))
            res.append(p + n * separacion)
        return res

    o.shape_key_add(name='Basis', from_mix=False)
    b = pos('cerrada')
    for v, p in zip(malla.vertices, b):
        v.co = p
    for v, p in zip(o.data.shape_keys.key_blocks['Basis'].data, b):
        v.co = p
    for f in FORMAS[1:]:
        k = o.shape_key_add(name=f, from_mix=False)
        for d, p in zip(k.data, pos(f)):
            d.co = p
    return o


boca = calco('Boca', M['boca'], 0.010)
lengua = calco('Lengua', M['lengua'], 0.013, 'lengua')
dientes = calco('Dientes', M['dientes'], 0.016, 'dientes')

# ---------- Bufanda azul ----------
bpy.ops.mesh.primitive_torus_add(major_radius=0.53, minor_radius=0.15, major_segments=64, minor_segments=16,
                                 location=(0, 0.30, 1.00), rotation=(math.radians(18), 0, 0))
bufanda = bpy.context.active_object; bufanda.name = 'Bufanda'
for v in bufanda.data.vertices:  # banda de tela: plana por fuera, cae por delante, pliegues suaves
    r = math.hypot(v.co.x, v.co.y); a = math.atan2(v.co.y, v.co.x)
    v.co.z *= 0.5
    v.co.z -= 0.05 * max(0.0, -v.co.y / 0.68)
bpy.ops.object.shade_smooth(); bufanda.data.materials.append(M['azul'])
nudo = esfera('Nudo', (0.18, -0.21, 0.85), (0.12, 0.09, 0.11), 24, 12, M['azul'])
cola1 = tubo('PuntaBufanda1', [((0.22, -0.25, 0.81), 0.075), ((0.28, -0.32, 0.61), 0.07), ((0.26, -0.36, 0.41), 0.055)], M['azul'])
cola2 = tubo('PuntaBufanda2', [((0.14, -0.25, 0.81), 0.065), ((0.10, -0.32, 0.63), 0.06), ((0.12, -0.36, 0.47), 0.045)], M['azulc'])
for o in (cola1, cola2):
    for v in o.data.vertices:
        v.co.y = -0.30 + (v.co.y + 0.30) * 0.45

# ---------- Rayas: procedurales → horneadas a imagen ----------
EJE_A = Vector((0, -1.65, 1.48))  # punta del hocico
EJE_B = Vector((0, 0.85, 2.50))   # nuca (debajo de la crin)


def rayas_material(o, tam, campo):
    m = bpy.data.materials.new('Rayas' + o.name)
    m.use_nodes = True
    nt = m.node_tree; N_ = nt.nodes; L = nt.links
    p = N_['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.62
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = 0.25
    pos = N_.new('ShaderNodeTexCoord').outputs['Object']

    def vm(op, a, valor):
        n = N_.new('ShaderNodeVectorMath'); n.operation = op
        L.new(a, n.inputs[0]); n.inputs[1].default_value = valor
        return n.outputs['Value'] if op in ('DOT_PRODUCT', 'DISTANCE') else n.outputs['Vector']

    def mt(op, *args):
        n = N_.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate(args):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                L.new(x, n.inputs[i])
        return n.outputs[0]

    def ruido(escala):
        n = N_.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = escala; n.inputs['Detail'].default_value = 1.0
        L.new(pos, n.inputs['Vector'])
        return mt('SUBTRACT', n.outputs['Fac'], 0.5)

    if campo == 'cabeza':  # abanico alrededor del eje hocico→nuca: verticales en la frente, de lado en las mejillas
        a = (EJE_B - EJE_A).normalized(); u = Vector((1, 0, 0)); v = a.cross(u)
        d = vm('SUBTRACT', pos, EJE_A)
        ang = mt('ARCTAN2', vm('DOT_PRODUCT', d, u), vm('DOT_PRODUCT', d, v))
        fase = mt('MULTIPLY_ADD', ang, 8.0, mt('MULTIPLY', ruido(1.3), 3.2))
    elif campo == 'cuello':  # verticales alrededor del cuello
        sep = N_.new('ShaderNodeSeparateXYZ'); L.new(vm('SUBTRACT', pos, (0, 0.30, 0)), sep.inputs['Vector'])
        ang = mt('ARCTAN2', sep.outputs['X'], sep.outputs['Y'])
        fase = mt('MULTIPLY_ADD', ang, 7.0, mt('ADD', mt('MULTIPLY', ruido(1.2), 3.0), mt('MULTIPLY', sep.outputs['Z'], 1.2)))
    else:  # crin: bandas que la cruzan
        sep = N_.new('ShaderNodeSeparateXYZ'); L.new(vm('SUBTRACT', pos, (0, 0.25, 1.70)), sep.inputs['Vector'])
        ang = mt('ARCTAN2', sep.outputs['Z'], sep.outputs['Y'])
        fase = mt('MULTIPLY_ADD', ang, 9.0, mt('MULTIPLY', ruido(1.5), 2.0))
    # raya negra donde sin(fase) supera un umbral que varía con ruido (grosor variable)
    umbral = mt('ADD', 0.05, mt('MULTIPLY', ruido(2.4), 0.9))
    negro = mt('MULTIPLY', mt('SUBTRACT', mt('SINE', fase), umbral), 12.0)
    negro = mt('MINIMUM', mt('MAXIMUM', negro, 0.0), 1.0)
    hoc = None
    if campo == 'cabeza':  # parche claro alrededor de los ojos y punta del hocico gris
        for c in OJOS.values():
            ojo = mt('MINIMUM', mt('MAXIMUM', mt('MULTIPLY', mt('SUBTRACT', vm('DISTANCE', pos, c + Vector((0, 0, 0.04))), 0.25), 14.0), 0.0), 1.0)
            negro = mt('MULTIPLY', negro, ojo)
        hoc = mt('MINIMUM', mt('MAXIMUM', mt('MULTIPLY', mt('SUBTRACT', vm('DISTANCE', pos, (0, -1.30, 1.48)), 0.40), 7.0), 0.0), 1.0)
    cc = N_.new('ShaderNodeCombineXYZ')
    for i in range(3):
        val = mt('MULTIPLY_ADD', negro, -(BLANCO[i] - NEGRO[i]), BLANCO[i])
        if hoc is not None:
            val = mt('ADD', mt('MULTIPLY', val, hoc), mt('MULTIPLY', mt('SUBTRACT', 1.0, hoc), HOCICO[i]))
        L.new(val, cc.inputs[i])
    L.new(cc.outputs[0], p.inputs['Base Color'])
    img = bpy.data.images.new('Tex' + o.name, tam, tam)
    tn = N_.new('ShaderNodeTexImage'); tn.image = img
    N_.active = tn
    o.data.materials.clear(); o.data.materials.append(m)
    return m, img, tn


def uv(o):
    activar(o)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')


esc.render.engine = 'CYCLES'
esc.cycles.samples = 4
esc.cycles.device = 'CPU'
esc.render.bake.margin = 8


def limpiar(m, tn):
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL', 'TEX_IMAGE'):
            nt.nodes.remove(n)
    nt.links.new(tn.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])


def hornear(o, tam, campo):
    aplicar(o)
    uv(o)
    m, img, tn = rayas_material(o, tam, campo)
    if RAPIDO:
        return
    activar(o)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_clear=True)
    img.filepath_raw = os.path.join(TEX_DIR, f'{o.name}.png'); img.file_format = 'PNG'; img.save()
    limpiar(m, tn)


hornear(cabeza, 1024, 'cabeza')
hornear(cuello, 1024, 'cuello')
hornear(crin, 512, 'crin')
# ---------- Jerarquía ----------
raiz = bpy.data.objects.new('Raiz', None); esc.collection.objects.link(raiz)
cuerpo = bpy.data.objects.new('Cuerpo', None); esc.collection.objects.link(cuerpo); cuerpo.location = (0, 0.1, 0.3)
piv = bpy.data.objects.new('Cabeza', None); esc.collection.objects.link(piv); piv.location = (0, 0.35, 1.55)
bpy.context.view_layer.update()


def colgar(hijo, padre):
    mw = hijo.matrix_world.copy(); hijo.parent = padre; hijo.matrix_world = mw


colgar(cuerpo, raiz); colgar(piv, raiz)
del_cuerpo = (cuello, bufanda, nudo, cola1, cola2)
for o in del_cuerpo:
    colgar(o, cuerpo)
for o in list(esc.objects):
    if o.type == 'MESH' and o.parent is None and o not in del_cuerpo:
        colgar(o, piv)

bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=SALIDA, export_format='GLB', export_apply=True, export_morph=True,
                          export_morph_normal=False, export_yup=True, export_cameras=False, export_lights=False)
tris = sum(len(o.data.polygons) for o in esc.objects if o.type == 'MESH')
print(f'ZURI OK -> {SALIDA} · {tris} caras · {os.path.getsize(SALIDA)} bytes')
