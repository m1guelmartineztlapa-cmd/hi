# Eva, la tutora cálida de «hi». Modelo propio hecho 100 % por código en Blender (sin arte ni modelos ajenos).
# Rasgos: melena corta granate con raya al lado, pinza amarilla, aretes y suéter turquesa.
# Uso:  blender --background --python eva.py -- <salida.glb>      Piezas y nombres: ver comun.py
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *

PIEL, RUBOR, PELO, PELO_LUZ = lin('#f8c39d'), lin('#ea7f6d'), lin('#4a1535'), lin('#8a2f5c')
M = {
    'parpado': mat('Parpado', '#efb08a', 0.55), 'pestana': mat('Pestana', '#2a1020', 0.5),
    'esclera': mat('Esclera', '#fdfbf8', 0.18, 0.6), 'aro': mat('IrisAro', '#2b140c', 0.2, 0.6),
    'iris': mat('Iris', '#8a4b22', 0.2, 0.6), 'pupila': mat('Pupila', '#0b0607', 0.12, 0.7),
    'brillo': mat('Brillo', '#ffffff', 0.1), 'ceja': mat('Ceja', '#4a1a35', 0.6),
    'boca': mat('Boca', '#6d1a26', 0.5), 'dientes': mat('Dientes', '#fffaf2', 0.3, 0.5), 'lengua': mat('Lengua', '#e8707c', 0.45),
    'sueter': mat('Sueter', '#12a594', 0.85, 0.1), 'cuello': mat('CuelloSueter', '#0c8779', 0.85, 0.1),
    'oro': mat('Oro', '#f6bd3a', 0.28, 0.7),
}
M['brillo'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
M['brillo'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.8

# ---------- Cabeza ----------
C = Vector((0, 0, 2.0))
RX, RY, RZ = 0.68, 0.62, 0.70
cab = esfera('CabezaMalla', (0, 0, 0), (1, 1, 1), 96, 64)
for v in cab.data.vertices:
    x, y, z = v.co
    ab = max(0.0, -z)
    fx = 1 - 0.27 * ab ** 1.9 + 0.045 * math.exp(-((z + 0.30) / 0.26) ** 2)      # mejillas llenas y barbilla fina
    fy = 1 - 0.10 * ab ** 2 + (0.05 * ab ** 1.5 if y < 0 else 0)
    v.co = Vector((x * RX * fx, y * RY * fy, z * RZ)) + C
nariz = esfera('Nariz', (0, -0.625, 1.835), (0.062, 0.06, 0.052))
puente = esfera('Puente', (0, -0.575, 1.93), (0.045, 0.055, 0.11))
orej = [esfera('Or', (0.665 * s, 0.03, 1.90), (0.07, 0.10, 0.135), rot=(0, 10 * s, -18 * s)) for s in (1, -1)]
cab = juntar([cab, nariz, puente] + orej, 'CabezaMalla')
fundir(cab, 0.02, 6, 15000)


def color_piel(p, n):
    r = 0
    for s in (1, -1):
        d = (Vector((p.x, 0, p.z)) - Vector((0.36 * s, 0, 1.765))); r += 0.62 * math.exp(-(d.x / 0.13) ** 2 - (d.z / 0.095) ** 2) * (p.y < -0.2)
    r += 0.30 * math.exp(-((p - Vector((0, -0.68, 1.83))).length / 0.075) ** 2)
    r += 0.35 * (abs(p.x) > 0.66)
    return mezcla(PIEL, RUBOR, r)


pintar(cab, 'Piel', color_piel, 0.52, 0.32)

# ---------- Cara ----------
OJOS = {'I': Vector((0.262, -0.402, 1.975)), 'D': Vector((-0.262, -0.402, 1.975))}
ojos(OJOS, 0.186, 1.27, M)
cejas(OJOS, cab, [(-0.135, -0.022, 0.012), (-0.05, 0.018, 0.025), (0.05, 0.026, 0.022), (0.145, -0.022, 0.006)], 2.325, M['ceja'])
boca(cab, 1.635, {
    'cerrada': (0.135, 0.010, 0.012, 0.038, 0.012), 'abierta': (0.115, 0.022, 0.098, 0.014), 'o': (0.062, 0.040, 0.058, 0.0),
    'e': (0.140, 0.014, 0.052, 0.022, 0.006), 'sonrisa': (0.165, 0.012, 0.075, 0.058, 0.026), 'risa': (0.170, 0.014, 0.118, 0.052, 0.030),
    'media': (0.135, 0.010, 0.012, 0.030, 0.010, 0.022), 'duda': (0.105, 0.010, 0.011, -0.012, 0.0, -0.022)}, M)

# ---------- Melena: casco + mechones gruesos, fundidos como plastilina ----------
H = Vector((0, 0.05, 2.03))


def P(az, el, k=1.0):
    """Punto sobre el cráneo: az 0 = frente, + hacia su izquierda (+X); el = altura en grados; k = distancia."""
    a, e = math.radians(az), math.radians(el)
    return tuple(H + Vector((math.sin(a) * math.cos(e) * 0.73, -math.cos(a) * math.cos(e) * 0.69, math.sin(e) * 0.76)) * k)


pz = [esfera('p', (0, 0.17, 2.13), (0.745, 0.64, 0.735)), esfera('p', (0, 0.32, 1.72), (0.70, 0.42, 0.56))]
RAYA = (30, 66)                                                         # de aquí nace el flequillo


def mechon(*pts):
    pz.append(tubo('p', pts))


# Flequillo largo: barre la frente hacia su derecha (-X)
mechon((P(34, 72, 1.0), 0.10), (P(12, 58, 1.07), 0.15), (P(-22, 44, 1.08), 0.15), (P(-52, 24, 1.07), 0.11), (P(-68, 4, 1.06), 0.02))
mechon((P(30, 70, 1.0), 0.10), (P(4, 66, 1.07), 0.15), (P(-40, 54, 1.08), 0.16), (P(-68, 30, 1.09), 0.14), (P(-80, 6, 1.09), 0.03))
mechon((P(36, 66, 1.0), 0.08), (P(20, 52, 1.05), 0.11), (P(-2, 40, 1.06), 0.10), (P(-26, 31, 1.06), 0.055), (P(-38, 25, 1.06), 0.01))
# Flequillo corto: hacia su izquierda (+X)
mechon((P(26, 72, 1.0), 0.10), (P(48, 54, 1.07), 0.14), (P(66, 32, 1.08), 0.13), (P(76, 8, 1.08), 0.03))
mechon((P(34, 64, 1.0), 0.07), (P(46, 44, 1.05), 0.085), (P(58, 26, 1.06), 0.05), (P(64, 14, 1.06), 0.01))
# Lados: caen hasta la mandíbula y se meten hacia dentro
for s in (1, -1):
    mechon((P(74 * s, 52, 0.90), 0.13), ((0.80 * s, -0.10, 2.02), 0.16), ((0.80 * s, -0.16, 1.66), 0.16), ((0.67 * s, -0.27, 1.38), 0.10), ((0.55 * s, -0.36, 1.27), 0.015))
    mechon((P(98 * s, 50, 0.88), 0.14), ((0.83 * s, 0.12, 1.95), 0.18), ((0.82 * s, 0.10, 1.58), 0.18), ((0.69 * s, 0.00, 1.27), 0.12), ((0.56 * s, -0.10, 1.16), 0.02))
    mechon((P(125 * s, 48, 0.88), 0.15), ((0.70 * s, 0.38, 1.90), 0.20), ((0.68 * s, 0.38, 1.52), 0.20), ((0.52 * s, 0.30, 1.20), 0.14), ((0.40 * s, 0.22, 1.12), 0.03))
mechon((P(30, 74, 0.98), 0.06), (P(20, 92, 1.10), 0.045), (P(-30, 100, 1.16), 0.012))  # pelito rebelde
pelo = juntar(pz, 'Crin')
fundir(pelo, 0.019, 3, 20000)


def color_pelo(p, n):
    t = 0.20 + 0.45 * max(0.0, (p.z - 1.5) / 1.3) + 0.55 * math.exp(-((p.z - 2.52) / 0.12) ** 2) * (n.y < 0.2)
    t *= 0.80 + 0.35 * math.sin(math.atan2(p.x - 0.33, -(p.y + 0.2)) * 13 + p.z * 5)   # vetas suaves que salen de la raya
    return mezcla(PELO, PELO_LUZ, t)


pintar(pelo, 'Pelo', color_pelo, 0.40, 0.45)

# Pinza y aretes
q, nq = rayo(pelo, (2.2, -2.6, 2.60), Vector((0.30, -0.20, 2.40)) - Vector((2.2, -2.6, 2.60)))
bpy.ops.mesh.primitive_cube_add(size=1); pin = bpy.context.active_object; pin.name = 'Pinza'; pin.scale = (0.31, 0.06, 0.095)
bpy.ops.object.transform_apply(scale=True); modif(pin, 'BEVEL', width=0.024, segments=4); activar(pin); bpy.ops.object.shade_smooth()
pin.data.materials.append(M['oro']); pin.rotation_mode = 'QUATERNION'
pin.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(nq) @ Euler((0, math.radians(38), 0)).to_quaternion(); pin.location = q + nq * 0.022

# ---------- Cuerpo ----------
cue = juntar([esfera('b', (0, 0.10, 0.10), (0.62, 0.40, 0.72)), esfera('b', (0, 0.10, 0.60), (0.46, 0.32, 0.34)),
              esfera('b', (0.41, 0.12, 0.45), (0.25, 0.27, 0.29)), esfera('b', (-0.41, 0.12, 0.45), (0.25, 0.27, 0.29))], 'CuelloMalla')
fundir(cue, 0.03, 14, 7000); cue.data.materials.clear(); cue.data.materials.append(M['sueter'])
gar = tubo('Garganta', [((0, 0.10, 0.70), 0.21), ((0, 0.08, 1.05), 0.185), ((0, 0.06, 1.50), 0.20)]); pintar(gar, 'PielCuello', lambda p, n: mezcla(PIEL, lin('#c87f5e'), (p.z - 0.95) / 0.42), 0.55, 0.25)
bpy.ops.mesh.primitive_torus_add(major_radius=0.27, minor_radius=0.075, major_segments=72, minor_segments=20, location=(0, 0.09, 0.93), rotation=(math.radians(9), 0, 0))
col = bpy.context.active_object; col.name = 'Bufanda'
for v in col.data.vertices:                                                   # canalé del cuello del suéter
    a = math.atan2(v.co.y, v.co.x); k = 1 + 0.018 * math.cos(a * 36); v.co.x *= k; v.co.y *= k; v.co.z *= 1.15
bpy.ops.object.shade_smooth(); col.data.materials.append(M['cuello'])
for o in (cue, gar, col):
    for v in o.data.vertices:
        w = o.matrix_world @ v.co
        if o is cue:
            w.x *= 0.86
        if o is not gar or w.z < 1.3:
            w.z += 0.20
        v.co = o.matrix_world.inverted() @ w
are = [esfera('Arete', (0.655 * s, -0.10, 1.735), (0.034,) * 3, 20, 12, M['oro']) for s in (1, -1)]



def mano(sx):
    """Antebrazo con puño del suéter y mano abierta (dedos hacia abajo, pulgar hacia fuera)."""
    m = tubo('MangaB', [((0, 0, 0.02), 0.164), ((0, 0, -0.20), 0.154), ((0, 0, -0.36), 0.135)], M['sueter'])
    pu = tubo('Puno', [((0, 0, -0.33), 0.140), ((0, 0, -0.42), 0.128)], M['cuello'])
    dedos = [esfera('d', (0, 0, -0.55), (0.118, 0.062, 0.125))]
    for x, l in ((-0.080, 0.150), (-0.028, 0.185), (0.028, 0.180), (0.080, 0.145)):
        dedos.append(tubo('d', [((x, 0, -0.60), 0.034), ((x * 1.18, -0.01, -0.63 - l * 0.5), 0.034), ((x * 1.32, -0.02, -0.63 - l), 0.029)]))
    dedos.append(tubo('d', [((0.06 * sx, 0, -0.52), 0.040), ((0.135 * sx, -0.02, -0.57), 0.037), ((0.185 * sx, -0.03, -0.65), 0.030)]))
    ma = juntar(dedos, 'Mano'); fundir(ma, 0.011, 4, 2600); pintar(ma, 'PielMano', lambda p, n: PIEL, 0.52, 0.32)
    return [m, pu, ma]


brazos = [brazo(l, (0.42, 0.10, 0.50), 0.44, 0.176, mano, M['sueter']) for l in 'ID']
terminar([cue, gar, col] + brazos, (0, 0.10, 1.40))
