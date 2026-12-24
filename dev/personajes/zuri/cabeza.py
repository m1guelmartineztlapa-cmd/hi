# Malla limpia de la cabeza y el cuello, calcada de las vistas de la referencia: anillos que nacen en la boca y llegan al cuello.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
# Cada anillo: punto de arriba y de abajo en la vista de perfil (píxeles del recorte) y medio ancho a 30, 60, 90, 120 y 150 grados
A = [((206, 1246), (206, 1246), (0, 0, 0, 0, 0)), ((180, 1235), (232, 1268), (.030, .052, .060, .052, .030)), ((165, 1190), (250, 1292), (.040, .066, .078, .072, .045)),
     ((157, 1120), (285, 1311), (.050, .085, .102, .100, .064)), ((163, 1050), (320, 1320), (.060, .101, .124, .119, .076)), ((190, 1008), (355, 1322), (.067, .117, .144, .136, .086)),
     ((240, 972), (395, 1313), (.076, .133, .163, .148, .090)), ((300, 932), (432, 1290), (.081, .142, .174, .160, .098)), ((350, 880), (465, 1260), (.080, .135, .178, .172, .108)),
     ((395, 822), (505, 1232), (.074, .122, .185, .192, .118)), ((428, 760), (550, 1214), (.070, .112, .195, .218, .132)), ((450, 700), (600, 1202), (.075, .115, .205, .250, .155)),
     ((478, 632), (645, 1196), (.082, .125, .218, .277, .176)), ((520, 555), (680, 1195), (.098, .160, .245, .302, .195)), ((580, 497), (700, 1205), (.130, .208, .275, .318, .208)),
     ((660, 460), (710, 1222), (.165, .250, .298, .328, .213)), ((750, 435), (713, 1240), (.190, .276, .311, .331, .208)), ((840, 428), (713, 1252), (.195, .281, .314, .329, .203)),
     ((930, 452), (712, 1262), (.193, .280, .313, .317, .195)), ((1010, 518), (711, 1270), (.180, .268, .304, .293, .188)), ((1070, 625), (710, 1278), (.165, .248, .283, .264, .176)),
     ((1110, 735), (709, 1290), (.150, .225, .258, .240, .163)), ((1135, 850), (708, 1305), (.135, .205, .236, .222, .148)), ((1145, 970), (706, 1325), (.122, .190, .218, .208, .134)),
     ((1146, 1090), (703, 1355), (.115, .183, .210, .199, .122)), ((1142, 1190), (698, 1395), (.112, .180, .208, .195, .116)), ((1137, 1290), (688, 1455), (.115, .185, .212, .200, .118)),
     ((1130, 1400), (678, 1540), (.122, .196, .225, .211, .124)), ((1128, 1500), (664, 1640), (.128, .206, .236, .222, .130)), ((1130, 1590), (640, 1750), (.140, .225, .258, .243, .142))]
BOCA_FI = [90, 90, 98, 108.7, 113.6, 110.5, 106.3, 103.5, 106.9]           # ángulo por el que pasa la línea de la boca en los anillos 0-8
ESQ = 8                                                                    # anillo de la comisura
M, JM, SUB = 96, 58, 14                                                    # puntos por medio anillo, columna de la boca, filas entre anillos
def P2(p): return np.array([(p[0] - CY) / 1000, (1536 - p[1]) / 1000])      # recorte de perfil → (Y, Z)
def rejilla_cabeza(M=M, SUB=SUB):
    """Filas repartidas por igual a lo largo del labio: sin puntos apretados en la boca."""
    G, q, jm = _rejilla(np.linspace(0, len(A) - 1, (len(A) - 1) * SUB + 1), M); n = ESQ * SUB; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G[:n + 1, jm], axis=0), axis=1))]); L = L / L[-1] * n; i = np.arange(n + 1); m = .75 * L + .25 * i; q2 = q.copy(); q2[:n + 1] = np.interp(i, m, q[:n + 1]); G, _, _ = _rejilla(q2, M); return G, q, jm
def _rejilla(q, M):
    """Devuelve puntos [fila, columna, xyz] de la mitad izquierda (+X); columna 0 = lomo, M = garganta."""
    n = len(A); s = np.arange(n, dtype=float)
    arr, aba = np.array([P2(a[0]) for a in A]), np.array([P2(a[1]) for a in A]); w = np.array([[0, *a[2], 0] for a in A], float)
    ar, ab, W = spl(s, arr, q), spl(s, aba, q), spl(s, w, q)
    fm = np.interp(q, range(n), BOCA_FI + [107] * (n - 9)); fm = spl(np.arange(n), BOCA_FI + [107] * (n - 9), q)
    G = np.zeros((len(q), M + 1, 3)); jm = round(JM * M / 96); j = np.arange(M + 1)
    ext = np.array([-60, -30, 0, 30, 60, 90, 120, 150, 180, 210, 240.])
    for i in range(len(q)):
        fi = np.where(j <= jm, j / jm * fm[i], fm[i] + (j - jm) / (M - jm) * (180 - fm[i]))
        v = W[i]; e = np.array([-v[2], -v[1], *v, -v[5], -v[4]]); x = np.maximum(0, spl(ext, e, fi)); x[0] = x[-1] = 0
        u = (1 - np.cos(np.radians(fi))) / 2; yz = ar[i] * (1 - u[:, None]) + ab[i] * u[:, None]; G[i, :, 0] = x; G[i, :, 1:] = yz
    return G, q, jm
def alisa(G, veces=6, filas0=4):
    """Suaviza la rejilla sin mover los bordes ni la punta."""
    for _ in range(veces):
        H = G.copy(); esp = np.concatenate([G[:, 1:2] * [-1, 1, 1], G, G[:, -2:-1] * [-1, 1, 1]], 1)
        lap = (G[:-2] + G[2:] + esp[1:-1, :-2] + esp[1:-1, 2:]) / 4; H[1:-1] = G[1:-1] * 0.4 + lap * 0.6; H[:filas0] = G[:filas0]; H[:, 0, 0] = H[:, -1, 0] = 0; G = H
    # ángulo de la mandíbula: ahí los anillos se juntan; se alisa más para que no quede un pico
    nf, nc = G.shape[:2]; qq = np.arange(nf)[:, None] / SUB; jj = np.arange(nc)[None]; w = suave((qq - 9.5) / 2) * (1 - suave((qq - 23) / 3)) * suave((jj - nc * .66) / (nc * .16)); 
    for _ in range(90):
        esp = np.concatenate([G[:, 1:2] * [-1, 1, 1], G, G[:, -2:-1] * [-1, 1, 1]], 1); lap = (G[:-2] + G[2:] + esp[1:-1, :-2] + esp[1:-1, 2:]) / 4; H = G.copy(); H[1:-1] = G[1:-1] + (lap - G[1:-1]) * (.6 * w[1:-1])[..., None]; H[:, 0, 0] = H[:, -1, 0] = 0; G = H
    # labio de delante: la línea de la boca es una curva limpia
    jm = round(JM * M / 96); n = 60; L = G[:n, jm].copy(); x = L[:, 0] / L[-1, 0]; dz = .281 + (L[-1, 2] - .281) * x ** 2 - L[:, 2]; k = np.exp(-((np.arange(nc)[None] - jm) / (12 + 60 * (1 - np.clip(np.arange(n) / 10, 0, 1))[:, None])) ** 2); G[:n, :, 2] += dz[:, None] * k; dy = -.717 + (L[-1, 1] + .717) * x ** 2.2 - L[:, 1]; G[:n, :, 1] += dy[:, None] * np.exp(-((np.arange(nc)[None] - jm) / 16) ** 2)
    return G
def entera(G):
    """De media rejilla a anillos completos: columnas 0..M (izquierda) y vuelta por la derecha."""
    return np.concatenate([G, G[:, -2:0:-1] * [-1, 1, 1]], 1)
if __name__ == '__main__':
    limpia(); G, q, jm = rejilla_cabeza(); G = alisa(G); R = entera(G); nf, nc = R.shape[:2]
    o = malla('Cabeza', R.reshape(-1, 3), rejilla(nf, nc, True), mat('Barro', '#b9aea6', 0.7)); T('malla %d' % len(o.data.vertices))
    o2 = malla('Boca', G[1:ESQ * SUB + 1, jm] * [1, 1, 1], [], None)
    luz((-2, -4, 3.5), (0, 0, 0.8), 2, 160); luz((3, -3, 1.5), (0, 0, 0.8), 2, 60); luz((0, 4, 3), (0, 0, 0.8), 2, 120); mundo('#ffffff', 0.35); ajustes(512, 12, transparente=True)
    sal = os.path.join(RAIZ, 'trabajo'); p = []
    for v, r in (('frente', '1-frente'), ('lado', '2-lado'), ('atras', '3-atras')):
        camara_orto(v); f = os.path.join(sal, 'barro-%s.png' % v); foto(f); p.append((os.path.join(RAIZ, 'para-hunyuan', 'cabeza-%s.png' % r), f))
    camara_orto(35); f = os.path.join(sal, 'barro-34.png'); foto(f); p.append((os.path.join(RAIZ, 'para-hunyuan', 'guino.png'), f))
    compara(p, os.path.join(sal, 'comparar-barro.png'), 420); T('fin')
