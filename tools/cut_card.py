#!/usr/bin/env python3
"""Вырезает карту из белого фона и сохраняет как WebP шириной 480 (пропорции сохраняются) с прозрачными углами.
Запуск: python3 tools/cut_card.py входной.jpg king_hearts"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, name = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(int)
near_white = (a.min(axis=2) >= 244)            # почти белый фон
lab, n = ndimage.label(near_white)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))                 # белое, связанное с краем кадра
bg = ndimage.binary_dilation(bg, iterations=1)  # съедаем светлую кромку
alpha = (~bg).astype(np.uint8) * 255
alpha = ndimage.gaussian_filter(alpha.astype(float), 0.8).clip(0, 255).astype(np.uint8)
rgba = np.dstack([a.astype(np.uint8), alpha])
img = Image.fromarray(rgba, 'RGBA')
ys, xs = np.where(alpha > 128)
img = img.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
print('после обрезки', img.size, 'пропорция', round(img.size[0] / img.size[1], 4), '(нужно 0.7143)')
W = 480; H = round(W * img.size[1] / img.size[0])   # сохраняем исходные пропорции
img = img.resize((W, H), Image.LANCZOS)
img.save(f'public/cards/{name}.webp', 'WEBP', quality=86, method=6)
import os; print(name, os.path.getsize(f'public/cards/{name}.webp') // 1024, 'КБ')
