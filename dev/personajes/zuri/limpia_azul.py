# Quita de la piel el azul de la chamarra que se coló al calcar el cuello: cada columna se completa con el reflejo de lo que tiene encima.
# Uso: python limpia_azul.py   (después de piel.py)
import os, numpy as np, OpenImageIO as oiio
r = os.path.join(os.environ.get('HI_ZURI') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), 'trabajo', 'piel.png'); b = oiio.ImageBuf(r); f = b.spec().format; a = b.get_pixels(oiio.FLOAT); H, W = a.shape[:2]
m = a[..., 2] > a[..., 0] * 1.06 + .01; m[:int(H * .85)] = False
for lado in (slice(0, W // 2), slice(W // 2, W)):
    q = m[:, lado]; top = np.where(q.any(0), q.argmax(0), H); p = np.pad(top, 40, 'edge'); top = np.array([p[i:i + 81].min() for i in range(len(top))]) - 14; k = np.ones(41) / 41; top = np.convolve(np.pad(top, 20, 'edge'), k, 'valid').astype(int); s = a[:, lado]; y = np.arange(H)[:, None]; d = np.maximum(y - top[None], 0); per = 240; e = np.abs((d + per) % (2 * per) - per); e = per - e; yy = np.where(y >= top[None], np.clip(top[None] - e, 0, H - 1), y); a[:, lado] = np.take_along_axis(s, yy[..., None].repeat(a.shape[2], 2), 0)
o = oiio.ImageBuf(oiio.ImageSpec(W, H, a.shape[2], oiio.FLOAT)); o.set_pixels(o.roi, np.ascontiguousarray(a.astype(np.float32))); o.write(r, f); print('azul quitado:', int(m.sum()), 'puntos; queda', int((a[int(H * .85):, :, 2] > a[int(H * .85):, :, 0] * 1.12 + .02).sum()))
