# Piezas comunes de los personajes 3D de «hi» (Eva y Zuri): formas, ojos, boca, brazos, foto de prueba y exportación.
# Todo es propio y hecho por código. Los nombres de las piezas son los que mueve js/avatar3d.js:
#   Raiz → Cuerpo (ropa, cuello, BrazoI/D → AntebrazoI/D) y Cabeza (CabezaMalla, Crin = pelo, Boca/Lengua/Dientes, CejaI/D, OrejaI/D)
#   CuencaI/D (estirada en vertical) → OjoI/D, BrilloI/D y ParpadoI/D (giran como esferas; el párpado: -60° abierto → +58° cerrado)
# Las piezas que giran son «vacíos» con su malla colgada: al comprimir, las mallas pierden su punto de giro y los vacíos no.
# Ejes de Blender: Z arriba, la cara mira a -Y. I = izquierda del personaje (+X).
import bpy, bmesh, math, sys, os
from mathutils import Vector, Euler

SALIDA = sys.argv[sys.argv.index('--') + 1]
FOTO = os.environ.get('FOTO')
bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene


def lin(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)


def mat(nombre, color, rug=0.6, esp=0.3):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(color)
    p.inputs['Roughness'].default_value = rug
    p.inputs['Specular IOR Level'].default_value = esp
    return m


def activar(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def modif(o, tipo, **k):
    activar(o); m = o.modifiers.new('m', tipo)
    for a, b in k.items():
        setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier=m.name)


def juntar(objs, nombre):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    o = bpy.context.active_object; o.name = nombre
    return o


def esfera(nombre, centro, radios, seg=48, an=24, material=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=an, radius=1, location=centro, rotation=[math.radians(a) for a in rot])
    o = bpy.context.active_object; o.name = nombre; o.scale = radios
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth()
    if material:
        o.data.materials.append(material)
    return o


def tubo(nombre, puntos, material=None, plano=None):
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 5; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(len(puntos) - 1)
    for p, (co, r) in zip(sp.points, puntos):
        p.co = (*co, 1); p.radius = r
    sp.use_endpoint_u = True; sp.order_u = min(4, len(puntos)); sp.resolution_u = 10
    o = bpy.data.objects.new(nombre, cu); esc.collection.objects.link(o)
    activar(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.name = nombre
    o.data.materials.clear()
    if material:
        o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o


def fundir(o, voxel, suavizar, caras):
    """Une piezas sueltas en una sola superficie, como de plastilina."""
    modif(o, 'REMESH', mode='VOXEL', voxel_size=voxel)
    modif(o, 'SMOOTH', factor=0.5, iterations=suavizar)
    if len(o.data.polygons) * 2 > caras:
        modif(o, 'DECIMATE', ratio=caras / (len(o.data.polygons) * 2))
    activar(o); bpy.ops.object.shade_smooth()


def pintar(o, nombre, f, rug, esp):
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in o.data.vertices:
        ca.data[v.index].color = f(o.matrix_world @ v.co, v.normal)
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    an = m.node_tree.nodes.new('ShaderNodeVertexColor'); an.layer_name = 'Col'
    p = m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(an.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rug; p.inputs['Specular IOR Level'].default_value = esp
    o.data.materials.clear(); o.data.materials.append(m)


def pintar_fino(o, nombre, f, rug, esp, lado=1024):
    """Como pintar(), pero en una imagen: bordes nítidos (rayas) con una malla ligera. f recibe la posición y devuelve color lineal."""
    import numpy as np
    activar(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.006); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data; mw = o.matrix_world
    img = np.zeros((lado, lado, 4), np.float32); arriba = Vector((0, 0, 1))
    for t in me.loop_triangles:
        a, b, c = (Vector((uv[i].uv[0] * lado - 0.5, uv[i].uv[1] * lado - 0.5)) for i in t.loops)
        P = [mw @ me.vertices[i].co for i in t.vertices]
        det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
        if abs(det) < 1e-9:
            continue
        for y in range(max(0, math.floor(min(a.y, b.y, c.y))), min(lado, math.ceil(max(a.y, b.y, c.y)) + 1)):
            for x in range(max(0, math.floor(min(a.x, b.x, c.x))), min(lado, math.ceil(max(a.x, b.x, c.x)) + 1)):
                v = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / det; w = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / det
                dentro = v >= -0.001 and w >= -0.001 and v + w <= 1.001
                if dentro or (img[y, x, 3] == 0 and v > -0.5 and w > -0.5 and v + w < 1.5):
                    img[y, x] = f(P[0] + (P[1] - P[0]) * v + (P[2] - P[0]) * w, arriba); img[y, x, 3] = 1
    for _ in range(6):                                                 # margen alrededor de cada isla, para que no salgan costuras
        for eje, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            r = np.roll(img, d, eje); h = (img[..., 3] == 0) & (r[..., 3] > 0); img[h] = r[h]
    rgb = np.clip(img[..., :3], 0, 1); img[..., :3] = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055); img[..., 3] = 1
    im = bpy.data.images.new(nombre, lado, lado); im.pixels.foreach_set(img.ravel()); im.update(); im.pack()
    m = bpy.data.materials.new(nombre); m.use_nodes = True; tx = m.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = im
    p = m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(tx.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rug; p.inputs['Specular IOR Level'].default_value = esp
    o.data.materials.clear(); o.data.materials.append(m)


def mezcla(a, b, t):
    t = max(0.0, min(1.0, t)); return tuple(a[i] * (1 - t) + b[i] * t for i in range(3)) + (1,)


def rayo(obj, origen, direccion):
    bpy.context.view_layer.update()
    ok, p, n, _ = obj.ray_cast(Vector(origen), Vector(direccion).normalized())
    if not ok:
        raise RuntimeError(f'El rayo no tocó {obj.name} desde {origen}')
    return p.copy(), n.copy()


def vacio(nombre, pos, padre=None):
    o = bpy.data.objects.new(nombre, None); esc.collection.objects.link(o); o.location = pos; o.parent = padre
    bpy.context.view_layer.update()
    return o


def colgar(h, padre):
    bpy.context.view_layer.update()
    mw = h.matrix_world.copy(); h.parent = padre; h.matrix_world = mw


def casquete(nombre, r, grados, material):
    """Trozo de esfera que mira a -Y (iris y pupila pegados al ojo, sin discos planos)."""
    o = esfera(nombre, (0, 0, 0), (r,) * 3, 48, 48, material, (90, 0, 0))
    cortar(o, (0, -math.cos(math.radians(grados)) * r, 0), (0, 1, 0))
    return o


def cortar(o, punto, normal):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=punto, plane_no=normal, clear_outer=True)
    bm.to_mesh(o.data); bm.free()


def ojos(sitios, r, alto, M, abre=9, grados=(37, 32.5, 19), pestana=0.0125, puntita=0.030):
    """Ojo grande con aro, iris, pupila y dos brillos; párpado de media cáscara con su pestaña."""
    for lado, c in sitios.items():
        sx = 1 if lado == 'I' else -1
        cu = vacio('Cuenca' + lado, c); cu.scale = (1, 1, alto); cu.rotation_mode = 'QUATERNION'
        cu.rotation_quaternion = Euler((0, 0, math.radians(abre * sx))).to_quaternion()
        ojo = vacio('Ojo' + lado, (0, 0, 0), cu); ojo.rotation_mode = 'QUATERNION'
        esfera('Globo' + lado, (0, 0, 0), (r,) * 3, 48, 24, M['esclera']).parent = ojo
        for nom, dr, g, m in zip(('Aro', 'Iris', 'Pupila'), (0.0015, 0.003, 0.0045), grados, ('aro', 'iris', 'pupila')):
            casquete(nom + lado, r + dr, g, M[m]).parent = ojo
        br = vacio('Brillo' + lado, (0, 0, 0), cu)
        for d, t in ((Vector((-0.30, -1, 0.34)), 0.030), (Vector((0.27, -1, -0.27)), 0.014)):
            esfera('Luz' + lado, d.normalized() * (r + 0.003), (t, t * 0.45, t), 20, 10, M['brillo']).parent = br
        pa = vacio('Parpado' + lado, (0, 0, 0), cu); pa.rotation_mode = 'QUATERNION'
        tapa = esfera('Tapa' + lado, (0, 0, 0), (r + 0.010,) * 3, 48, 32, M['parpado']); cortar(tapa, (0, 0, 0), (0, 0, -1)); tapa.parent = pa
        pts = []
        for k in range(13):  # la pestaña engorda hacia fuera y termina en una puntita levantada
            a = math.radians(-168 + 156 * k / 12) if sx > 0 else math.radians(-12 - 156 * k / 12)
            pts.append(((math.cos(a) * (r + 0.013), math.sin(a) * (r + 0.013), 0.002), 0.006 + pestana * math.sin(math.pi * (0.25 + 0.6 * k / 12))))
        if puntita:
            pts.append((tuple(Vector(pts[-1][0]) + Vector((puntita * sx, 0.01, puntita * 0.7))), 0.002))
        tubo('Pestana' + lado, pts, M['pestana']).parent = pa


def cejas(sitios, malla, puntos, z, material, fuera=0.012, separa=0.008):
    for lado, c in sitios.items():
        sx = 1 if lado == 'I' else -1
        p, n = rayo(malla, (c.x + fuera * sx, -4, z), (0, 1, 0))
        v = vacio('Ceja' + lado, p + n * separa); v.rotation_mode = 'QUATERNION'; v.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(n)
        tubo('Pelo' + lado, [((x * sx, 0, zz), g) for x, zz, g in puntos], material).parent = v


N, ANILLOS = 40, 4
FORMAS = ['cerrada', 'abierta', 'o', 'e', 'sonrisa', 'risa', 'media', 'duda']


def capa(pts, tipo):
    zs = [z for _, z in pts]
    alto = max(pts[k][1] - pts[N - k][1] for k in range(1, N // 2))
    f = 0 if alto < 0.035 else min(1.0, (alto - 0.035) / 0.03)
    cx = sum(x for x, _ in pts) / N; cz = sum(zs) / N
    if tipo == 'dientes':
        out = []
        for k, (x, z) in enumerate(pts):
            a = k if math.sin(k / N * 2 * math.pi) > 0 else (N - k) % N
            zz = z if a == k else max(z, pts[a][1] - 0.030)
            out.append((cx + (x - cx) * 0.90 * f, cz + (zz - 0.004 - cz) * f))
        return out
    zmin = min(zs)
    return [(cx + (x - cx) * 0.56 * f, zmin + 0.008 + (z - zmin) * 0.40 * f) for x, z in pts]


def curva(ancho, arriba, abajo, arco, alto=0.0, ladeo=0.0):
    """Contorno de una boca: ancho, abertura arriba y abajo, cuánto sonríe, altura y ladeo."""
    return [(ancho * math.cos(t), (arriba if math.sin(t) > 0 else abajo) * math.sin(t) + arco * math.cos(t) ** 2 - arco + alto + ladeo * math.cos(t)) for t in (k / N * 2 * math.pi for k in range(N))]


def calco(nombre, material, sep, cab, z0, formas, tipo=None):
    """Lámina pegada a la cara, tejida de labio de arriba a labio de abajo (nunca se dobla sobre sí misma, aunque la sonrisa sea curva)."""
    M_ = N // 2
    malla = bpy.data.meshes.new(nombre); o = bpy.data.objects.new(nombre, malla); esc.collection.objects.link(o)
    ancho = ANILLOS + 1
    malla.from_pydata([(0, 0, 0)] * ((M_ + 1) * ancho), [], [(a * ancho + b, (a + 1) * ancho + b, (a + 1) * ancho + b + 1, a * ancho + b + 1) for a in range(M_) for b in range(ANILLOS)])
    malla.materials.append(material)

    def pos(forma):
        pts = curva(*formas[forma])
        if tipo:
            pts = capa(pts, tipo)
        out = []
        for k in range(M_ + 1):
            (xa, za), (xb, zb) = pts[k], pts[(N - k) % N]
            for r in range(ancho):
                u = r / ANILLOS; p, n = rayo(cab, (xa + (xb - xa) * u, -4, z0 + za + (zb - za) * u), (0, 1, 0))
                out.append(p + (n * 0.4 + Vector((0, -0.6, 0))) * sep)
        return out
    o.shape_key_add(name='Basis', from_mix=False)
    for v, k, p in zip(malla.vertices, o.data.shape_keys.key_blocks['Basis'].data, pos('cerrada')):
        v.co = p; k.co = p
    for f in FORMAS[1:]:
        k = o.shape_key_add(name=f, from_mix=False); k.value = 0
        for d, p in zip(k.data, pos(f)):
            d.co = p
    activar(o); bpy.ops.object.shade_smooth()
    return o


def boca(cab, z0, formas, M, sep=0.006):
    return [calco('Boca', M['boca'], sep, cab, z0, formas), calco('Lengua', M['lengua'], sep + 0.003, cab, z0, formas, 'lengua'),
            calco('Dientes', M['dientes'], sep + 0.006, cab, z0, formas, 'dientes')]


def brazo(lado, hombro, codo, manga, mano, material):
    """Brazo colgando recto desde el hombro. El codo es otro punto de giro. mano(sx) devuelve las piezas de la mano ya colocadas
    respecto al codo (hacia abajo). La app lo levanta: palma siempre hacia delante."""
    sx = 1 if lado == 'I' else -1
    b = vacio('Brazo' + lado, (hombro[0] * sx, hombro[1], hombro[2])); b.rotation_mode = 'QUATERNION'
    a = vacio('Antebrazo' + lado, (0, 0, -codo), b); a.rotation_mode = 'QUATERNION'
    tubo('MangaA' + lado, [((0, 0, 0.02), manga * 1.02), ((0, 0, -codo * 0.5), manga), ((0, 0, -codo), manga * 0.9)], material).parent = b
    esfera('Hombro' + lado, (0, 0, 0), (manga * 1.04,) * 3, 32, 16, material).parent = b
    esfera('Codo' + lado, (0, 0, 0), (manga * 0.9,) * 3, 32, 16, material).parent = a
    for o in mano(sx):
        o.parent = a
    return b


def terminar(del_cuerpo, cuello):
    """Jerarquía, retrato de prueba (FOTO=ruta.png) y exportación."""
    raiz, cuerpo, piv = vacio('Raiz', (0, 0, 0)), vacio('Cuerpo', (0, 0.1, 0.0)), vacio('Cabeza', cuello)
    colgar(cuerpo, raiz); colgar(piv, raiz)
    for o in del_cuerpo:
        colgar(o, cuerpo)
    for o in list(esc.objects):
        if o.parent is None and o is not raiz:
            colgar(o, piv)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath=SALIDA, export_format='GLB', export_apply=False, export_morph=True, export_morph_normal=False, export_yup=True, export_cameras=False, export_lights=False)
    print(f'OK -> {SALIDA} · {sum(len(o.data.polygons) for o in esc.objects if o.type == "MESH")} caras · {os.path.getsize(SALIDA)} bytes')
