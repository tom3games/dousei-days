# アニメ調: 緑背景を抜いて webp(透過) に。差分は元の絵（f / m）に位置を合わせる。場面はそのまま webp
# python -I art/key-anime.py <名前...>（Pillow と numpy が要る）
import numpy as np, os, sys
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); OUT = D + '/../img/'; RAW = D + '/../../_art_raw/dousei-days/anime'
SIZE = (640, 960)
def key(src):
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = g - np.maximum(r, b); al = 1 - np.clip((k - 2) / 38, 0, 1)
    lim = np.maximum(r, b); g = np.where(g > lim, lim, g)
    spill = (k > -6) | (al < 0.98); g = np.where(spill, np.minimum(g, 0.72 * r + 0.28 * b), g)
    im = Image.fromarray(np.dstack([r, g, b, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    A = im.split()[3].filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)); im.putalpha(A)
    return im.resize(SIZE, Image.LANCZOS)
# 元の絵との横・縦のずれを、輪郭（不透明の形）が一番重なる所で探して戻す
def align(im, base):
    A = np.asarray(im.split()[3]).astype(np.float32) / 255; B = np.asarray(base.split()[3]).astype(np.float32) / 255
    best, bd = None, (0, 0)
    for dy in range(-24, 25, 2):
        for dx in range(-24, 25, 2):
            v = np.abs(np.roll(np.roll(A, dy, 0), dx, 1) - B).mean()
            if best is None or v < best: best, bd = v, (dx, dy)
    cx, cy = bd
    for dy in range(cy - 2, cy + 3):
        for dx in range(cx - 2, cx + 3):
            v = np.abs(np.roll(np.roll(A, dy, 0), dx, 1) - B).mean()
            if v < best: best, bd = v, (dx, dy)
    dx, dy = bd
    o = Image.new('RGBA', im.size, (0, 0, 0, 0)); o.paste(im, (dx, dy)); return o, bd, round(best, 4)
def save(im, n, q=80):
    im.save(OUT + n + '.webp', quality=q, method=6); print(n, im.size, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
for n in sys.argv[1:]:
    src = f'{RAW}/{n}.png'
    if not os.path.exists(src): print(n, 'missing'); continue
    if n in ('f', 'm'): save(key(src), 'a_' + n, 80)
    elif n[:2] in ('f_', 'm_'):
        base = Image.open(OUT + 'a_' + n[0] + '.webp').convert('RGBA'); im, d, err = align(key(src), base); print(n, 'shift', d, 'diff', err); save(im, 'a_' + n, 80)
    else:
        im = Image.open(src).convert('RGB'); im.thumbnail((720, 1080)); save(im, 'a_' + n, 78)
