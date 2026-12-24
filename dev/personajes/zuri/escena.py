# Zuri de cintura arriba para la app: pose de tres cuartos, luz de ventana y cámara. Lo usan capas.py (las capas) y cafe.py (el decorado).
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from piernas import *
from armar import *
from mathutils import Matrix
ANCHO, ALTO = int(os.environ.get('ANCHO', 1200)), 0; ALTO = round(ANCHO * 1.25)
GIRO = 27.0                                          # cuánto se ve de costado el cuerpo
CARA_G = 14.0                                       # la cabeza se vuelve hacia quien la mira
LADEO = -3.0                                         # y cae un poco hacia un lado
CENTRO_X, CENTRO_Z, ALTO_U, DIST = -.060, .275, 2.52, 9.0   # encuadre: centro, alto visible (en unidades) y distancia de la cámara
CUELLO = Vector((0, .10, .04))                       # eje sobre el que gira la cabeza
MIRA_CAM = GIRO - CARA_G                             # mirada que apunta a la cámara
def camara():
    e = bpy.context.scene; cd = bpy.data.cameras.new('Cam'); c = bpy.data.objects.new('Cam', cd); e.collection.objects.link(c); e.camera = c; a = math.radians(GIRO); ad = Vector((math.sin(a), -math.cos(a), 0)); der = Vector((math.cos(a), math.sin(a), 0))
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.lens = 36 * DIST / ALTO_U; c.location = ad * DIST + der * CENTRO_X + Vector((0, 0, CENTRO_Z)); c.rotation_euler = (math.pi / 2, 0, a); e.render.resolution_x, e.render.resolution_y = ANCHO, ALTO; bpy.context.view_layer.update(); return c
def px(p):
    """Punto del mundo → píxel de la imagen."""
    from bpy_extras.object_utils import world_to_camera_view as w; q = w(bpy.context.scene, bpy.context.scene.camera, Vector(p)); return [round(q.x * ANCHO, 1), round((1 - q.y) * ALTO, 1)]
def matriz_cabeza(): return Matrix.Translation(CUELLO) @ Matrix.Rotation(math.radians(CARA_G), 4, 'Z') @ Matrix.Rotation(math.radians(LADEO), 4, 'Y') @ Matrix.Translation(-CUELLO)
def en_camara(x, y, z):
    """Coordenadas vistas desde la cámara: x a la derecha, y hacia el fondo, z arriba."""
    a = math.radians(GIRO); return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z)
def luces():
    o = (0, -.1, .4)
    luz(en_camara(-4.2, -3.6, 3.0), o, 3.2, 330, '#fff0dc')        # ventana: principal, cálida, desde la izquierda
    luz(en_camara(3.6, -5.0, 1.6), o, 4.0, 120, '#eaf1ff')         # relleno del local
    luz(en_camara(2.6, 3.4, 2.6), o, 1.6, 300, '#ffe2b8')          # contraluz de sol, por la derecha
    luz(en_camara(-2.8, 3.2, 2.4), o, 1.6, 150, '#fff3e0')         # contraluz de la ventana
    mundo('#fff6ea', .42)
# ---------- brazo que saluda ----------
CODO = np.array([.600, .066, -.560])
def brazo_pose(f):
    """f = 0 colgando, 1 arriba saludando. El codo no se mueve; el antebrazo gira hacia fuera y al frente."""
    ang = math.radians(-82 + 158 * f); fu = nz(np.array([.60 + .25 * f, -.62 + .40 * f, 0])); d = np.cos(ang) * fu * (.45 + .55 * math.sin(math.pi * min(1, f * 1.0 + .0001)) if f < 1 else .45) + np.array([0, 0, 1.0]) * math.sin(ang); d = nz(d); arriba = np.array([[.290, .03, -.110], [.395, .045, -.150], [.510, .066, -.33]])
    return np.concatenate([arriba, [CODO], [CODO + d * .245], [CODO + d * .440]]), [.118, .140, .148, .140, .128, .110]

def vaso(p, M_=None):
    """Vaso de café para llevar: cartón blanco, faja kraft con la «H» y tapa. p = centro."""
    a = np.linspace(0, 2 * np.pi, 64, endpoint=False); giro = lambda perf, m, n: malla(n, np.array([[(r * math.cos(w), r * math.sin(w), z) for w in a] for r, z in perf]).reshape(-1, 3), rejilla(len(perf), 64, True), m)
    b, k, t = mat('VasoB', '#efe9df', .55, .3), mat('Kraft', '#b98d5e', .9, .1), mat('Tapa', '#2b2624', .35, .4); bump(k, 'onda', 60, .3, .002, 'Object', (1, 1, .02)); o = [giro([(0, -.170), (.070, -.170), (.074, -.165), (.101, .150), (.101, .155)], b, 'Vaso'), giro([(.0835, -.085), (.0865, -.085), (.0985, .070), (.0955, .070)], k, 'Faja'), giro([(.100, .146), (.1085, .150), (.1085, .164), (.103, .168), (.099, .190), (.094, .194), (.088, .190), (.086, .184), (0, .184)], t, 'Tapa')]
    for q in o: q.location = p; q.rotation_euler = (math.radians(4), math.radians(-5), 0)
    return o
