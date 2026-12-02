#!/usr/bin/env python3
"""Считает крупные значки масти в центре карты (проверка нейросетевых карт 6–10).
Запуск: python3 tools/count_pips.py public/cards/nine_spades.webp"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(int)
    h, w = a.shape[:2]
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    dark = (r + g + b < 200)                          # чёрные масти
    red = (r > 140) & (g < 80) & (b < 80)             # красные масти
    m = (dark | red) & (al > 200)
    m[: int(h * .16)] = 0; m[int(h * .84):] = 0       # без индексов в углах
    m[:, : int(w * .17)] = 0; m[:, int(w * .83):] = 0
    lab, n = ndimage.label(m)
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    big = [s for s in sizes if s > w * h * 0.008]     # крупные пятна = значки
    print(f.split('/')[-1], 'значков:', len(big), 'площади%:', sorted(int(s / (w * h) * 1000) / 10 for s in big)[:3], '..')
