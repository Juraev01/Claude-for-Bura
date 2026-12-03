# Перекраска исходных рубашки и стола для товаров магазина (запуск: python3 tools/recolor.py)
import numpy as np
from PIL import Image
import colorsys

def hsv(a):
    r, g, b = a[..., 0] / 255., a[..., 1] / 255., a[..., 2] / 255.
    mx = np.max(a[..., :3], axis=-1) / 255.; mn = np.min(a[..., :3], axis=-1) / 255.; d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = (mx == r) & m; gc = (mx == g) & m & ~rc; bc = m & ~rc & ~gc
    h[rc] = ((g - b)[rc] / d[rc]) % 6; h[gc] = ((b - r)[gc] / d[gc]) + 2; h[bc] = ((r - g)[bc] / d[bc]) + 4
    h = h * 60.; s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx

def rgb(h, s, v):
    h = (h % 360) / 60.; c = v * s; x = c * (1 - np.abs(h % 2 - 1)); m = v - c
    z = np.zeros_like(h); out = np.zeros(h.shape + (3,))
    for i, (r, g, b) in enumerate([(c, x, z), (x, c, z), (z, c, x), (z, x, c), (x, z, c), (c, z, x)]):
        mk = (h >= i) & (h < i + 1); out[mk] = np.stack([r[mk], g[mk], b[mk]], -1)
    return np.clip((out + m[..., None]) * 255, 0, 255)

def hdist(h, c): d = np.abs(((h - c + 180) % 360) - 180); return d

def band(h, c, w, soft=8): return np.clip(1 - (hdist(h, c) - w) / soft, 0, 1)

def recolor(path, out, rules, minsat=0.18):
    im = Image.open(path).convert('RGBA'); a = np.array(im).astype(float); al = a[..., 3]
    h, s, v = hsv(a); H, S, V = h.copy(), s.copy(), v.copy()
    tot = np.zeros_like(h)
    for (c, w, nh, ns, nv) in rules:
        wt = band(h, c, w) * np.clip((s - minsat * .5) / minsat, 0, 1)
        wt = wt * (1 - tot); tot += wt
        if nh is not None: H = H + wt * (((nh - c + 180) % 360) - 180)
        S = S * (1 - wt) + np.clip(s * ns, 0, 1) * wt
        V = V * (1 - wt) + np.clip(v * nv, 0, 1) * wt
    res = rgb(H, S, V); o = np.dstack([res, al]).astype(np.uint8)
    Image.fromarray(o, 'RGBA').save(out, quality=88, method=6)

# рубашки: поля синие (≈215°), центр красный (≈0°), золото (≈40°)
BK = {
 'b_emerald': [(215, 45, 152, 0.95, 0.85), (0, 24, 165, 0.8, 0.7), (40, 20, None, 1, 1)],
 'b_ruby':    [(215, 45, 352, 1.35, 0.95), (0, 24, 225, 0.8, 0.55), (40, 20, None, 1, 1)],
 'b_night':   [(215, 45, 228, 0.55, 0.34), (0, 24, 225, 0.3, 0.3), (40, 9, None, 0.1, 1.12)],
 'b_gold':    [(215, 45, 28, 0.75, 0.5), (0, 24, 38, 0.9, 0.85), (40, 20, 44, 1.05, 1.18)],
 'b_royal':   [(215, 45, 262, 0.7, 0.28), (0, 24, 285, 0.75, 0.6), (40, 20, 46, 1.0, 1.2)],
}
for k, r in BK.items(): recolor('public/cards/back.webp', f'public/shop/{k}.webp', r, 0.3)

# столы: сукно зелёное (≈155°)
TB = {
 't_bordo':   [(155, 55, 352, 1.0, 0.95)],
 't_black':   [(155, 55, 160, 0.22, 0.42)],
 't_violet':  [(155, 55, 272, 0.95, 0.9)],
 't_chaikhana': [(155, 55, 26, 0.75, 0.95)],
 't_gold':    [(155, 55, 41, 1.0, 1.25)],
}
for k, r in TB.items(): recolor('public/table_emerald.webp', f'public/shop/{k}.webp', r, 0.1)
print('ok')
