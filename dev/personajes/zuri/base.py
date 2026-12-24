# Herramientas comunes de la Zuri nueva: colores, materiales, luz, cámara y fotos de comparación con la imagen de Miguel.
# Medidas: 1 unidad = 1000 píxeles de los recortes «cabeza-*» (1536 px). X = izquierda del personaje (+), Y = atrás (+), Z = arriba.
import bpy, math, os, sys, time
import numpy as np
from mathutils import Vector
AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.environ.get('HI_ZURI') or os.path.dirname(AQ)  # carpeta con las imágenes de partida; ahí se escribe todo
sys.path.insert(0, AQ)
CX, CY = 748, 920                                   # centro de la cara en el recorte de frente, y centro del cuello en el de perfil
T0 = time.time()
def T(x): print('TIEMPO', x, round(time.time() - T0, 1), flush=True)
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)
def mat(nombre, color, rug=0.6, esp=0.3):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(color); p.inputs['Roughness'].default_value = rug; p.inputs['Specular IOR Level'].default_value = esp
    return m
def malla(nombre, V, F, m=None, suave=True):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(v) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.update()
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    if suave: me.shade_smooth()
    return o
def rejilla(nu, nv, cierra=False, base=0):
    """Caras de una rejilla de nu filas por nv columnas."""
    f = []
    for i in range(nu - 1):
        for j in range(nv if cierra else nv - 1):
            k = (j + 1) % nv; f.append((base + i * nv + j, base + i * nv + k, base + (i + 1) * nv + k, base + (i + 1) * nv + j))
    return f
def spl(xs, ys, x):
    """Curva cúbica natural que pasa por todos los puntos (ys puede tener varias columnas)."""
    xs = np.asarray(xs, float); ys = np.asarray(ys, float); uno = ys.ndim == 1
    if uno: ys = ys[:, None]
    n = len(xs); h = np.diff(xs); A = np.zeros((n, n)); r = np.zeros((n, ys.shape[1])); A[0, 0] = A[-1, -1] = 1
    for i in range(1, n - 1):
        A[i, i - 1:i + 2] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]; r[i] = 3 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1])
    c = np.linalg.solve(A, r); b = (ys[1:] - ys[:-1]) / h[:, None] - h[:, None] * (2 * c[:-1] + c[1:]) / 3; d = (c[1:] - c[:-1]) / (3 * h[:, None])
    x = np.atleast_1d(np.asarray(x, float)); k = np.clip(np.searchsorted(xs, x) - 1, 0, n - 2); t = (x - xs[k])[:, None]
    s = ys[k] + b[k] * t + c[k] * t ** 2 + d[k] * t ** 3
    return s[:, 0] if uno else s
def suave(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def luz(pos, hacia, tam, f, color='#ffffff'):
    d = bpy.data.lights.new('L', 'AREA'); d.energy = f; d.size = tam; d.color = lin(color)[:3]; o = bpy.data.objects.new('L', d); bpy.context.scene.collection.objects.link(o)
    o.location = pos; o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def mundo(color, f):
    e = bpy.context.scene; w = bpy.data.worlds.new('W'); e.world = w; w.use_nodes = True; n = w.node_tree.nodes['Background']; n.inputs[0].default_value = lin(color); n.inputs[1].default_value = f
VISTAS = {'frente': 0, 'lado': 90, 'atras': 180}     # giro de la cámara alrededor del personaje, en grados (90 = su lado izquierdo)
def camara_orto(vista, lado=1.536):
    """Encuadre idéntico al de los recortes «cabeza-*»."""
    e = bpy.context.scene; cd = bpy.data.cameras.new('C'); cd.type = 'ORTHO'; cd.ortho_scale = lado; c = bpy.data.objects.new('C', cd); e.collection.objects.link(c); e.camera = c
    a = math.radians(VISTAS.get(vista, vista if isinstance(vista, (int, float)) else 0)); cx = lado / 2 - (CX if vista != 'lado' else CY) / 1000
    if vista == 'atras': cx = lado / 2 - 0.762
    # derecha de la cámara: frente +X, lado +Y, atrás -X
    der = Vector((math.cos(a), math.sin(a), 0)); ad = Vector((math.sin(a), -math.cos(a), 0))
    c.location = ad * 8 + der * cx + Vector((0, 0, lado / 2)); c.rotation_euler = (math.pi / 2, 0, a); return c
def ajustes(px=768, muestras=24, alto=None, transparente=False):
    e = bpy.context.scene; e.render.engine = 'CYCLES'; e.cycles.samples = muestras; e.cycles.use_denoising = True; e.cycles.max_bounces = 4; e.render.use_persistent_data = True
    e.render.resolution_x = px; e.render.resolution_y = alto or px; e.render.film_transparent = transparente; e.view_settings.view_transform = 'Standard'; e.render.image_settings.file_format = 'PNG'
def foto(ruta):
    e = bpy.context.scene; e.render.filepath = ruta; t = time.time(); bpy.ops.render.render(write_still=True); print('FOTO', os.path.basename(ruta), round(time.time() - t, 1), 's', flush=True)
def lee(ruta, px=None):
    import OpenImageIO as oiio
    b = oiio.ImageBuf(ruta)
    if px: b = oiio.ImageBufAlgo.resize(b, filtername='lanczos3', roi=oiio.ROI(0, px, 0, px, 0, 1, 0, b.nchannels))
    return b.get_pixels(oiio.FLOAT)
def escribe(ruta, a):
    import OpenImageIO as oiio
    a = np.ascontiguousarray(np.clip(a, 0, 1).astype(np.float32)); o = oiio.ImageBuf(oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], oiio.FLOAT)); o.set_pixels(o.roi, a); o.write(ruta, oiio.UINT8)
def compara(pares, ruta, px=640):
    """Hoja: arriba la referencia, en medio el modelo, abajo los dos mezclados."""
    f = []
    for ref, mod in pares:
        r, m = lee(ref, px)[..., :3], lee(mod, px); a = m[..., 3:4] if m.shape[2] == 4 else 1; m = m[..., :3] * 1.0 + (1 - a) * 0.88 if m.shape[2] == 4 else m
        f.append(np.concatenate([r, m, r * 0.5 + m * 0.5], 0))
    escribe(ruta, np.concatenate(f, 1))
