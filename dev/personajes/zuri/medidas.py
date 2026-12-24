# Fotos del modelo con el encuadre exacto de la referencia + puntos de la cara. Las lee medir.mjs. Uso: b.sh medidas.py -- cuerpo | cara | guino
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from piernas import *
from armar import *
SAL = os.path.join(RAIZ, 'medida'); os.makedirs(SAL, exist_ok=True); que = sys.argv[sys.argv.index('--') + 1]; MU = int(os.environ.get('MU', 12)); limpia()
s = cabeza_completa(EXP['guino' if que == 'guino' else 'reposo'], 1.0 if que != 'cuerpo' else .4); m, _ = cuerpo_completo()
if que == 'cuerpo': abajo(m)
T('modelo'); estudio()
if que == 'cara': bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'zuri.blend'), compress=True)
ajustes(1024 if que == 'cuerpo' else 1536, MU, transparente=True)
if que == 'cuerpo':
    for v in ('frente', 'lado', 'atras'): camara_cuerpo(v, 1024); gira_ojos({'frente': 0, 'lado': 18, 'atras': -18}[v]); foto(os.path.join(SAL, 'cuerpo-%s.png' % v))
elif que == 'cara':
    camara_orto('frente'); foto(os.path.join(SAL, 'cara.png')); px = lambda p: [round(CX + float(p[0]) * 1000, 1), round(1536 - float(p[2]) * 1000, 1)]; P = {}
    for l, n in ((1, 'I'), (-1, 'D')):
        a, e = math.radians(l * 10 + s.po['mira'][0]), math.radians(s.po['mira'][1] - 1.5); P['ojo' + n] = px(C0 * [l, 1, 1] + RO * np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])); P['orificio' + n] = px(s.nariz * [l, 1, 1]); P['comisura' + n] = px(s.V[s.eU[-1 if l < 0 else 0]]); P['oreja' + n] = px(s.base_oreja[l])
    json.dump(P, open(os.path.join(SAL, 'puntos.json'), 'w'), indent=1); print('PUNTOS', P); print('PUNTOS oreja con la cuenta anterior', [px(s.media_oreja[l]) for l in (1, -1)])
else: camara_marco(0, .56, 1.98, 30, (1400, 1400)); foto(os.path.join(SAL, 'guino.png'))
