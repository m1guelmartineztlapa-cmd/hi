# Herramientas de calidad de cine: materiales con relieve, pelo, luz de estudio, cámara y render.
from comun import *
import random
from mathutils.bvhtree import BVHTree

LADO, MUESTRAS = int(os.environ.get('LADO', 480)), int(os.environ.get('MUESTRAS', 48))
R = random.Random(7)
CAB, PIVOTE = float(os.environ.get('CAB', 0.80)), Vector((0, 0.10, 1.36))                       # tamaño de la cabeza respecto al cuerpo y punto donde gira
GIRO, BAJA = float(os.environ.get('GIRO', 12)), Vector((0, 0, -0.13))                                    # cabeza girada hacia ti y cuello más corto
CAMX = float(os.environ.get('CAMX', 1.75))
def gira(v, g): a = math.radians(g); return Vector((v.x * math.cos(a) - v.y * math.sin(a), v.x * math.sin(a) + v.y * math.cos(a), v.z))
def HC(p): return PIVOTE + BAJA + gira(Vector(p) - PIVOTE, GIRO) * CAB
def HI(p): return PIVOTE + gira(Vector(p) - PIVOTE - BAJA, -GIRO) / CAB
import time
T0 = time.time()
def T(x): print('TIEMPO', x, round(time.time() - T0), flush=True)


def nodos(m):
    return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']


def relieve(m, tipo, escala, fuerza, dist=0.01, estira=(1, 1, 1), detalle=6):
    """Relieve por textura (punto, pana, cuero, madera…)."""
    n, l, p = nodos(m)
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = estira
    t = n.new({'ruido': 'ShaderNodeTexNoise', 'onda': 'ShaderNodeTexWave', 'celda': 'ShaderNodeTexVoronoi'}[tipo]); t.inputs['Scale'].default_value = escala
    if tipo == 'ruido':
        t.inputs['Detail'].default_value = detalle
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = fuerza; b.inputs['Distance'].default_value = dist
    l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], t.inputs['Vector'])
    l.new(t.outputs['Distance' if tipo == 'celda' else ('Color' if tipo == 'onda' else 0)], b.inputs['Height'])
    if p.inputs['Normal'].links:
        l.new(p.inputs['Normal'].links[0].from_socket, b.inputs['Normal'])
    l.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def luz_propia(m, color, f):
    p = nodos(m)[2]; p.inputs['Emission Color'].default_value = lin(color); p.inputs['Emission Strength'].default_value = f
    return m


def tela(nombre, color, canal=False):
    m = mat(nombre, color, 0.92, 0.15); p = nodos(m)[2]
    p.inputs['Sheen Weight'].default_value = 0.55; p.inputs['Sheen Roughness'].default_value = 0.45
    if canal: relieve(m, 'onda', 13, 0.85, 0.016, (1, 0.35, 0.0))
    relieve(m, 'onda', 60, 0.35, 0.004, (1, 1, 1)); relieve(m, 'ruido', 230, 0.8, 0.006); relieve(m, 'ruido', 7, 0.35, 0.03, detalle=2)
    return m


def pelo(o, cuantos, largo, grosor, peina, zona=None, hijos=12, rizo=0.0, seed=1):
    """Pelo corto que nace de la superficie y toma su color. peina = hacia dónde se acuesta. zona(p) = 0..1 largo."""
    if zona:
        g = o.vertex_groups.new(name='largo')
        for v in o.data.vertices:
            w = zona(o.matrix_world @ v.co)
            if w > 0.01:
                g.add([v.index], w, 'REPLACE')
    activar(o); bpy.ops.object.particle_system_add(); ps = o.particle_systems[-1]; s = ps.settings; ps.seed = seed
    s.type = 'HAIR'; s.count = cuantos; s.hair_length = largo; s.use_advanced_hair = True; s.normal_factor = largo * 0.42; s.object_align_factor = Vector(peina) * largo * 0.9; s.factor_random = largo * 0.16
    s.child_type = 'INTERPOLATED'; s.rendered_child_count = hijos; s.child_length = 1; s.child_length_threshold = 0.2; s.roughness_1 = rizo or 0.006; s.roughness_endpoint = 0.010; s.clump_factor = 0.25
    s.root_radius = grosor; s.tip_radius = 0.12; s.radius_scale = 0.01; s.use_modifier_stack = True; s.render_step = 3; s.hair_step = 4; s.use_hair_bspline = True
    if zona:
        ps.vertex_group_density = g.name; ps.vertex_group_length = g.name                              # g.name: Blender lo renombra si ya hay otro


def area(pos, hacia, tam, f, color):
    d = bpy.data.lights.new('L', 'AREA'); d.energy = f; d.size = tam; d.color = lin(color)[:3]; o = bpy.data.objects.new('L', d); esc.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
def luces(fondo=2.7):
    area((-2.3, -3.0, 3.6), (0, -0.3, 1.8), 0.9, 400, '#ffe2c0'); area((3.1, -1.6, 1.5), (0, -0.2, 1.4), 1.6, 85, '#9db0ff'); area((2.2, 2.0, 3.0), (0, 0, 1.7), 0.8, 420, '#ffd9b8'); area((-2.4, 1.7, 2.3), (0, 0, 1.4), 0.8, 380, '#7a5cff'); area((0, fondo - 1.6, 4.2), (0, fondo, 1.2), 2.5, 40, '#ffb066')
    w = bpy.data.worlds.new('W'); esc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#1a1533'); w.node_tree.nodes['Background'].inputs[1].default_value = 0.20


def camara():
    cd = bpy.data.cameras.new('C'); cd.lens = float(os.environ.get('LENTE', 80)); cam = bpy.data.objects.new('C', cd); esc.collection.objects.link(cam); esc.camera = cam; cam.location = (CAMX, -7.5, 1.95 - 0.10); mira = Vector((0.0, -0.2, float(os.environ.get('MIRA_Z', 1.31)))); cam.rotation_euler = (mira - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cd.dof.use_dof = True; cd.dof.aperture_fstop = 1.1; cd.dof.focus_distance = (HC((0.258, -0.500, 2.05)) - cam.location).length - 0.12
    bpy.context.view_layer.update()


def ajustes():
    esc.render.engine = 'CYCLES'; c = esc.cycles; c.samples = MUESTRAS; c.use_denoising = True; c.use_adaptive_sampling = True; c.max_bounces = 5; esc.render.use_persistent_data = True
    esc.cycles_curves.shape = 'RIBBONS'; esc.view_settings.view_transform = 'AgX'
    for look in ('AgX - High Contrast', 'AgX - Medium High Contrast', 'Medium High Contrast'):
        try: esc.view_settings.look = look; break
        except TypeError: pass
    esc.render.resolution_x, esc.render.resolution_y = LADO, round(LADO * 1.25); esc.render.filepath = SALIDA; esc.render.image_settings.file_format = 'PNG'


def render():
    luces(); camara(); ajustes()
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('OK render', round(time.time() - t0), 's')
