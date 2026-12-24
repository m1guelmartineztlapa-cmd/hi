# Saca las capas de Zuri para la app. Uso: b.sh capas.py -- <prueba | cuerpo | cabeza | orejas | brazo | bocas:a,b | ojos:a,b | mascara>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from escena import *
SAL = os.environ.get('SAL', os.path.join(RAIZ, 'capas')); os.makedirs(SAL, exist_ok=True); que = sys.argv[sys.argv.index('--') + 1]; MU = int(os.environ.get('MU', 48)); PELO = float(os.environ.get('PELO', 1))
CARA = {'com': (.016, .038, .010), 'comD': (.002, .006, 0), 'ceja': (.30, -.10), 'parp': (.05, .13), 'bajo': (.06, .04)}      # reposo: media sonrisa de un lado y una ceja un poco más alta
BOCAS = {'media': {}, 'poco': dict(mand=4.5, sube=.010, com=(.012, .026, .006), comD=(.002, .006, 0)), 'abierta': dict(mand=11, sube=.030, com=(.008, .018, 0)), 'o': dict(mand=9, sube=.018, redondo=.72, com=(-.016, -.010, -.008), comD=(-.014, -.004, -.004)),
         'e': dict(mand=5.5, sube=.022, com=(.020, .020, .012), comD=(.014, .010, .008)), 'sonrisa': dict(mand=4.2, sube=.022, com=(.024, .056, .018), comD=(.016, .036, .012), pom=.7), 'risa': dict(mand=13, sube=.040, com=(.024, .056, .018), comD=(.020, .046, .016), pom=1),
         'duda': dict(com=(-.014, -.018, 0), comD=(.006, .010, 0)), 'picara': dict(com=(.028, .064, .020), comD=(-.004, -.004, 0), pom=.45), 'guino': dict(mand=5.2, sube=.010, asim=.80, com=(.026, .056, .020), comD=(.004, .012, .003), pom=1.0)}
C = (MIRA_CAM - 3, 0)
OJOS = {**{'c%d' % k: dict(parp=(k / 100, k / 100), bajo=(.30 * k / 100,) * 2, mira=C) for k in (0, 11, 30, 45, 60, 100)}, **{'a%d' % k: dict(parp=(k / 100, k / 100), bajo=(0, 0), mira=(MIRA_CAM + 8, -17)) for k in (0, 11, 30, 45)}, **{'l%d' % k: dict(parp=(k / 100, k / 100), bajo=(0, 0), mira=(MIRA_CAM - 27, 2)) for k in (0, 11, 30, 45)},
        'guino': dict(parp=(1, .02), bajo=(1, .10), feliz=(.85, 0), ceja=(-.20, .42), mira=C), 'ceja': dict(parp=(.0, .30), bajo=(0, .16), ceja=(1.0, -.42), mira=C), 'feliz': dict(parp=(1, 1), bajo=(1, 1), feliz=(.85, .85), ceja=(.25, .25), mira=C), 'rie': dict(parp=(.16, .20), bajo=(.34, .30), ceja=(.36, .20), mira=C)}
NOM_CARA = ('Cabeza', 'Labio', 'Diente', 'Encia', 'Lengua', 'Parpado', 'Pestanas', 'Globo', 'Brillo', 'Pelusa.', 'PelusaCara')
class Zuri:
    def __init__(z):
        z.s = Cara(); z.M = materiales(); z.s.mat_pest = z.M['pest']; h = z.s.bvh.find_nearest(BVEC([.1165, *P2((236, 1088))])); z.s.nariz = np.array(h[0]); z.piel = lee(os.path.join(TR, 'piel.png'))[..., :3]; z.F, z.Lz, z.B = (lee(os.path.join(TR, 'alta-%s.png' % n))[..., :3] for n in ('cara-frente', 'cara-perfil', 'cara-atras'))
        z.raiz = bpy.data.objects.new('RaizCabeza', None); bpy.context.scene.collection.objects.link(z.raiz); z.raiz.matrix_world = matriz_cabeza(); z.cara, z.fijo = [], {}; T('base')
    def _nuevos(z, f):
        antes = set(bpy.data.objects); f(); n = [o for o in bpy.data.objects if o not in antes]
        for o in n: o.parent = z.raiz
        return n
    def pon_fijo(z):
        po = {**REPOSO}; b = RNG.bit_generator
        z.fijo['crin'] = z._nuevos(lambda: crin(z.s, po, z.M, z.Lz, int(96000 * PELO)))
        for l, n in ((1, 'orejaI'), (-1, 'orejaD')): z.fijo[n] = z._nuevos(lambda: oreja(z.s, l, {**po, 'vira': (10, 16)}, z.M, z.F, z.Lz, z.B))
        z.azar = b.state; T('crin y orejas')
    def pon_cara(z, po):
        for o in z.cara: d = o.data; bpy.data.objects.remove(o); (bpy.data.hair_curves if hasattr(d, 'curves') else bpy.data.meshes).remove(d)
        RNG.bit_generator.state = z.azar; po = {**REPOSO, **CARA, 'mira': C, **po}; s = z.s; s.parp = []; s.po = po
        def f():
            cabeza_malla(s, po, z.M)
            for l in (1, -1): s.parpado(l, po, z.M['piel']); ojo(s, l, po, z.M)
            if PELO: pelusa(s, z.M, z.piel, int(110000 * PELO)); [pelusa_parpado(p, z.M, z.piel, int(3600 * PELO), s.P0 * [l, 1, 1]) for p, l in zip(s.parp, (1, -1))]
            brillos(s, po, z.M)
        z.cara = z._nuevos(f)
def visible(objs, camara_=True, hueco=False):
    for o in objs: o.visible_camera = camara_; o.is_holdout = hueco
def recorte(r=None):
    d = bpy.context.scene.render; d.use_border = d.use_crop_to_border = bool(r)
    if r: d.border_min_x, d.border_max_x, d.border_min_y, d.border_max_y = r[0] / ANCHO, r[2] / ANCHO, 1 - r[3] / ALTO, 1 - r[1] / ALTO
def saca(n, r=None): recorte(r); foto(os.path.join(SAL, n + '.png'))
def brazo(f, m):
    """Manga derecha, puño y mano en la pose f, en dos trozos: de hombro a codo (con el codo redondeado) y antebrazo, que nace difuminado."""
    antes = set(bpy.data.objects); g = manga(-1, m, brazo_pose(f)); mano(g, m); n = [o for o in bpy.data.objects if o not in antes]; mg = next(o for o in n if o.name.startswith('Manga')); k = 96; nr = len(mg.data.vertices) // k; V = np.zeros(nr * k * 3, np.float32); mg.data.vertices.foreach_get('co', V); V = V.reshape(nr, k, 3); F_ = lambda a: [q[::-1] for q in rejilla(a, k, True)]
    ce = round(.6 * (nr - 1)); arr = malla('MangaAlta', V[:ce + 3].reshape(-1, 3), F_(ce + 3), m['cuero']); u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 48, endpoint=False), np.linspace(0, np.pi, 24)); c = V[ce].mean(0); ra = np.linalg.norm(V[ce] - c, axis=1).mean() * .985; bola = malla('CodoR', (c + ra * np.stack([np.sin(v) * np.cos(u), np.sin(v) * np.sin(u), np.cos(v)], -1)).reshape(-1, 3), rejilla(24, 48, True), m['cuero'])
    a0 = ce - 14; ant = malla('MangaBaja', V[a0:].reshape(-1, 3), F_(nr - a0), cuero_suave(m)); t = ant.data.attributes.new('alfa', 'FLOAT', 'POINT'); t.data.foreach_set('value', np.repeat(suave(np.arange(nr - a0) / 11), k).astype(np.float32))
    for o in (arr, ant): q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
    bpy.data.objects.remove(mg); n = [o for o in n if o.name in bpy.data.objects] if False else [o for o in bpy.data.objects if o not in antes and o not in (arr, bola)]; return [arr, bola], n, g
def cuero_suave(m):
    if 'cueroA' in m: return m['cueroA']
    q = m['cuero'].copy(); n, l = q.node_tree.nodes, q.node_tree.links; o = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); b = n['Principled BSDF']; t, x, a = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeAttribute'); a.attribute_name = 'alfa'; l.new(a.outputs['Fac'], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(b.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs['Surface']); m['cueroA'] = q; return q
def monta():
    limpia(); z = Zuri(); z.pon_fijo(); m = telas(); m['parche2'] = mat('TextoP', '#f2efe9', .8, .2); m['blanco2'] = m['blanco']; antes = set(bpy.data.objects); camiseta(m); chamarra(m); letra_H(m); g = manga(1, m, 'bolsillo'); mano(g, m); vaso(Vector(g['fin'] + g['tt'] * .245 + np.array([.0, .072, .030]))); parche(g, m, 'English', math.radians(float(os.environ.get('PW', 38)))); cuerpo = [o for o in bpy.data.objects if o not in antes]; T('cuerpo'); luces(); camara(); ajustes(ANCHO, MU, ALTO, transparente=True); return z, m, cuerpo
# ---------- cuánto cuello es de la cabeza y cuánto del cuerpo ----------
def pon_quita(z):
    """0 = se mueve con la cabeza, 1 = se queda con el cuerpo. Solo en el cuello."""
    o = next(o for o in z.cara if o.name.startswith('Cabeza')); q = np.zeros(z.s.nv); w = suave((.165 - z.s.V[:, 2]) / .15); qi = np.zeros(z.s.nv); qi[z.s.U.ravel()] = z.s.qi.ravel(); qi[z.s.Lw.ravel()] = z.s.qi.ravel(); q = w * (qi > 13); a = o.data.attributes.new('quita', 'FLOAT', 'POINT'); a.data.foreach_set('value', q.astype(np.float32))
def saca_quita(z, n, r=None):
    e = bpy.context.scene; mm = bpy.data.materials.get('Quita')
    if not mm: mm = bpy.data.materials.new('Quita'); mm.use_nodes = True; k = mm.node_tree.nodes; k.clear(); a, s, o = k.new('ShaderNodeAttribute'), k.new('ShaderNodeEmission'), k.new('ShaderNodeOutputMaterial'); a.attribute_name = 'quita'; mm.node_tree.links.new(a.outputs['Fac'], s.inputs[0]); mm.node_tree.links.new(s.outputs[0], o.inputs[0])
    vis = {o: o.hide_render for o in bpy.data.objects}
    for o in bpy.data.objects: o.hide_render = not (o in z.cara and o.type == 'MESH')
    e.view_layers[0].material_override = mm; e.view_settings.view_transform = 'Raw'; e.cycles.samples = 8; e.cycles.use_denoising = False; saca(n, r); e.view_layers[0].material_override = None; e.view_settings.view_transform = 'Standard'; e.cycles.samples = MU; e.cycles.use_denoising = True
    for o, v in vis.items(): o.hide_render = v
# ---------- zonas de la cara que se mueven ----------
def cajas():
    M4 = matriz_cabeza(); p = lambda x, y, z_: px(M4 @ Vector((x, y, z_))); u = ANCHO / 1200
    if os.path.exists(os.path.join(SAL, 'cajas.json')): return {k: [round(v * u) for v in r] for k, r in json.load(open(os.path.join(SAL, 'cajas.json'))).items()}
    return None
if __name__ == '__main__':
    z, m, cuerpo = monta(); ore = z.fijo['orejaI'] + z.fijo['orejaD']; crin_ = z.fijo['crin']; modo, _, resto = que.partition(':'); lista = [x for x in resto.split(',') if x]
    if modo == 'prueba':
        f = float(lista[1]) if len(lista) > 1 else 0; a, b, g = brazo(f, m); bo, oj = lista[0].split('+') if lista else ('media', 'c11'); z.pon_cara({**OJOS[oj], **BOCAS[bo]}); saca('prueba-%s-%s-%d' % (bo, oj, f * 100))
    if modo == 'dif':                                                        # todas las caras en pequeño, para ver qué zona cambia
        visible(ore, False); visible(cuerpo, True, True)
        for n in ([] if lista else BOCAS): z.pon_cara({**OJOS['c11'], **BOCAS[n]}); saca('dif-b-' + n)
        for n in (lista or OJOS): z.pon_cara({**BOCAS['media'], **OJOS[n]}); saca('dif-o-' + n)
    if modo == 'cuerpo':
        a, b, g = brazo(0, m); z.pon_cara({**OJOS['c11']}); pon_quita(z); visible(z.cara + ore + crin_, False)
        for o in b: o.hide_render = True
        saca('cuerpo_sin'); visible(z.cara + crin_, True); visible(cuerpo + a, True, True); saca('cabeza_full'); saca_quita(z, 'cabeza_quita')
        json.dump({'ancho': ANCHO, 'alto': ALTO, 'cuello': px(CUELLO), 'codo': px(CODO * [-1, 1, 1]), 'orejaI': px(matriz_cabeza() @ Vector((.215, 0, 1.0))), 'orejaD': px(matriz_cabeza() @ Vector((-.215, 0, 1.0)))}, open(os.path.join(SAL, 'puntos.json'), 'w'))
    if modo == 'orejas':
        z.pon_cara({**OJOS['c11']}); visible(cuerpo, False)
        for n, otra in (('orejaI', 'orejaD'), ('orejaD', 'orejaI')): visible(z.fijo[otra], False); visible(z.fijo[n], True); visible(z.cara + crin_, True, True); saca(n); visible(z.cara + crin_, False); saca(n + '_entera')
    if modo == 'brazo':
        z.pon_cara({**OJOS['c11']}); visible(z.cara + ore + crin_, False); visible(cuerpo, True, True); an = {}
        for f in (0, .25, .5, .75, 1):
            a, b, g = brazo(f, m)
            for o in a: o.hide_render = True                                  # si el brazo alto sigue ahí, tapa la luz y el codo sale negro
            saca('brazo_%d' % (f * 100)); c, w = px(CODO * [-1, 1, 1]), px(g['fin']); an['%d' % (f * 100)] = math.atan2(w[1] - c[1], w[0] - c[0])
            for o in a + b: bpy.data.objects.remove(o)
        json.dump(an, open(os.path.join(SAL, 'brazo.json'), 'w'))
    if modo in ('bocas', 'ojos'):
        a, b, g = brazo(0, m); visible(a + b + ore, False); visible(cuerpo, True, True); cj = cajas()
        for n in lista or (BOCAS if modo == 'bocas' else OJOS):
            if modo == 'bocas': z.pon_cara({**OJOS['c11'], **BOCAS[n]}); pon_quita(z); saca('boca_' + n, cj['boca']); saca_quita(z, 'quita_' + n, cj['boca'])
            else: z.pon_cara({**BOCAS['guino' if n == 'guino' else 'media'], **OJOS[n]}); saca('ojos_' + n, cj['ojos'])
    T('fin')
