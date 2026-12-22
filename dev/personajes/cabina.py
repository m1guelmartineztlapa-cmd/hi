# La cabina de radio de Zuri, de noche: ventana a la ciudad, espuma acústica, letrero ON AIR, discos, lámpara y micrófono. Todo propio.
# Prueba suelta: blender --background --python cabina.py -- salida.png
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cine import *

fondo = 2.7
TAP = [mat('Disco%d' % i, c, 0.6) for i, c in enumerate(('#7a2f3a', '#a06a24', '#b8a888', '#234a5c', '#5b3a78', '#2f5a45', '#1a1620', '#8a3c22'))]


def montar():
    def caja(n, pos, t, m, r=0.0):
        bpy.ops.mesh.primitive_cube_add(size=1, location=pos); o = bpy.context.active_object; o.name = n; o.scale = t; o.rotation_euler = (0, r, 0); o.data.materials.append(m); return o
    MADERA = relieve(mat('Madera', '#3b2114', 0.45, 0.4), 'ruido', 5, 0.3, 0.02, (1, 1, 9)); PARED = mat('Pared', '#1b1430', 0.9)
    caja('Pared', (0, fondo + 0.5, 1.6), (12, 0.1, 8), PARED)
    ESP = [relieve(mat('Espuma%d' % i, c, 0.95, 0.1), 'ruido', 160, 0.4, 0.004) for i, c in enumerate(('#2d2350', '#231b40', '#3a2c66'))]
    for i in range(-1, 9):                                                                                  # paneles de espuma acústica: cuñas que alternan sentido
        for k in range(9):
            x, zz, m = -0.05 + i * 0.44, -0.9 + k * 0.44, R.choice(ESP)
            for q in range(4):
                d = (q - 1.5) * 0.11; o = caja('Cuna', (x + (d if (i + k) % 2 else 0), fondo + 0.36, zz + (0 if (i + k) % 2 else d)), (0.076, 0.076, 0.43), m); o.rotation_euler = (0, 0, math.radians(45)) if (i + k) % 2 else (0, math.radians(90), 0)
                if not (i + k) % 2: o.rotation_euler = (math.radians(45), math.radians(90), 0) if False else (math.radians(45), 0, 0); o.scale = (0.43, 0.076, 0.076)
    MARCO = mat('Marco2', '#17121c', 0.4)                                                                   # ventana a la ciudad
    for x, w_ in ((-3.0, 0.09), (-1.75, 0.06), (-0.50, 0.11)): caja('M', (x, fondo + 0.30, 1.75), (w_, 0.18, 3.4), MARCO)
    for zz in (0.08, 3.42): caja('M', (-1.75, fondo + 0.30, zz), (2.6, 0.22, 0.10), MARCO)
    LUCES = [luz_propia(mat('Ciudad%d' % i, c), c, f) for i, (c, f) in enumerate((('#ffb45a', 5), ('#ffd9a0', 4), ('#ffa35a', 4), ('#8fb8ff', 3), ('#ffcf90', 4), ('#ffe9c9', 6)))]
    EDIF = [mat('Edif%d' % i, c, 0.95, 0.05) for i, c in enumerate(('#141a38', '#0f142c', '#1a2146'))]
    CIELO = luz_propia(mat('Cielo', '#1b2352'), '#26306e', 0.55); caja('Cielo', (-1.75, fondo + 0.46, 1.75), (2.5, 0.02, 3.3), CIELO); esfera('Luna', (-1.18, fondo + 0.43, 2.95), (0.13, 0.02, 0.13), 24, 12, luz_propia(mat('Luna', '#fff1d0'), '#ffe9c4', 3.2))
    x = -3.0
    while x < -0.5:                                                                                     # edificios con ventanas encendidas
        a, h = R.uniform(0.26, 0.42), R.uniform(0.9, 2.35); caja('Edificio', (x + a / 2, fondo + 0.42, 0.1 + h / 2), (a * 0.94, 0.03, h), R.choice(EDIF)); tono = R.choice(LUCES)
        for u in range(int(a / 0.075)):
            for v in range(int(h / 0.105)):
                if R.random() < 0.36:
                    caja('Ventana', (x + 0.045 + u * 0.075, fondo + 0.40, 0.16 + v * 0.105), (0.034, 0.01, 0.050), tono if R.random() < 0.75 else R.choice(LUCES))
        x += a
    caja('Balda', (1.75, fondo + 0.05, 1.12), (2.6, 0.42, 0.06), MADERA); x = 0.62
    while x < 1.05:
        g = R.uniform(0.03, 0.06); caja('D', (x, fondo + 0.02, 1.47), (g * 0.9, 0.36, R.uniform(0.60, 0.64)), R.choice(TAP), R.uniform(-0.03, 0.03)); x += g
    esfera('Lampara', (1.38, fondo - 0.05, 1.52), (0.17, 0.17, 0.17), 32, 16, luz_propia(mat('Globo', '#ffcf8a'), '#ffbe6e', 7)); tubo('Pie', [((1.38, fondo - 0.05, 1.15), 0.03), ((1.38, fondo - 0.05, 1.37), 0.03)], MARCO)
    caja('Letrero', (0.80, fondo + 0.12, 2.72), (0.95, 0.10, 0.34), mat('Marco', '#120d12', 0.4)); bpy.ops.object.text_add(location=(0.80, fondo + 0.05, 2.63), rotation=(math.radians(90), 0, 0)); tx = bpy.context.active_object
    tx.data.body = 'ON AIR'; tx.data.align_x = 'CENTER'; tx.data.size = 0.25; tx.data.extrude = 0.008; tx.data.materials.append(luz_propia(mat('Neon', '#ff4a3a'), '#ff2f22', 14))
    MET, ORO = mat('Micro', '#2b2a30', 0.28, 0.6), mat('Oro', '#c99a4c', 0.25, 0.8)
    for m in (MET, ORO): nodos(m)[2].inputs['Metallic'].default_value = 1
    relieve(MET, 'celda', 46, 0.8, 0.02); mx = Vector((0.66, -1.05, 1.16)); esfera('Mic', mx, (0.135, 0.135, 0.20), 48, 32, MET, (0, -22, 0)); tubo('Aro', [(mx + Vector((math.cos(a) * 0.145, math.sin(a) * 0.145, -0.03 - 0.05 * math.cos(a))), 0.014) for a in [k / 24 * 2 * math.pi for k in range(25)]], ORO)
    tubo('Brazo', [(mx + Vector((0.06, 0, -0.17)), 0.035), (mx + Vector((0.26, 0.05, -0.62)), 0.030), (mx + Vector((0.75, 0.1, -1.3)), 0.030)], mat('Tubo', '#17151a', 0.35, 0.6))


if __name__ == '__main__':                                                                             # capas «fondo» (sin micrófono) y «micro» (solo el micrófono)
    montar(); mic = [o for o in esc.objects if o.name.split('.')[0] in ('Mic', 'Aro', 'Brazo')]
    luces(); camara(); ajustes()
    for o in mic: o.hide_render = True
    bpy.ops.render.render(write_still=True)
    for o in esc.objects:
        if o.type in ('MESH', 'FONT'): o.hide_render = o not in mic
    esc.render.film_transparent = True; esc.render.filepath = SALIDA.replace('fondo', 'micro'); bpy.ops.render.render(write_still=True); print('OK render')
