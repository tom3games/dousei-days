# 緑背景を抜いて webp(透過) に、場面はそのまま webp に。python key.py（Pillow と numpy が要る）
import numpy as np, os
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); OUT = D + '/../img/'; RAW = D + '/../../_art_raw/dousei-days/raw'
def key(src, size):
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = g - np.maximum(r, b); al = 1 - np.clip((k - 2) / 38, 0, 1)
    lim = np.maximum(r, b); g = np.where(g > lim, lim, g)
    spill = (k > -6) | (al < 0.98); g = np.where(spill, np.minimum(g, 0.72 * r + 0.28 * b), g)
    im = Image.fromarray(np.dstack([r, g, b, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    A = im.split()[3].filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.9)); im.putalpha(A)
    return im.resize(size, Image.LANCZOS)
def save(im, n, q=80):
    im.save(OUT + n + '.webp', quality=q, method=6); print(n, im.size, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
for n in ['m', 'm_h', 'm_c', 'f', 'f_h', 'f_c']: save(key(f'{RAW}/{n}.png', (640, 960)), n, 78)
for n in ['room', 'end_ring', 'end_letter', 'end_burnout', 'end_stay']:
    im = Image.open(f'{RAW}/{n}.png').convert('RGB'); im.thumbnail((720, 1080)); save(im, n, 76)
